// editor-main.js
import {
  cargarEjercicioFirestore,
  guardarOficialFirestore,
  crearSnippetCompartible
} from "./firebase-conexion-sync.js";
import { TURTLE_MODULE_CODE, initTurtleBridge } from "./turtle-bridge.js";
import { TKINTER_MODULE_CODE, initTkBridge } from "./tkinter-bridge.js?v=5";

if (window.self !== window.top) {
  document.body.classList.add("in-iframe");
}

const urlParams = new URLSearchParams(window.location.search);
const exerciseId = (urlParams.get("id") || "general").replace(/[^a-zA-Z0-9_-]/g, "_");
const snippetId = urlParams.get("snippet");

document.getElementById("exercise-badge").textContent = snippetId
  ? `[Copia: ${snippetId}]`
  : `[ID: ${exerciseId}]`;

const STORAGE_KEY = `mi_editor_python_files_${exerciseId}`;
const ACTIVE_KEY = `mi_editor_python_active_${exerciseId}`;
const DEFAULT_FILES = { "main.py": `print("Hola mundo")\n` };

let pyodide = null;
const runBtn = document.getElementById("run-btn");
const clearBtn = document.getElementById("clear-btn");
const saveOfficialBtn = document.getElementById("save-official-btn");
const shareSnippetBtn = document.getElementById("share-snippet-btn");
const downloadBtn = document.getElementById("download-btn");
const restoreSamplesBtn = document.getElementById("restore-samples-btn");
const statusEl = document.getElementById("status");
const consoleStream = document.getElementById("console-stream");
const turtleCanvas = document.getElementById("turtle-canvas");
const tabsBar = document.getElementById("tabs-bar");
const saveIndicator = document.getElementById("save-indicator");

let files = { ...DEFAULT_FILES };
let activeFile = "main.py";
let saveTimeout = null;
let isLoadingData = false;

function appendConsoleText(text, isError = false) {
  const div = document.createElement("div");
  div.className = "console-line" + (isError ? " error-text" : "");
  div.textContent = text;
  consoleStream.appendChild(div);
  consoleStream.scrollTop = consoleStream.scrollHeight;
}

initTurtleBridge(turtleCanvas);
initTkBridge(appendConsoleText);

function persistLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
  localStorage.setItem(ACTIVE_KEY, activeFile);
  saveIndicator.textContent = "✓ Guardado localmente";
}

function normalizeFileName(rawName) {
  let clean = rawName.trim().replace(/\.py$/i, "");
  clean = clean.replace(/[^a-zA-Z0-9_()-]/g, "_");
  if (!clean) return null;
  return clean + ".py";
}

function renderTabs() {
  tabsBar.innerHTML = "";

  Object.keys(files).forEach((filename) => {
    const tab = document.createElement("div");
    tab.className = "tab" + (filename === activeFile ? " active" : "");
    tab.title = "Clic para abrir | Doble clic para renombrar";

    const label = document.createElement("span");
    label.textContent = filename;
    tab.appendChild(label);

    tab.addEventListener("click", () => {
      if (activeFile !== filename) {
        files[activeFile] = editor.getValue();
        activeFile = filename;
        editor.setValue(files[activeFile]);
        persistLocal();
        renderTabs();
      }
    });

    tab.addEventListener("dblclick", () => {
      const nuevo = prompt("Nuevo nombre para el archivo:", filename);
      if (!nuevo || nuevo === filename) return;
      const validName = normalizeFileName(nuevo);
      if (!validName) return;
      if (files[validName]) {
        alert("Ya existe un archivo con ese nombre.");
        return;
      }
      files[validName] = files[filename];
      delete files[filename];
      activeFile = validName;
      persistLocal();
      renderTabs();
    });

    if (Object.keys(files).length > 1) {
      const closeBtn = document.createElement("span");
      closeBtn.className = "tab-close";
      closeBtn.textContent = "×";
      closeBtn.title = "Eliminar archivo";
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (confirm(`¿Eliminar "${filename}"?`)) {
          delete files[filename];
          if (activeFile === filename) {
            activeFile = Object.keys(files)[0];
            editor.setValue(files[activeFile]);
          }
          persistLocal();
          renderTabs();
        }
      });
      tab.appendChild(closeBtn);
    }

    tabsBar.appendChild(tab);
  });

  const newBtn = document.createElement("button");
  newBtn.className = "btn-new-tab";
  newBtn.textContent = "+ Nuevo .py";
  newBtn.addEventListener("click", () => {
    const nombre = prompt("Nombre del nuevo archivo (ej. mecanismo.py):");
    if (!nombre) return;
    const validName = normalizeFileName(nombre);
    if (!validName) return;
    if (files[validName]) {
      alert("Ese archivo ya existe.");
      return;
    }
    files[activeFile] = editor.getValue();
    files[validName] = `print("Hola mundo")\n`;
    activeFile = validName;
    editor.setValue(files[activeFile]);
    persistLocal();
    renderTabs();
    editor.focus();
  });
  tabsBar.appendChild(newBtn);

  if (pyodide) {
    runBtn.textContent = "▶ Ejecutar " + activeFile;
  }
}

const PYTHON_WORDS = [
  "False", "None", "True", "and", "as", "assert", "async", "await", "break",
  "class", "continue", "def", "del", "elif", "else", "except", "finally",
  "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal",
  "not", "or", "pass", "raise", "return", "try", "while", "with", "yield",
  "print()", "len()", "range()", "input()", "int()", "float()", "str()",
  "list()", "dict()", "set()", "tuple()", "sum()", "max()", "min()", "abs()",
  "round()", "enumerate()", "zip()", "math", "numpy", "matplotlib.pyplot",
  "matplotlib.image", "turtle", "tkinter"
];

function pythonHint(cm) {
  const cur = cm.getCursor();
  const token = cm.getTokenAt(cur);
  const start = token.start;
  const end = cur.ch;
  const word = token.string.slice(0, end - start);

  if (!word || !/^[a-zA-Z_][\w.]*$/.test(word)) return null;

  const docWords = Array.from(new Set(cm.getValue().match(/[a-zA-Z_]\w*/g) || []));
  const moduleNames = Object.keys(files).map(f => f.replace(".py", ""));
  const pool = Array.from(new Set([...PYTHON_WORDS, ...docWords, ...moduleNames]));

  const list = pool.filter(item => item.startsWith(word) && item !== word);
  return {
    list,
    from: CodeMirror.Pos(cur.line, start),
    to: CodeMirror.Pos(cur.line, end)
  };
}

const editor = CodeMirror.fromTextArea(document.getElementById("code-editor"), {
  mode: "python",
  theme: "dracula",
  lineNumbers: true,
  indentUnit: 4,
  tabSize: 4,
  indentWithTabs: false,
  autoCloseBrackets: true,
  extraKeys: {
    "Ctrl-Space": (cm) => cm.showHint({ hint: pythonHint, completeSingle: false }),
    "Ctrl-Enter": () => runPython(),
    "Tab": (cm) => cm.replaceSelection("    ", "end")
  }
});

async function cargarDatos(forzarNube = false) {
  isLoadingData = true;
  saveIndicator.textContent = "Cargando de Firestore...";

  const resultado = await cargarEjercicioFirestore({
    exerciseId,
    snippetId,
    storageKey: STORAGE_KEY,
    defaultFiles: DEFAULT_FILES,
    forzarNube
  });

  files = resultado.files;
  saveIndicator.textContent = resultado.indicator;

  activeFile = localStorage.getItem(ACTIVE_KEY);
  if (!activeFile || !files[activeFile]) {
    activeFile = Object.keys(files)[0];
  }

  editor.setValue(files[activeFile]);
  renderTabs();
  isLoadingData = false;
}

editor.on("change", () => {
  if (isLoadingData) return;
  files[activeFile] = editor.getValue();
  saveIndicator.textContent = "Guardando localmente...";
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(persistLocal, 350);
});

editor.on("inputRead", (cm, change) => {
  if (change.origin === "+input" && /[a-zA-Z_]/.test(change.text[0])) {
    cm.showHint({ hint: pythonHint, completeSingle: false });
  }
});

saveOfficialBtn.addEventListener("click", async () => {
  files[activeFile] = editor.getValue();
  saveOfficialBtn.disabled = true;
  saveIndicator.textContent = "Subiendo a Firestore...";
  try {
    await guardarOficialFirestore(exerciseId, files, STORAGE_KEY);
    saveIndicator.textContent = "☁ Guardado en Firestore para todos";
    statusEl.textContent = `Ejercicio "${exerciseId}" guardado en la nube. Todos los visitantes verán este código.`;
  } catch (err) {
    console.error(err);
    saveIndicator.textContent = "❌ Error al guardar";
    statusEl.textContent = "Error al guardar en Firestore: " + err.message;
  } finally {
    saveOfficialBtn.disabled = false;
  }
});

shareSnippetBtn.addEventListener("click", async () => {
  files[activeFile] = editor.getValue();
  shareSnippetBtn.disabled = true;
  saveIndicator.textContent = "Creando enlace...";
  try {
    const newSnippetId = await crearSnippetCompartible(exerciseId, files);
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set("id", exerciseId);
    shareUrl.searchParams.set("snippet", newSnippetId);
    window.history.replaceState({}, "", shareUrl.toString());
    document.getElementById("exercise-badge").textContent = `[Copia: ${newSnippetId}]`;

    await navigator.clipboard.writeText(shareUrl.toString());
    saveIndicator.textContent = "🔗 Enlace guardado y copiado";
    statusEl.textContent = `Copia guardada en la nube (${newSnippetId}) y enlace copiado al portapapeles.`;
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Error al crear copia en Firestore: " + err.message;
  } finally {
    shareSnippetBtn.disabled = false;
  }
});

window._consoleInput = function(promptText) {
  return new Promise((resolve) => {
    const row = document.createElement("div");
    row.className = "console-input-row";

    const label = document.createElement("span");
    label.className = "console-prompt-label";
    label.textContent = promptText || "";
    row.appendChild(label);

    const input = document.createElement("input");
    input.type = "text";
    input.className = "console-input-field";
    row.appendChild(input);

    consoleStream.appendChild(row);
    consoleStream.scrollTop = consoleStream.scrollHeight;
    input.focus();

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const val = input.value;
        const echo = document.createElement("span");
        echo.className = "console-input-echo";
        echo.textContent = val;
        row.replaceChild(echo, input);
        resolve(val);
      }
    });
  });
};

window._renderMatplotlibPlot = function(base64Img) {
  const wrapper = document.createElement("div");
  wrapper.className = "console-plot-wrapper";

  const img = document.createElement("img");
  img.src = "data:image/png;base64," + base64Img;
  wrapper.appendChild(img);

  const link = document.createElement("a");
  link.href = img.src;
  link.download = "plot_resultado.png";
  link.className = "console-plot-caption";
  link.textContent = "📷 plot_resultado.png (clic para descargar imagen)";
  wrapper.appendChild(link);

  consoleStream.appendChild(wrapper);
  consoleStream.scrollTop = consoleStream.scrollHeight;
};

async function preloadReferencedImages(code) {
  const imgMatches = code.match(/['"]([^'"]+\.(?:png|jpg|jpeg|PNG|JPG|JPEG|gif|GIF))['"]/g) || [];
  for (const rawMatch of imgMatches) {
    const rawPath = rawMatch.slice(1, -1);
    const filename = rawPath.split('/').pop();

const candidatePaths = [
      rawPath,
`static/${filename}`,
      `../static/${filename}`,
      `../../static/${filename}`,
      `../../../static/${filename}`,
      `/static/${filename}`,
      `../img/${filename}`,
      `../../img/${filename}`,
      `../../../img/${filename}`,
      `/img/${filename}`
    ];

    for (const url of candidatePaths) {
      try {
        const resp = await fetch(url);
        if (resp.ok) {
          const buffer = await resp.arrayBuffer();
          if (rawPath.includes('/')) {
            const dir = rawPath.substring(0, rawPath.lastIndexOf('/'));
            pyodide.FS.mkdirTree(dir);
          }
          pyodide.FS.writeFile(rawPath, new Uint8Array(buffer));
          break;
        }
      } catch (_) {}
    }
  }
}

async function initPyodideEngine() {
  try {
    runBtn.disabled = true;
    runBtn.textContent = "⏳ Cargando Python...";
    statusEl.textContent = "Inicializando motor Pyodide...";
    pyodide = await loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/"
    });
    pyodide.FS.writeFile("turtle.py", TURTLE_MODULE_CODE);
    pyodide.FS.writeFile("tkinter.py", TKINTER_MODULE_CODE);
    pyodide.FS.writeFile("tkinter_ttk.py", "from tkinter import ttk\nfrom tkinter.ttk import *\n");
    pyodide.FS.writeFile("tkinter_unblur.py", "from tkinter import *\n");
    await pyodide.runPythonAsync(`
import sys
if "" not in sys.path:
    sys.path.insert(0, "")
`);
    runBtn.disabled = false;
    runBtn.textContent = "▶ Ejecutar " + activeFile;
    statusEl.textContent = "Entorno Python y Firestore listos.";
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Error al cargar Python: " + err.message;
  }
}

function transformAsyncInputs(pythonCode) {
  if (!/\binput\s*\(/.test(pythonCode)) return pythonCode;
  const lines = pythonCode.split("\n");
  const indented = lines.map(line => "    " + line.replace(/\binput\s*\(/g, "await _async_input(")).join("\n");
  return `import asyncio\nasync def __main_async__():\n${indented}\nawait __main_async__()`;
}

async function runPython() {
  if (!pyodide) return;
  files[activeFile] = editor.getValue();
  persistLocal();

  consoleStream.innerHTML = "";
  window._turtleBridge.reset();
  window._tkBridge.reset();

  const rawCode = files[activeFile];
  statusEl.textContent = `Ejecutando ${activeFile}...`;

  try {
    await preloadReferencedImages(rawCode);

    if (/\b(matplotlib|numpy|PIL|plt|np)\b/.test(rawCode)) {
      statusEl.textContent = "Cargando librerías científicas (NumPy / Matplotlib)...";
      await pyodide.loadPackage(["matplotlib", "numpy"]);

      await pyodide.runPythonAsync(`
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import io, base64, js, sys, types

def _custom_show(*args, **kwargs):
    buf = io.BytesIO()
    plt.savefig(buf, format="png", bbox_inches="tight", dpi=130, facecolor="white")
    buf.seek(0)
    img_b64 = base64.b64encode(buf.read()).decode("utf-8")
    js._renderMatplotlibPlot(img_b64)
    plt.close("all")

plt.show = _custom_show

tkagg_mod = types.ModuleType("matplotlib.backends.backend_tkagg")
class FigureCanvasTkAgg:
    def __init__(self, figure, master=None):
        self.figure = figure
        self.master = master
        import tkinter as tk
        self._widget = tk.Label(master)
    def get_tk_widget(self):
        return self._widget
    def draw(self):
        buf = io.BytesIO()
        self.figure.savefig(buf, format="png", bbox_inches="tight", dpi=115)
        buf.seek(0)
        b64 = base64.b64encode(buf.read()).decode("utf-8")
        js._tkBridge.setAttr(self._widget.id, "innerHTML", f'<img src="data:image/png;base64,{b64}" style="max-width:100%; border-radius:8px;" />')
        plt.close(self.figure)

tkagg_mod.FigureCanvasTkAgg = FigureCanvasTkAgg
sys.modules["matplotlib.backends.backend_tkagg"] = tkagg_mod

from tkinter import PhotoImage as _WebPhotoImage
import PIL.ImageTk as _pil_itk
class _FastWebPhotoImage(_WebPhotoImage):
    def __init__(self, image=None, size=None, **kwargs):
        super().__init__(image=image, **kwargs)
_pil_itk.PhotoImage = _FastWebPhotoImage
sys.modules["PIL.ImageTk"] = _pil_itk
`);
    }

    pyodide.FS.writeFile("turtle.py", TURTLE_MODULE_CODE);
    pyodide.FS.writeFile("tkinter.py", TKINTER_MODULE_CODE);
    pyodide.FS.writeFile("tkinter_ttk.py", "from tkinter import ttk\nfrom tkinter.ttk import *\n");
    pyodide.FS.writeFile("tkinter_unblur.py", "from tkinter import *\n");
    for (const [fname, content] of Object.entries(files)) {
      pyodide.FS.writeFile(fname, content);
    }

    await pyodide.runPythonAsync(`
import builtins, js, tkinter as _tk
builtins.tk = _tk
async def _async_input(prompt=""):
    return await js._consoleInput(str(prompt))
builtins._async_input = _async_input
`);

    pyodide.setStdout({ batched: (text) => appendConsoleText(text, false) });
    pyodide.setStderr({ batched: (text) => appendConsoleText(text, true) });

    const executableCode = transformAsyncInputs(rawCode);
    await pyodide.runPythonAsync(executableCode);
    window._turtleBridge.render();
    statusEl.textContent = `Ejecución de ${activeFile} finalizada.`;
  } catch (err) {
    appendConsoleText(err.message, true);
    statusEl.textContent = "Ejecución finalizada con errores.";
  }
}

runBtn.addEventListener("click", runPython);

clearBtn.addEventListener("click", () => {
  consoleStream.innerHTML = "";
  window._turtleBridge.reset();
  window._tkBridge.reset();
  statusEl.textContent = "Consola limpia.";
});

downloadBtn.addEventListener("click", () => {
  const content = editor.getValue();
  const blob = new Blob([content], { type: "text/x-python;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = activeFile;
  a.click();
  URL.revokeObjectURL(url);
  statusEl.textContent = `Archivo ${activeFile} descargado.`;
});

restoreSamplesBtn.addEventListener("click", async () => {
  if (confirm("¿Deseas restaurar el código oficial guardado en Firestore?")) {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ACTIVE_KEY);
    await cargarDatos(true);
    statusEl.textContent = "Código oficial restaurado desde Firestore.";
  }
});

cargarDatos(false);
initPyodideEngine();


// =========================================================
// Zoom In / Zoom Out para el texto del editor de código
// =========================================================
(() => {
  const zoomLabelEl = document.getElementById("code-zoom-label");
  const btnZoomIn = document.getElementById("btn-code-zoom-in");
  const btnZoomOut = document.getElementById("btn-code-zoom-out");
  const btnZoomReset = document.getElementById("btn-code-zoom-reset");

  // Selecciona todos los posibles elementos de código, resaltado y números de línea
  function obtenerCapasEditor() {
    const editorArea =
      document.querySelector(".editor-container, .code-container, .editor-wrapper, .code-wrapper") ||
      document.body;

    return Array.from(
      editorArea.querySelectorAll(
        "textarea, pre, code, .line-numbers, #line-numbers, #code-editor, #python-editor, #highlighting, #highlighting-content"
      )
    );
  }

  const capasIniciales = obtenerCapasEditor();
  if (capasIniciales.length === 0) return;

  const targetPrincipal = capasIniciales.find((el) => el.tagName === "TEXTAREA") || capasIniciales[0];
  const baseFontSize = Math.round(parseFloat(window.getComputedStyle(targetPrincipal).fontSize)) || 14;
  let currentFontSize = Number(localStorage.getItem("py_editor_font_size")) || baseFontSize;

  function aplicarZoomEditor(nuevoTamano) {
    currentFontSize = Math.min(28, Math.max(10, nuevoTamano));
    const lineHeightPx = Math.round(currentFontSize * 1.5);
    const porcentaje = Math.round((currentFontSize / baseFontSize) * 100);

    obtenerCapasEditor().forEach((el) => {
      el.style.setProperty("font-size", `${currentFontSize}px`, "important");
      el.style.setProperty("line-height", `${lineHeightPx}px`, "important");
    });

    if (zoomLabelEl) {
      zoomLabelEl.textContent = `${porcentaje}%`;
    }

    localStorage.setItem("py_editor_font_size", String(currentFontSize));
  }

  // Inicializar en 100% real al cargar (limpia el 77% previo si quedó guardado)
  if (!localStorage.getItem("py_editor_font_size")) {
    currentFontSize = baseFontSize;
  }
  aplicarZoomEditor(currentFontSize);

  btnZoomIn?.addEventListener("click", () => aplicarZoomEditor(currentFontSize + 2));
  btnZoomOut?.addEventListener("click", () => aplicarZoomEditor(currentFontSize - 2));
  btnZoomReset?.addEventListener("click", () => aplicarZoomEditor(baseFontSize));

  // Atajo con Ctrl + Rueda del ratón sobre el editor
  targetPrincipal.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        aplicarZoomEditor(currentFontSize + (e.deltaY < 0 ? 1 : -1));
      }
    },
    { passive: false }
  );
})();
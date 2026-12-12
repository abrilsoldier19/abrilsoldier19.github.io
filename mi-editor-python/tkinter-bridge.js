export const TKINTER_MODULE_CODE = `
import js
import json
import base64
import io
import sys
import types
from pyodide.ffi import create_proxy

TOP = "top"
BOTTOM = "bottom"
LEFT = "left"
RIGHT = "right"
BOTH = "both"
X = "x"
Y = "y"
NONE = "none"
END = "end"
CENTER = "center"
W = "w"
E = "e"
N = "n"
S = "s"
NW = "nw"
NE = "ne"
SW = "sw"
SE = "se"
NORMAL = "normal"
DISABLED = "disabled"
READONLY = "readonly"
HORIZONTAL = "horizontal"
VERTICAL = "vertical"
FLAT = "flat"
RAISED = "raised"
SUNKEN = "sunken"
GROOVE = "groove"
RIDGE = "ridge"
SOLID = "solid"
WORD = "word"
CHAR = "char"
TRUE = True
FALSE = False

_id_counter = 0
def _next_id(prefix="tk"):
    global _id_counter
    _id_counter += 1
    return f"{prefix}_{_id_counter}"

def _parse_font(font_val):
    if not font_val:
        return {}
    if isinstance(font_val, str):
        parts = font_val.split()
        res = {"fontFamily": f"'{parts[0]}', sans-serif"}
        if len(parts) > 1 and parts[1].isdigit():
            res["fontSize"] = f"{parts[1]}pt"
        if "bold" in parts:
            res["fontWeight"] = "bold"
        if "italic" in parts:
            res["fontStyle"] = "italic"
        return res
    if isinstance(font_val, (tuple, list)):
        res = {}
        if len(font_val) >= 1:
            res["fontFamily"] = f"'{font_val[0]}', sans-serif"
        if len(font_val) >= 2:
            res["fontSize"] = f"{font_val[1]}pt"
        if len(font_val) >= 3:
            mods = str(font_val[2]).lower()
            if "bold" in mods:
                res["fontWeight"] = "bold"
            if "italic" in mods:
                res["fontStyle"] = "italic"
        return res
    return {}

def _pad_css(val):
    if isinstance(val, (tuple, list)):
        return f"{val[0]}px", f"{val[1]}px"
    return f"{val}px", f"{val}px"

class Variable:
    def __init__(self, master=None, value=""):
        self._val = value
        self._listeners = []
    def get(self):
        return self._val
    def set(self, val):
        self._val = val
        for fn in self._listeners:
            fn(val)
    def trace_add(self, mode, cb):
        self._listeners.append(lambda v: cb())

class StringVar(Variable):
    def __init__(self, master=None, value=""):
        super().__init__(master, str(value))
    def get(self):
        return str(self._val)

class IntVar(Variable):
    def __init__(self, master=None, value=0):
        super().__init__(master, int(value))
    def get(self):
        try:
            return int(float(self._val))
        except Exception:
            return 0

class DoubleVar(Variable):
    def __init__(self, master=None, value=0.0):
        super().__init__(master, float(value))
    def get(self):
        try:
            return float(self._val)
        except Exception:
            return 0.0

class BooleanVar(Variable):
    def __init__(self, master=None, value=False):
        super().__init__(master, bool(value))
    def get(self):
        return bool(self._val)

class Widget:
    def __init__(self, master=None, tag="div", **kwargs):
        self.master = master
        self.id = _next_id(tag)
        parent_id = getattr(master, "id", None)
        js._tkBridge.create(self.id, tag, parent_id)
        self._command = None
        self._textvariable = None
        self._variable = None
        self._value = kwargs.get("value", None)
        self._proxies = []
        self._text_cache = ""
        self._image_cache = None
        self._compound = kwargs.get("compound", None)
        self.configure(**kwargs)

    def _apply_styles(self, styles):
        js._tkBridge.setStyle(self.id, js.Object.fromEntries(list(styles.items())))

    def _render_media_and_text(self):
        img_obj = self._image_cache
        txt = self._text_cache
        if img_obj is not None and hasattr(img_obj, "_data_url") and img_obj._data_url:
            if txt and self._compound == "center":
                self._apply_styles({
                    "position": "relative",
                    "display": "inline-flex",
                    "alignItems": "center",
                    "justifyContent": "center",
                    "padding": "0"
                })
                html = (
                    f'<img src="{img_obj._data_url}" style="display:block; max-width:100%; height:auto; pointer-events:none;" />'
                    f'<span style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; pointer-events:none;">{txt}</span>'
                )
                js._tkBridge.setAttr(self.id, "innerHTML", html)
            else:
                self._apply_styles({
                    "position": "relative",
                    "display": "inline-block",
                    "lineHeight": "0"
                })
                js._tkBridge.setAttr(self.id, "innerHTML", f'<img src="{img_obj._data_url}" style="display:block;" />')
        elif txt is not None:
            js._tkBridge.setAttr(self.id, "textContent", str(txt))

    def configure(self, **kwargs):
        styles = {}
        bg = kwargs.get("bg", kwargs.get("background"))
        if bg:
            styles["backgroundColor"] = bg
        fg = kwargs.get("fg", kwargs.get("foreground"))
        if fg:
            styles["color"] = fg
        if "font" in kwargs:
            styles.update(_parse_font(kwargs["font"]))
        if "width" in kwargs:
            w = kwargs["width"]
            if isinstance(self, (Frame, Canvas, Tk)):
                styles["width"] = f"{w}px"
            else:
                styles["width"] = f"{w}ch"
        if "height" in kwargs and isinstance(self, (Frame, Canvas, Tk)):
            styles["height"] = f"{kwargs['height']}px"
        if "justify" in kwargs:
            j = kwargs["justify"]
            styles["textAlign"] = "center" if j == "center" else ("right" if j == "right" else "left")
        if "anchor" in kwargs:
            a = str(kwargs["anchor"]).lower()
            if "w" in a:
                styles["textAlign"] = "left"
            elif "e" in a:
                styles["textAlign"] = "right"
            else:
                styles["textAlign"] = "center"
        if "insertbackground" in kwargs:
            styles["caretColor"] = kwargs["insertbackground"]
        if "highlightthickness" in kwargs:
            ht = int(kwargs["highlightthickness"])
            hb = kwargs.get("highlightbackground", "#888")
            styles["border"] = f"{ht}px solid {hb}" if ht > 0 else "none"
        elif "relief" in kwargs and kwargs["relief"] == "flat":
            styles["border"] = "none"
        if "bd" in kwargs or "borderwidth" in kwargs:
            bw = kwargs.get("bd", kwargs.get("borderwidth", 1))
            if int(bw) == 0:
                styles["border"] = "none"
            else:
                styles["borderWidth"] = f"{bw}px"
                styles["borderStyle"] = "solid"
        if "wraplength" in kwargs:
            styles["maxWidth"] = f"{kwargs['wraplength']}px"
            styles["whiteSpace"] = "normal"
        if "cursor" in kwargs:
            styles["cursor"] = kwargs["cursor"]
        if "state" in kwargs:
            st = kwargs["state"]
            js._tkBridge.setAttr(self.id, "disabled", st == DISABLED)
            if st == READONLY:
                js._tkBridge.setAttr(self.id, "readonly", "true")
        if "compound" in kwargs:
            self._compound = kwargs["compound"]
        if "text" in kwargs:
            self._text_cache = str(kwargs["text"])
        if "image" in kwargs:
            self._image_cache = kwargs["image"]
        if "text" in kwargs or "image" in kwargs or "compound" in kwargs:
            self._render_media_and_text()
        if "textvariable" in kwargs and kwargs["textvariable"] is not None:
            tv = kwargs["textvariable"]
            self._textvariable = tv
            js._tkBridge.setAttr(self.id, "textContent", tv.get())
            js._tkBridge.setAttr(self.id, "value", tv.get())
            tv._listeners.append(lambda v: (
                js._tkBridge.setAttr(self.id, "textContent", str(v)),
                js._tkBridge.setAttr(self.id, "value", str(v))
            ))
        if "variable" in kwargs and kwargs["variable"] is not None:
            var = kwargs["variable"]
            self._variable = var
            if isinstance(self, Radiobutton):
                js._tkBridge.setAttr(self.id, "checked", var.get() == self._value)
                var._listeners.append(lambda v: js._tkBridge.setAttr(self.id, "checked", v == self._value))
            else:
                js._tkBridge.setAttr(self.id, "checked", bool(var.get()))
                var._listeners.append(lambda v: js._tkBridge.setAttr(self.id, "checked", bool(v)))
        if "command" in kwargs and kwargs["command"] is not None:
            self._command = kwargs["command"]
            px = create_proxy(lambda e: self._command())
            self._proxies.append(px)
            js._tkBridge.bindEvent(self.id, "click", px)
        if styles:
            self._apply_styles(styles)
        return self

    config = configure

    def pack(self, **kwargs):
        styles = {}
        if "padx" in kwargs:
            l, r = _pad_css(kwargs["padx"])
            styles["marginLeft"] = l
            styles["marginRight"] = r
        if "pady" in kwargs:
            t, b = _pad_css(kwargs["pady"])
            styles["marginTop"] = t
            styles["marginBottom"] = b
        if "ipadx" in kwargs:
            l, r = _pad_css(kwargs["ipadx"])
            styles["paddingLeft"] = l
            styles["paddingRight"] = r
        if "ipady" in kwargs:
            t, b = _pad_css(kwargs["ipady"])
            styles["paddingTop"] = t
            styles["paddingBottom"] = b
        side = kwargs.get("side", TOP)
        if side in (LEFT, RIGHT):
            if self.master and hasattr(self.master, "_set_horizontal"):
                self.master._set_horizontal()
            styles["display"] = "inline-flex"
            styles["flexDirection"] = "column"
            styles["alignItems"] = "center"
        else:
            if not (self._image_cache and self._compound == "center"):
                styles["display"] = "block"
        fill = kwargs.get("fill", NONE)
        if fill in (X, BOTH):
            styles["width"] = "100%"
            styles["boxSizing"] = "border-box"
        self._apply_styles(styles)
        return self

    def grid(self, row=0, column=0, columnspan=1, rowspan=1, padx=0, pady=0, sticky="", **kwargs):
        if self.master and hasattr(self.master, "_ensure_grid"):
            self.master._ensure_grid()
        styles = {
            "gridRow": f"{int(row) + 1} / span {int(rowspan)}",
            "gridColumn": f"{int(column) + 1} / span {int(columnspan)}"
        }
        l, r = _pad_css(padx)
        t, b = _pad_css(pady)
        styles["margin"] = f"{t} {r} {b} {l}"
        if "w" in sticky and "e" in sticky:
            styles["width"] = "100%"
        self._apply_styles(styles)
        return self

    def place(self, x=0, y=0, relx=None, rely=None, width=None, height=None, anchor=None, **kwargs):
        if self.master and getattr(self.master, "id", None):
            js._tkBridge.setStyle(self.master.id, js.Object.fromEntries([["position", "relative"]]))
        styles = {"position": "absolute", "zIndex": "2"}
        styles["left"] = f"{float(relx)*100}%" if relx is not None else f"{x}px"
        styles["top"] = f"{float(rely)*100}%" if rely is not None else f"{y}px"
        if anchor == CENTER or anchor == "center":
            styles["transform"] = "translate(-50%, -50%)"
            styles["width"] = "92%"
            styles["textAlign"] = "center"
        if width is not None:
            styles["width"] = f"{width}px"
        if height is not None:
            styles["height"] = f"{height}px"
        self._apply_styles(styles)
        return self

    def pack_forget(self):
        self._apply_styles({"display": "none"})

    grid_forget = pack_forget

    def destroy(self):
        js._tkBridge.clearChildren(self.id)
        self._apply_styles({"display": "none"})

    def winfo_children(self):
        return []

    def bind(self, sequence, func, add=None):
        ev_map = {
            "<Return>": "keydown",
            "<Button-1>": "click",
            "<KeyRelease>": "keyup",
            "<FocusIn>": "focus",
            "<FocusOut>": "blur",
            "<MouseWheel>": "wheel",
            "<Configure>": "resize"
        }
        dom_ev = ev_map.get(sequence, "click")
        def _handler(e):
            if sequence == "<Return>" and getattr(e, "key", "") != "Enter":
                return
            class _Ev:
                keysym = getattr(e, "key", "")
                x = getattr(e, "offsetX", 0)
                y = getattr(e, "offsetY", 0)
                delta = getattr(e, "deltaY", 0)
            func(_Ev())
        px = create_proxy(_handler)
        self._proxies.append(px)
        js._tkBridge.bindEvent(self.id, dom_ev, px)

    def bind_all(self, sequence, func, add=None):
        pass

class Tk(Widget):
    def __init__(self):
        self.master = None
        self.id = None
        self._title = "tk"
        self._width = None
        self._height = None
        self._bg = "#161122"
        self._proxies = []
        js._tkBridge.showRoot(self._title, None, None, self._bg)

    def title(self, text):
        self._title = str(text)
        js._tkBridge.showRoot(self._title, self._width, self._height, self._bg)
        return self

    def geometry(self, geo_str):
        try:
            dims = geo_str.split("+")[0].lower().split("x")
            self._width = int(dims[0])
            self._height = int(dims[1])
            js._tkBridge.showRoot(self._title, self._width, self._height, self._bg)
        except Exception:
            pass
        return self

    def resizable(self, w=True, h=True):
        return self

    def configure(self, **kwargs):
        bg = kwargs.get("bg", kwargs.get("background"))
        if bg:
            self._bg = bg
            js._tkBridge.showRoot(self._title, self._width, self._height, self._bg)
        return self

    config = configure

    def _ensure_grid(self):
        body = js.document.getElementById("tk-root-body")
        body.style.display = "grid"
        body.style.gap = "6px"
        body.style.alignItems = "center"

    def update(self):
        pass

    update_idletasks = update

    def after(self, ms, func=None, *args):
        if func:
            px = create_proxy(lambda: func(*args))
            self._proxies.append(px)
            js.setTimeout(px, ms)

    def mainloop(self):
        pass

    def destroy(self):
        js._tkBridge.reset()

class Toplevel(Tk):
    pass

class Frame(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="div", **kwargs)
        self._apply_styles({
            "display": "flex",
            "flexDirection": "column",
            "alignItems": "center",
            "position": "relative"
        })

    def _set_horizontal(self):
        self._apply_styles({
            "display": "flex",
            "flexDirection": "row",
            "flexWrap": "wrap",
            "justifyContent": "center",
            "alignItems": "flex-start",
            "gap": "16px"
        })

    def _ensure_grid(self):
        self._apply_styles({
            "display": "grid",
            "gap": "6px",
            "alignItems": "center"
        })

LabelFrame = Frame

class Label(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="div", **kwargs)
        self._apply_styles({
            "lineHeight": "1.35",
            "whiteSpace": "pre-line"
        })

class Entry(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="input", **kwargs)
        js._tkBridge.setAttr(self.id, "type", "password" if kwargs.get("show") else "text")
        self._apply_styles({
            "borderRadius": "5px",
            "outline": "none",
            "boxSizing": "border-box",
            "padding": "4px 8px"
        })
        def _on_input(e):
            if self._textvariable is not None:
                self._textvariable._val = js._tkBridge.getValue(self.id)
        px = create_proxy(_on_input)
        self._proxies.append(px)
        js._tkBridge.bindEvent(self.id, "input", px)

    def get(self):
        return str(js._tkBridge.getValue(self.id))

    def insert(self, index, string):
        cur = self.get()
        if index in (END, "end"):
            new_val = cur + str(string)
        else:
            idx = int(index)
            new_val = cur[:idx] + str(string) + cur[idx:]
        js._tkBridge.setAttr(self.id, "value", new_val)
        if self._textvariable is not None:
            self._textvariable._val = new_val

    def delete(self, first, last=None):
        cur = self.get()
        if first == 0 and last in (END, "end"):
            new_val = ""
        elif last is None:
            idx = int(first)
            new_val = cur[:idx] + cur[idx+1:]
        else:
            i1 = int(first)
            i2 = len(cur) if last in (END, "end") else int(last)
            new_val = cur[:i1] + cur[i2:]
        js._tkBridge.setAttr(self.id, "value", new_val)
        if self._textvariable is not None:
            self._textvariable._val = new_val

class Button(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="button", **kwargs)
        js._tkBridge.setAttr(self.id, "type", "button")
        if not (self._image_cache and self._compound == "center"):
            self._apply_styles({"padding": "6px 14px"})
        self._apply_styles({
            "borderRadius": "18px",
            "cursor": "pointer",
            "transition": "opacity 0.15s, transform 0.1s"
        })

class Text(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="textarea", **kwargs)
        if "height" in kwargs:
            self._apply_styles({"height": f"{int(kwargs['height']) * 1.4}em"})
        self._apply_styles({
            "borderRadius": "6px",
            "padding": "6px",
            "resize": "vertical"
        })

    def get(self, index1="1.0", index2=END):
        return str(js._tkBridge.getValue(self.id))

    def insert(self, index, chars):
        cur = self.get()
        js._tkBridge.setAttr(self.id, "value", cur + str(chars))

    def delete(self, index1, index2=None):
        js._tkBridge.setAttr(self.id, "value", "")

class Checkbutton(Widget):
    def __init__(self, master=None, **kwargs):
        text = kwargs.pop("text", "")
        super().__init__(master, tag="label", **kwargs)
        self._apply_styles({"display": "inline-flex", "alignItems": "center", "gap": "6px", "cursor": "pointer"})
        self._chk_id = _next_id("chk")
        js._tkBridge.create(self._chk_id, "input", self.id)
        js._tkBridge.setAttr(self._chk_id, "type", "checkbox")
        lbl = _next_id("span")
        js._tkBridge.create(lbl, "span", self.id)
        js._tkBridge.setAttr(lbl, "textContent", str(text))
        if self._variable is not None:
            js._tkBridge.setAttr(self._chk_id, "checked", bool(self._variable.get()))
        def _on_chg(e):
            val = bool(js._tkBridge.getValue(self._chk_id))
            if self._variable is not None:
                self._variable.set(val)
            if self._command:
                self._command()
        px = create_proxy(_on_chg)
        self._proxies.append(px)
        js._tkBridge.bindEvent(self._chk_id, "change", px)

class Radiobutton(Widget):
    def __init__(self, master=None, **kwargs):
        text = kwargs.pop("text", "")
        val = kwargs.pop("value", text)
        super().__init__(master, tag="label", **kwargs)
        self._value = val
        self._apply_styles({"display": "inline-flex", "alignItems": "center", "gap": "6px", "cursor": "pointer"})
        self._rad_id = _next_id("rad")
        js._tkBridge.create(self._rad_id, "input", self.id)
        js._tkBridge.setAttr(self._rad_id, "type", "radio")
        lbl = _next_id("span")
        js._tkBridge.create(lbl, "span", self.id)
        js._tkBridge.setAttr(lbl, "textContent", str(text))
        if self._variable is not None:
            js._tkBridge.setAttr(self._rad_id, "checked", self._variable.get() == self._value)
            self._variable._listeners.append(lambda v: js._tkBridge.setAttr(self._rad_id, "checked", v == self._value))
        def _on_chg(e):
            if self._variable is not None:
                self._variable.set(self._value)
            if self._command:
                self._command()
        px = create_proxy(_on_chg)
        self._proxies.append(px)
        js._tkBridge.bindEvent(self._rad_id, "change", px)

class Scrollbar(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="div", **kwargs)
        self._apply_styles({"display": "none"})
    def set(self, *args):
        pass

class Canvas(Widget):
    def __init__(self, master=None, **kwargs):
        w = kwargs.pop("width", 360)
        h = kwargs.pop("height", 240)
        super().__init__(master, tag="canvas", **kwargs)
        js._tkBridge.setAttr(self.id, "width", str(w))
        js._tkBridge.setAttr(self.id, "height", str(h))
        self._items = []

    def _redraw(self):
        js._tkBridge.drawCanvas(self.id, js.JSON.parse(json.dumps(self._items)))

    def create_line(self, *coords, **kwargs):
        pts = list(coords[0]) if len(coords) == 1 else list(coords)
        self._items.append({"type": "line", "pts": pts, "fill": kwargs.get("fill", "#fff"), "width": kwargs.get("width", 1)})
        self._redraw()
        return len(self._items)

    def create_rectangle(self, x1, y1, x2, y2, **kwargs):
        self._items.append({"type": "rect", "x1": x1, "y1": y1, "x2": x2, "y2": y2, "fill": kwargs.get("fill", ""), "outline": kwargs.get("outline", ""), "width": kwargs.get("width", 1)})
        self._redraw()
        return len(self._items)

    def create_oval(self, x1, y1, x2, y2, **kwargs):
        self._items.append({"type": "oval", "x1": x1, "y1": y1, "x2": x2, "y2": y2, "fill": kwargs.get("fill", ""), "outline": kwargs.get("outline", ""), "width": kwargs.get("width", 1)})
        self._redraw()
        return len(self._items)

    def create_text(self, x, y, **kwargs):
        self._items.append({"type": "text", "x": x, "y": y, "text": kwargs.get("text", ""), "fill": kwargs.get("fill", "#fff")})
        self._redraw()
        return len(self._items)

    def create_window(self, *coords, window=None, **kwargs):
        if window is not None and self.master and getattr(self.master, "id", None):
            js._tkBridge.mountWindow(self.master.id, self.id, window.id)
        return 1

    def delete(self, tag_or_id):
        if tag_or_id == "all":
            self._items = []
            self._redraw()

    def bbox(self, *args):
        return (0, 0, 360, 400)

    def yview(self, *args):
        pass

    def yview_scroll(self, *args):
        pass

class _DummyTkApp:
    def call(self, *args):
        return ""
    def createcommand(self, *args):
        pass

class PhotoImage:
    def __init__(self, file=None, data=None, image=None, **kwargs):
        self._data_url = ""
        self.width = kwargs.get("width", 1)
        self.height = kwargs.get("height", 1)
        self.name = _next_id("img")
        self.tk = _DummyTkApp()
        if image is not None:
            buf = io.BytesIO()
            image.save(buf, format="PNG")
            b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
            self._data_url = f"data:image/png;base64,{b64}"
        elif file:
            try:
                with open(file, "rb") as f:
                    b64 = base64.b64encode(f.read()).decode("utf-8")
                ext = "png" if file.lower().endswith(".png") else "jpeg"
                self._data_url = f"data:image/{ext};base64,{b64}"
            except Exception:
                self._data_url = file
        elif data:
            if isinstance(data, bytes):
                b64 = base64.b64encode(data).decode("utf-8")
            else:
                b64 = str(data)
            self._data_url = f"data:image/png;base64,{b64}"

    def __str__(self):
        return self.name

    def blank(self):
        pass

    def put(self, data, to=None):
        pass

class _MessageBox:
    def showinfo(self, title="Info", message=""):
        js.alert(f"ℹ️ {title}\\n\\n{message}")
    def showwarning(self, title="Advertencia", message=""):
        js.alert(f"⚠️ {title}\\n\\n{message}")
    def showerror(self, title="Error", message=""):
        js.alert(f"❌ {title}\\n\\n{message}")
    def askyesno(self, title="Confirmar", message=""):
        return bool(js.confirm(f"❓ {title}\\n\\n{message}"))

messagebox = _MessageBox()

class _SimpleDialog:
    def askstring(self, title, prompt, **kwargs):
        return js.prompt(f"{title}: {prompt}")
    def askinteger(self, title, prompt, **kwargs):
        v = js.prompt(f"{title}: {prompt}")
        return int(v) if v is not None else None
    def askfloat(self, title, prompt, **kwargs):
        v = js.prompt(f"{title}: {prompt}")
        return float(v) if v is not None else None

simpledialog = _SimpleDialog()

class _Combobox(Entry):
    def __init__(self, master=None, values=None, **kwargs):
        kwargs.pop("state", None)
        super().__init__(master, **kwargs)
        self._values = list(values) if values else []
        if self._values and not self.get():
            self.insert(0, str(self._values[0]))
    def current(self, index=None):
        if index is not None and 0 <= index < len(self._values):
            self.delete(0, END)
            self.insert(0, str(self._values[index]))
        return 0
    def configure(self, **kwargs):
        if "values" in kwargs:
            self._values = list(kwargs.pop("values"))
        super().configure(**kwargs)
    config = configure

class _Progressbar(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="progress", **kwargs)
        js._tkBridge.setAttr(self.id, "max", str(kwargs.get("maximum", 100)))
        js._tkBridge.setAttr(self.id, "value", str(kwargs.get("value", 0)))
    def step(self, amount=1.0):
        cur = float(js._tkBridge.getValue(self.id) or 0)
        js._tkBridge.setAttr(self.id, "value", str(cur + amount))

class _Separator(Widget):
    def __init__(self, master=None, **kwargs):
        super().__init__(master, tag="hr", **kwargs)
        self._apply_styles({"width": "100%", "borderColor": "rgba(224,36,255,0.35)", "margin": "6px 0"})

class _TtkStyle:
    def __init__(self, *args, **kwargs): pass
    def theme_use(self, *args, **kwargs): pass
    def configure(self, *args, **kwargs): pass
    def map(self, *args, **kwargs): pass

class _TtkModule:
    Frame = Frame
    LabelFrame = Frame
    Label = Label
    Button = Button
    Entry = Entry
    Checkbutton = Checkbutton
    Radiobutton = Radiobutton
    Scrollbar = Scrollbar
    Combobox = _Combobox
    Progressbar = _Progressbar
    Separator = _Separator
    Notebook = Frame
    Style = _TtkStyle
    def __getattr__(self, name):
        return Frame

ttk = _TtkModule()
sys.modules["tkinter.ttk"] = ttk

# Puente para PIL.ImageTk.PhotoImage
imagetk_mod = types.ModuleType("PIL.ImageTk")
class _PilPhotoImage(PhotoImage):
    def __init__(self, image=None, size=None, **kwargs):
        super().__init__(image=image, **kwargs)
imagetk_mod.PhotoImage = _PilPhotoImage
sys.modules["PIL.ImageTk"] = imagetk_mod
`;

export function initTkBridge(appendConsoleText) {
  const tkWindowContainer = document.getElementById("tk-window-container");
  const tkWindowTitle = document.getElementById("tk-window-title");
  const tkRootBody = document.getElementById("tk-root-body");
  const closeBtn = document.getElementById("tk-close-btn");

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      tkWindowContainer.style.display = "none";
    });
  }

  window._tkBridge = {
    elements: {},
    reset() {
      this.elements = {};
      tkRootBody.innerHTML = "";
      tkRootBody.style.width = "";
      tkRootBody.style.minHeight = "";
      tkRootBody.style.transform = "";
      tkRootBody.style.marginBottom = "";
      tkRootBody.style.marginRight = "";
      tkWindowTitle.textContent = "tk";
      tkWindowContainer.style.display = "none";
    },
    showRoot(title, width, height, bg) {
      tkWindowContainer.style.display = "block";
      tkWindowContainer.style.overflow = "hidden";
      if (title) tkWindowTitle.textContent = title;
      if (bg) tkRootBody.style.backgroundColor = bg;

      const targetW = width || 1100;
      const targetH = height || 720;
      const availableW = tkWindowContainer.clientWidth || 760;
      const scale = Math.min(1, (availableW - 16) / targetW);

      tkRootBody.style.width = targetW + "px";
      tkRootBody.style.minHeight = targetH + "px";
      tkRootBody.style.transformOrigin = "top left";
      tkRootBody.style.transform = `scale(${scale})`;
      tkRootBody.style.marginBottom = `-${targetH * (1 - scale)}px`;
      tkRootBody.style.marginRight = `-${targetW * (1 - scale)}px`;
    },
    create(id, tag, parentId) {
      const el = document.createElement(tag);
      el.dataset.tkId = id;
      this.elements[id] = el;
      const parent = parentId && this.elements[parentId] ? this.elements[parentId] : tkRootBody;
      parent.appendChild(el);
      return el;
    },
    setStyle(id, stylesObj) {
      const el = this.elements[id];
      if (!el) return;
      for (const [k, v] of Object.entries(stylesObj)) {
        if (v !== null && v !== undefined) el.style[k] = v;
      }
    },
    setAttr(id, attr, val) {
      const el = this.elements[id];
      if (!el) return;
      if (attr === "textContent") el.textContent = val;
      else if (attr === "innerHTML") el.innerHTML = val;
      else if (attr === "value") el.value = val;
      else if (attr === "checked") el.checked = Boolean(val);
      else if (attr === "disabled") el.disabled = Boolean(val);
      else el.setAttribute(attr, val);
    },
    getValue(id) {
      const el = this.elements[id];
      if (!el) return "";
      if (el.type === "checkbox" || el.type === "radio") return el.checked;
      return el.value ?? el.textContent ?? "";
    },
    bindEvent(id, eventName, pyCallback) {
      const el = this.elements[id];
      if (!el) return;
      el.addEventListener(eventName, (e) => {
        try {
          pyCallback(e);
        } catch (err) {
          appendConsoleText(err.toString(), true);
        }
      });
    },
    clearChildren(id) {
      const el = id ? this.elements[id] : tkRootBody;
      if (el) el.innerHTML = "";
    },
    mountWindow(masterId, canvasId, windowId) {
      const master = this.elements[masterId];
      const canvas = this.elements[canvasId];
      const win = this.elements[windowId];
      if (master && win) {
        master.appendChild(win);
        win.style.maxHeight = "420px";
        win.style.overflowY = "auto";
        win.style.width = "340px";
        win.style.lineHeight = "normal";
      }
      if (canvas) {
        canvas.style.display = "none";
      }
    },
    drawCanvas(id, cmds) {
      const canvas = this.elements[id];
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const c of cmds) {
        if (c.type === "line") {
          ctx.beginPath();
          ctx.strokeStyle = c.fill || "#ffffff";
          ctx.lineWidth = c.width || 1;
          ctx.moveTo(c.pts[0], c.pts[1]);
          for (let i = 2; i < c.pts.length; i += 2) ctx.lineTo(c.pts[i], c.pts[i + 1]);
          ctx.stroke();
        } else if (c.type === "rect") {
          if (c.fill) { ctx.fillStyle = c.fill; ctx.fillRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1); }
          if (c.outline) { ctx.strokeStyle = c.outline; ctx.lineWidth = c.width || 1; ctx.strokeRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1); }
        } else if (c.type === "oval") {
          ctx.beginPath();
          const rx = Math.abs(c.x2 - c.x1) / 2, ry = Math.abs(c.y2 - c.y1) / 2;
          ctx.ellipse((c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2, rx, ry, 0, 0, Math.PI * 2);
          if (c.fill) { ctx.fillStyle = c.fill; ctx.fill(); }
          if (c.outline) { ctx.strokeStyle = c.outline; ctx.lineWidth = c.width || 1; ctx.stroke(); }
        } else if (c.type === "text") {
          ctx.fillStyle = c.fill || "#ffffff";
          ctx.font = c.font || "14px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(c.text || "", c.x, c.y);
        }
      }
    }
  };
}
function toggleSimulador(id, clase) {
  // Obtener el simulador que se quiere mostrar
  const actual = document.getElementById(id);

  // Obtener todos los simuladores del mismo grupo
  const simuladores = document.querySelectorAll("." + clase);

  // Verificar si ya está visible
  const estaVisible = actual.style.display === "block";

  // Ocultar todos los simuladores
  simuladores.forEach(sim => {
    sim.style.display = "none";
  });

  // Si NO estaba visible, lo mostramos
  if (!estaVisible) {
    const iframe = actual.querySelector("iframe");
    if (iframe && !iframe.getAttribute("src") && iframe.dataset.src) {
      iframe.setAttribute("src", iframe.dataset.src);
    }
    actual.style.display = "block";
  }
}

//a) Sistema de polea y correa
// Función para realizar la operación en opcion ia)Cálculo de relación de transmisión de velocidad del mecanismo de un una correa plana en m de Sistema de polea y correa
function operacion_ia() {
          var label_num_D1 = parseFloat(document.getElementById('label_num_D1').value);
          var label_num_D2 = parseFloat(document.getElementById('label_num_D2').value);
    
          var i = (label_num_D1)/(label_num_D2);
    
          document.getElementById('resultado').innerHTML = "" + i;
        }

        function mostrarImagen_ia() {
            var imageContainer = document.getElementById('imageContainer');
            var image = document.createElement('img');
            image.src = '/static/ia%29_relacion_transmision.JPG'; // Reemplaza con la ruta de tu imagen
            image.style.width = '350px'; // Set the desired width
            image.style.height = '250px';
        
            // Agregar estilo para el efecto de luz
            image.style.borderRadius = '10px';
            image.style.boxShadow = '0 0 20px rgba(255, 255, 255, 0.7)'; // Cambia el valor según tus preferencias

            imageContainer.innerHTML = ''; // Limpiar el contenedor de imágenes
            imageContainer.style.display = 'flex';
            imageContainer.style.justifyContent = 'center';
            imageContainer.style.alignItems = 'center';
            imageContainer.appendChild(image); // Agregar la imagen al contenedor
    }

  (function () {
    $('[data-toggle="popover"]').popover({
      template: '<div class="popover custom-popover" role="tooltip"><div class="arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div></div>'
    })
      .on('shown.bs.popover', function () {
        MathJax.Hub.Queue(['Typeset', MathJax.Hub, $(this).next('.popover').find('.popover-body')[0]]);
      });
  });
    (function() {
        $('[data-toggle="popover"]').popover();
    });
// Función para realizar la operación en opcion iia)Simulacion del calculo de la velocidad que gira el eje conducido de correa plana en rpm de Sistema de polea y correa
    function operacion_iia() {
          var label_num_D1 = parseFloat(document.getElementById('label_num_D1').value);
          var label_num_N1 = parseFloat(document.getElementById('label_num_N1').value);
          var label_num_D2 = parseFloat(document.getElementById('label_num_D2').value);
    
          var N2 = (label_num_D1)*(label_num_N1)/(label_num_D2);
    
          document.getElementById('resultado').innerHTML = "" + N2;
        }

        function mostrarImagen_iia() {
            var imageContainer = document.getElementById('imageContainer');
            var image = document.createElement('img');
            image.src = '/static/iia%29velocidad_eje.JPG'; // Reemplaza con la ruta de tu imagen
            image.style.width = '350px'; // Set the desired width
            image.style.height = '250px';
        
            // Agregar estilo para el efecto de luz
            image.style.borderRadius = '10px';
            image.style.boxShadow = '0 0 20px rgba(255, 255, 255, 0.7)'; // Cambia el valor según tus preferencias

            imageContainer.innerHTML = ''; // Limpiar el contenedor de imágenes
            imageContainer.style.display = 'flex';
            imageContainer.style.justifyContent = 'center';
            imageContainer.style.alignItems = 'center';
            imageContainer.appendChild(image); // Agregar la imagen al contenedor
    }

  (function () {
    $('[data-toggle="popover"]').popover({
      template: '<div class="popover custom-popover" role="tooltip"><div class="arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div></div>'
    })
      .on('shown.bs.popover', function () {
        MathJax.Hub.Queue(['Typeset', MathJax.Hub, $(this).next('.popover').find('.popover-body')[0]]);
      });
  });
    (function() {
        $('[data-toggle="popover"]').popover();
    });

// Función para realizar la operación en opcion iiia)Simulacion Simulacion del calculo de la longitud de la correa que se necesita en mm
    function operacion_iiia() {
          var label_num_longitud1 = parseFloat(document.getElementById('label_num_longitud1').value);
          var label_num_longitud2 = parseFloat(document.getElementById('label_num_longitud2').value);
          var label_num_longitud3 = parseFloat(document.getElementById('label_num_longitud3').value);
    
          var L = Math.PI*(label_num_longitud1 + label_num_longitud2) + 2 * Math.sqrt(Math.pow(label_num_longitud3,2) + Math.pow(label_num_longitud1 - label_num_longitud2, 2));
    
          document.getElementById('resultado').innerHTML = "" + L;
        }

        function mostrarImagen_iiia() {
            var imageContainer = document.getElementById('imageContainer');
            var image = document.createElement('img');
            image.src = '/static/longitud_correa.png'; // Reemplaza con la ruta de tu imagen
            image.style.width = '350px'; // Set the desired width
            image.style.height = '250px';
        
            // Agregar estilo para el efecto de luz
            image.style.borderRadius = '10px';
            image.style.boxShadow = '0 0 20px rgba(255, 255, 255, 0.7)'; // Cambia el valor según tus preferencias

            imageContainer.innerHTML = ''; // Limpiar el contenedor de imágenes
            imageContainer.style.display = 'flex';
            imageContainer.style.justifyContent = 'center';
            imageContainer.style.alignItems = 'center';
            imageContainer.appendChild(image); // Agregar la imagen al contenedor
    }

  (function () {
    $('[data-toggle="popover"]').popover({
      template: '<div class="popover custom-popover" role="tooltip"><div class="arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div></div>'
    })
      .on('shown.bs.popover', function () {
        MathJax.Hub.Queue(['Typeset', MathJax.Hub, $(this).next('.popover').find('.popover-body')[0]]);
      });
  });
    (function() {
        $('[data-toggle="popover"]').popover();
    });

// Función para realizar la operación en opcion h) Accionamiento por cremallera y por tornillo sin fin
function operacion() {
          var z = parseFloat(document.getElementById('z').value);
          var m = parseFloat(document.getElementById('m').value);
    
          var s = z * m * Math.PI;

          document.getElementById('resultado_s').innerHTML = "" + s;
        }


        function mostrarImagen() {
        var imageContainer = document.getElementById('imageContainer');
        var image = document.createElement('img');
        image.src = '/static/cremallera_opcion_h%29.png'; // Reemplaza con la ruta de tu imagen
        image.style.width = '350px'; // Set the desired width
        image.style.height = '250px';
        
        // Agregar estilo para el efecto de luz
        image.style.borderRadius = '10px';
        image.style.boxShadow = '0 0 20px rgba(255, 255, 255, 0.7)'; // Cambia el valor según tus preferencias

        imageContainer.innerHTML = ''; // Limpiar el contenedor de imágenes
        imageContainer.style.display = 'flex';
        imageContainer.style.justifyContent = 'center';
        imageContainer.style.alignItems = 'center';
        imageContainer.appendChild(image); // Agregar la imagen al contenedor
    }

  (function () {
    $('[data-toggle="popover"]').popover({
      template: '<div class="popover custom-popover" role="tooltip"><div class="arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div></div>'
    })
      .on('shown.bs.popover', function () {
        MathJax.Hub.Queue(['Typeset', MathJax.Hub, $(this).next('.popover').find('.popover-body')[0]]);
      });
  });
    (function() {
        $('[data-toggle="popover"]').popover();
    });

// vista de datos.html para guardar datos en localStorage y mostrar en una tabla los registros de estudiantes
function myfunc(event)
        {
            event.preventDefault();

            var nombre = document.getElementById("nombre").value;
            var grupo = document.getElementById("grupo").value;
            var especialidad = document.getElementById("especialidad").value;
            var fecha = document.getElementById("fecha").value;

            var data = {
                nombre: nombre,
                grupo: grupo,
                especialidad: especialidad,
                fecha: fecha
            };
            var savedData = localStorage.getItem('userData');
            var parsedData = savedData ? JSON.parse(savedData) : [];
            parsedData.push(data);
            localStorage.setItem('userData', JSON.stringify(parsedData));

            addRowToTable(nombre, grupo, especialidad, fecha);

        }

  
        function addRowToTable(nombre, grupo, especialidad, fecha) 
        {
            var table = document.getElementById("dataTable");

            if (!table) return;

            var newRow = table.insertRow();

            var cell1 = newRow.insertCell();
            cell1.textContent = nombre;

            var cell2 = newRow.insertCell();
            cell2.textContent = grupo;

            var cell3 = newRow.insertCell();
            cell3.textContent = especialidad;

            var cell4 = newRow.insertCell();
            cell4.textContent = fecha;

            var cell5 = newRow.insertCell();
            var editButton = document.createElement("button");
            editButton.textContent = "Editar";
            editButton.classList.add("btn-guardar-tabla-csv");
            editButton.addEventListener("click", function() 
            {
              editarFila(newRow);
            });
            cell5.appendChild(editButton);
        }
        
        function mostrarDatosEnTabla() {
          if (!document.getElementById("dataTable")) return; // Verificar si la tabla existe antes de continuar

          var savedData = localStorage.getItem('userData');
          if (savedData) {
              var parsedData = JSON.parse(savedData);
              parsedData.forEach(function (data) {
                  addRowToTable(data.nombre, data.grupo, data.especialidad, data.fecha);
              });
          }
        }

        function editarFila(row) 
        {
            var nombre = prompt("Ingrese el nuevo nombre");
            var grupo = prompt("Ingrese el nuevo grupo");
            var especialidad = prompt("Ingrese la nueva especialidad");
            var fecha = prompt("Ingrese la nueva fecha");

            if (nombre && grupo && especialidad && fecha) 
            {
              var cells = row.getElementsByTagName("td");
              cells[0].textContent = nombre;
              cells[1].textContent = grupo;
              cells[2].textContent = especialidad;
              cells[3].textContent = fecha;

              // Actualizar los datos en localStorage si es necesario
              var savedData = localStorage.getItem('userData');
              if (savedData) 
              {
                var parsedData = JSON.parse(savedData);
                var rowIndex = row.rowIndex - 1;
                parsedData[rowIndex].nombre = nombre;
                parsedData[rowIndex].grupo = grupo;
                parsedData[rowIndex].especialidad = especialidad;
                parsedData[rowIndex].fecha = fecha;
                localStorage.setItem('userData', JSON.stringify(parsedData));
              }
              } else {
                 alert("Debe ingresar todos los campos para editar la fila.");
              }
        }


        window.addEventListener('load', mostrarDatosEnTabla)

  
  function guardarDatos() {
      var nombre = document.getElementById("nombre").value;
      var grupo = document.getElementById("grupo").value;
      var especialidad = document.getElementById("especialidad").value;
      var fecha = document.getElementById("fecha").value;

      var datos = [nombre, grupo, especialidad, fecha];
      var csv = datos.join(",") + "\n";

      var link = document.createElement("a");
      link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
      link.download = "datos_usuario.csv";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }


/// Scroll interactivo para la vista principal de simulacion_mecanismos.html

function efectoScroll() {
  const header = document.querySelector(".section-header");

window.addEventListener("scroll", () => {
  let scroll = window.scrollY;

  // cuánto tarda en desaparecer (ajústalo)
  let maxScroll = 200;

  // calcula opacidad entre 1 y 0.3
  let opacity = 1 - (scroll / maxScroll);

  if (opacity < 0.3) opacity = 0.3;

  header.style.background = `rgba(0, 0, 0, ${opacity})`;
});

}


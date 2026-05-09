# Windows Tool - Guía de Uso

## 1. Introducción

Windows Tool es una herramienta que permite crear ventanas draggables y resizables dentro de cualquier elemento del DOM. Cada ventana incluye su propia área de contenido donde puedes insertar lo que desees.

## 2. Requisitos

- Archivo HTML con un elemento contenedor (parent)
- Librería windows_tool.js
- Archivo de estilos windows_tool.css

**Inclusión en tu proyecto:**

```html
<head>
  <link rel="stylesheet" href="windows_tool/windows_tool.css">
</head>
<body>
  <div id="mi-contenedor"></div>
  <script src="windows_tool/windows_tool.js"></script>
</body>
```

## 3. Uso Básico

### Crear una ventana

```javascript
const miVentana = WindowManager.create({
  parent: document.getElementById('mi-contenedor'),
  title: 'Mi Ventana',
  width: 400,
  height: 300
});

// Insertar contenido en el área principal
miVentana.main.innerHTML = '<h1>¡Hola Mundo!</h1>';
```

### Opciones de creación

| Opción | Tipo | Descripción | Valor por defecto |
|--------|------|-------------|-------------------|
| `parent` | HTMLElement | **Requerido**. Elemento donde se creará la ventana | - |
| `title` | string | Título de la ventana | `""` |
| `titleBg` | string | Color de fondo del header (hex, rgb, etc.) | `#333` |
| `titleColor` | string | Color del texto del título | `#fff` |
| `bg` | string | Color de fondo del área de contenido | `#1a1a1a` |
| `width` | number | Ancho inicial en píxeles | 50% del padre |
| `height` | number | Alto inicial en píxeles | 50% del padre |
| `x` | number | Posición X inicial | Centrado |
| `y` | number | Posición Y inicial | Centrado |

## 4. Métodos Públicos

### Control de estado

```javascript
miVentana.close()           // Oculta la ventana (visible: false)
miVentana.destroy()         // Elimina la ventana del DOM
miVentana.minimize()        // Minimiza la ventana
miVentana.maximize()        // Maximiza la ventana
miVentana.restore()         // Restaura al tamaño/posición original
miVentana.toggleMaximize() // Alterna entre maximize y restore
```

### Consulta de estado

```javascript
miVentana.isMinimized()    // true si está minimizada
miVentana.isMaximized()    // true si está maximizada
miVentana.isVisible()      // true si está visible
miVentana.getState()       // Devuelve objeto con el estado completo
miVentana.getId()          // Devuelve el ID único de la ventana

### Objeto de estado

El método `getState()` devuelve un objeto con todas las propiedades necesarias para recrear la ventana:

```javascript
const state = miVentana.getState();
// {
//   x: 100,
//   y: 50,
//   width: 400,
//   height: 300,
//   state: 'normal',      // 'normal' | 'minimized' | 'maximized'
//   isMinimized: false,
//   isMaximized: false,
//   isVisible: true,
//   title: 'Mi Ventana',
//   titleBg: '#333',
//   titleColor: '#fff',
//   bg: '#1a1a1a'
// }
```

### Recrear ventana desde estado

Para restaurar una ventana con su contenido:

```javascript
// Guardar estado y contenido
const state = miVentana.getState();
const contenido = miVentana.main.innerHTML;

// Recrear en otro contenedor o sesión
const nuevaVentana = WindowManager.createFromState(
  document.getElementById('nuevo-contenedor'),
  state,
  contenido
);
```

El método `createFromState` acepta:
- `parent` (HTMLElement): Contenedor donde se creará la ventana
- `state` (object): Estado devuelto por getState()
- `content` (string|HTMLElement): Contenido a insertar en el área principal (opcional)
```

### Modificación de propiedades

```javascript
miVentana.setTitle('Nuevo título')
miVentana.setSize(500, 400)       // Ancho, Alto
miVentana.setPosition(100, 50)   // X, Y
miVentana.setTitleColor('#ff0000')
miVentana.setTitleBg('#333333')
miVentana.setBg('#1a1a1a')

// Actualizar varias propiedades a la vez
miVentana.update({
  title: 'Título actualizado',
  width: 600,
  titleBg: '#444'
})
```

### Acceso a elementos

```javascript
miVentana.main      // Elemento div donde insertar el contenido
miVentana.window    // Referencia al elemento raíz de la ventana
miVentana.focus()   // Trae la ventana al frente (z-index)
```

## 5. Eventos

La herramienta emite eventos en el `document` que puedes escuchar:

```javascript
document.addEventListener('window-created', (e) => {
  console.log('Ventana creada:', e.detail.id, e.detail.state);
});

document.addEventListener('window-closed', (e) => {
  console.log('Ventana cerrada:', e.detail.id);
});

document.addEventListener('window-minimized', (e) => {
  console.log('Ventana minimizada:', e.detail.id);
});

document.addEventListener('window-maximized', (e) => {
  console.log('Ventana maximizada:', e.detail.id);
});

document.addEventListener('window-restored', (e) => {
  console.log('Ventana restaurada:', e.detail.id, e.detail.prevState);
});
```

## 6. Interacción con la Ventana

### Por el usuario final

- **Mover**: Arrastrar desde el header (barra de título)
- **Redimensionar**: Desde los bordes o las 4 esquinas
- **Maximizar**: Click en el botón de maximizar (🠉)
- **Minimizar**: Click en el botón de minimizar (🠋)
- **Restaurar**: Click en el botón de restaurar (🗗)
- **Cerrar**: Click en el botón X
- **Editar título**: Doble click en el área del título

### Botones de control

Los botones se muestran dinámicamente según el estado:
- Normal: 🠋 (minimizar) + 🠉 (maximizar)
- Maximizada: 🠋 (minimizar) + 🗗 (restaurar)
- Minimizada: 🗗 (restaurar) + 🠉 (maximizar)

## 7. Estilos CSS

Las clases CSS principal que puedes personalizar:

| Clase | Descripción |
|-------|-------------|
| `.wt-window` | Contenedor principal de la ventana |
| `.wt-header` | Barra de título |
| `.wt-title` | Texto del título |
| `.wt-controls` | Contenedor de botones |
| `.wt-btn` | Estilo base de los botones |
| `.wt-btn.close` | Estilo del botón cerrar (hover rojo) |
| `.wt-main` | Área de contenido |
| `.wt-resize` | Handles de redimensionado |

### Ejemplo de personalización

```css
/* Cambiar el color del borde de las ventanas */
.wt-window {
  border-color: #666;
}

/* Estilo del botón cerrar al hover */
.wt-btn.close:hover {
  background: #ff4444;
}
```

## 8. Ejemplo Completo

```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="windows_tool/windows_tool.css">
</head>
<body>
  <div id="escritorio" style="width: 100%; height: 100vh; position: relative;">
    <p>Haz clic para crear ventanas</p>
  </div>

  <script src="windows_tool/windows_tool.js"></script>
  <script>
    const escritorio = document.getElementById('escritorio');
    let contador = 0;

    escritorio.addEventListener('click', (e) => {
      if (e.target === escritorio || e.target.tagName === 'P') {
        contador++;
        const win = WindowManager.create({
          parent: escritorio,
          title: `Ventana ${contador}`,
          width: 300,
          height: 200
        });

        win.main.innerHTML = `
          <div style="padding: 10px;">
            <h3>Ventana ${contador}</h3>
            <p>Contenido de ejemplo</p>
          </div>
        `;
      }
    });
  </script>
</body>
</html>
```

## 9. Ejemplo de Persistenciay Recuperación

Para guardar y recuperar ventanas:

```javascript
// Guardar el estado de una ventana antes de cerrarla
document.addEventListener('window-closed', (e) => {
  const win = windowInstances.get(e.detail.id);
  if (win) {
    const estado = win.getState();
    const contenido = win.main.innerHTML;
    // Guardar en localStorage, base de datos, etc.
    localStorage.setItem('miVentana', JSON.stringify({ estado, contenido }));
  }
});

// Recuperar la ventana
const saved = JSON.parse(localStorage.getItem('miVentana'));
if (saved) {
  WindowManager.createFromState(
    document.getElementById('escritorio'),
    saved.estado,
    saved.contenido
  );
}
```

## 10. Limitaciones Conocidas

- No requiere dependencias (vanilla JS)
- Sin animaciones por ahora
- Las ventanas minimizadas siempre quedan detrás de las ventanas normales
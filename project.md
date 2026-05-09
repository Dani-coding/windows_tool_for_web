# Windows Tool - Documentación del Proyecto

## 1. Descripción General

Herramienta encapsulada e independiente para crear ventanas draggables y resizables dentro de un elemento del DOM. El usuario puede insertar cualquier contenido dentro de la ventana.

## 2. Estructura de Archivos

```
proyecto/
├── index.html           # HTML del proyecto de prueba
├── styles.css           # Estilos del proyecto de prueba
├── script.js            # Lógica del proyecto de prueba
├── project.md           # Este documento
└── windows_tool/        # Herramienta reutilizable
    ├── windows_tool.js  # Lógica de la herramienta
    └── windows_tool.css # Estilos de la herramienta (si fuera necesario)
```

## 3. API

### WindowManager.create(opts)

Crea una nueva ventana y devuelve un objeto con todos los métodos disponibles.

#### Opciones (opts)

| Propiedad | Tipo | Requerido | Default |
|-----------|------|-----------|---------|
| `parent` | HTMLElement | Sí | - |
| `title` | string | No | `""` |
| `titleBg` | string | No | `#333` |
| `titleColor` | string | No | `#fff` |
| `bg` | string | No | `#1a1a1a` |
| `width` | number | No | 50% del padre |
| `height` | number | No | 50% del padre |
| `x` | number | No | centrado |
| `y` | number | No | centrado |

#### Objeto Retornado

```js
{
  id,           // string único
  main,         // elemento main para inyectar contenido
  window,       // referencia completa al elemento ventana

  // Estado
  close(), destroy(), minimize(), maximize(), restore(), toggleMaximize(),
  isMinimized(), isMaximized(), isVisible(),

  // Setters individuales
  setTitle(str), setSize(w, h), setPosition(x, y),
  setTitleColor(c), setTitleBg(c), setBg(c),

  // Setter agrupado
  update({ title, width, height, x, y, titleBg, titleColor, bg }),

  // Getters
  getState(), getId(), getMain(), focus()
}
```

### Descripción de Métodos

#### Estado

- `close()` - Oculta la ventana (visible: false)
- `destroy()` - Elimina la ventana del DOM completamente
- `minimize()` - Convierte la ventana en icono
- `maximize()` - Ocupa todo el área del padre
- `restore()` - Restaura a tamaño/posición previos
- `toggleMaximize()` - Alterna entre maximized/restored
- `isMinimized()` - Devuelve booleano
- `isMaximized()` - Devuelve booleano
- `isVisible()` - Devuelve booleano
- `focus()` - Trae la ventana al frente

#### Setters

- `setTitle(str)` - Actualiza el título
- `setSize(w, h)` - Actualiza ancho y alto
- `setPosition(x, y)` - Actualiza posición
- `setTitleColor(c)` - Color del texto del título
- `setTitleBg(c)` - Color de fondo del header
- `setBg(c)` - Color de fondo del main
- `update(obj)` - Actualiza múltiples propiedades a la vez

#### Getters

- `getState()` - Devuelve objeto con { x, y, width, height, isMinimized, isMaximized, isVisible, title }
- `getId()` - Devuelve el ID único de la ventana
- `getMain()` - Devuelve el elemento main para contenido

## 4. Comportamiento

### Drag

- Se arrastra desde el header (no desde los botones)
- Cursor indica movimiento
- La ventana sigue al mouse

### Resize

- Bordes laterales: resize horizontal
- Esquinas: resize en 2 direcciones
- Cursor indica la dirección de resize según la zona

### Editar Título

- Dobleclick en el área del título
- Input editable sobre el propio título
- Contenido seleccionado
- Enter: confirmar cambio (aplicar trim)
- Escape: cancelar
- Click fuera: cancelar

### Botones de Control

Estilo Windows:
- **Cerrar** (X) - siempre visible, siempre a la derecha
- **Maximizar** (□) - visible si no está maximizada
- **Minimizar** (─) - visible si no está minimizada

Solo 2 botones visibles a la vez (el activo no aparece).

### Ventanas Minimizadas

- Icono de tamaño fijo (configurable, default predefinido)
- Título debajo del icono
- Se apilan horizontalmente a la izquierda del parent
- Si no caben, nueva línea por encima
- No se superponen

### Z-Index

- La última ventana con interacción pasa al frente
- Las maximizadas tienen mayor z-index que las normales
- Las minimizadas mantienen su z-index

### Tamaño Mínimo

- 200x150px mínimo para evitar ventanas illegibles

### Overflow

- El main tiene `overflow: auto` por defecto

## 5. Eventos

Emitidos en el document:

| Evento | Detail |
|--------|--------|
| `window-created` | `{ id, state }` |
| `window-maximized` | `{ id }` |
| `window-restored` | `{ id, prevState }` |
| `window-minimized` | `{ id }` |
| `window-closed` | `{ id }` |

## 6. Proyecto de Prueba (Index)

- Fondo oscuro
- Cada click crea una nueva ventana
- Para testear el uso de la herramienta
- Crear una secuencia de 4 tipos de ventanas distintas para cada click, probando diferentes configuraciones iniciales

## 7. Notas

- Sin dependencias (vanilla JS, HTML, CSS)
- Sin animaciones por ahora (prioridad a funcionalidad)
- No hay persistencia localStorage (el usuario puede usar getState() si quiere guardar)
- Accesibilidad: no es prioridad inicial pero se tendrá en cuenta para futuro
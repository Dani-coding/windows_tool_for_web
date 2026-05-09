# Windows Tool - Cómo Funciona

## 1. Arquitectura General

La herramienta está encapsulada en un IIFE (Immediately Invoked Function Expression) que evita contaminar el espacio de nombres global. Solo expone un objeto `WindowManager`.

### Estructura de archivos

```
windows_tool/
├── windows_tool.js    # Lógica principal (clases, eventos, manipulación DOM)
└── windows_tool.css   # Estilos de los componentes visuales
```

### Flujo de ejecución

```
WindowManager.create(opts)
    ↓
new Window(opts)
    ├── _createDOM()        → Crea estructura HTML
    ├── _initPosition()     → Calcula posición inicial
    ├── _bindEvents()      → Asocia event listeners
    └── _updateZIndex()     → Asigna z-index inicial
    ↓
Devuelve objeto con métodos públicos
```

## 2. Clase Window (私有)

La clase `Window` gestiona todo el ciclo de vida de una ventana individual.

### 2.1 Propiedades principales

| Propiedad | Tipo | Descripción |
|-----------|------|-------------|
| `_state` | string | Estado actual: `'normal'`, `'minimized'`, `'maximized'` |
| `_x`, `_y` | number | Posición actual (siempre representa el estado "normal") |
| `_width`, `_height` | number | Dimensiones actuales (siempre representa el estado "normal") |
| `_title` | string | Título de la ventana |
| `_titleBg`, `_titleColor` | string | Colores del header |
| `_bg` | string | Color de fondo del área de contenido |
| `_minimizeOrder` | number | Orden de minimización (para stacking) |

### 2.2 Constantes globales

```javascript
MIN_WIDTH = 200          // Ancho mínimo de ventana
MIN_HEIGHT = 150        // Alto mínimo de ventana
MINIMIZED_WIDTH = 100    // Ancho de miniatura
MINIMIZED_HEIGHT_TOTAL = 84  // Alto total de miniatura
BASE_Z_INDEX = 100      // Z-index base
```

### 2.3 Variables de módulo

```javascript
windowIdCounter     // Contador para IDs únicos
globalZIndex        // Z-index global (se incrementa en cada focus)
activeWindow        // Referencia a la ventana activa
minimizeOrderCounter // Contador para orden de minimizadas
```

## 3. Métodos de la Clase Window

### 3.1 Creación y posicionamiento

- **`_createDOM()`**: Crea la estructura HTML completa (ventana, header, title, botones, main, handles de resize)
- **`_initPosition()`**: Calcula la posición inicial según opciones o centra en el padre
- **`_applyPosition()`**: Aplica los valores de `_x`, `_y`, `_width`, `_height` al estilo del elemento

### 3.2 Gestión de estado

- **`minimize()`**: Cambia a estado 'minimizado', guarda el orden, reposiciona las miniaturas
- **`maximize()`**: Cambia a estado 'maximizado', aplica estilos de pantalla completa
- **`restore()`**: Vuelve al estado 'normal', restaura posición y tamaño originales

### 3.3 Interacción

- **`_onHeaderMouseDown()`**: Inicia el arrastre (drag)
- **`_onResizeMouseDown()`**: Inicia el redimensionado, detecta la dirección (top, bottom, left, right, nw, ne, sw, se)
- **`_onMouseMove()`**: Maneja drag y resize calculando nuevas coordenadas/dimensiones
- **`_onMouseUp()`**: Finaliza drag/resize
- **`focus()`**: Trae la ventana al frente actualizando z-index

### 3.4 Eventos

- **`_emitEvent(type, detail)`**: Emite un CustomEvent en el document

Eventos emitidos:
- `window-created`: `{ id, state }`
- `window-closed`: `{ id }`
- `window-minimized`: `{ id }`
- `window-maximized`: `{ id }`
- `window-restored`: `{ id, prevState }`

## 4. Lógica de Redimensionado (Resize)

### 4.1 Detección de dirección

Las esquinas necesitan una lógica especial porque "se" no contiene "right" ni "bottom" como substrings:

```javascript
const isRight = dir === 'right' || dir === 'ne' || dir === 'se';
const isLeft = dir === 'left' || dir === 'sw' || dir === 'nw';
const isBottom = dir === 'bottom' || dir === 'sw' || dir === 'se';
const isTop = dir === 'top' || dir === 'nw' || dir === 'ne';
```

### 4.2 Cálculo de nuevas dimensiones

Para cada dirección:
- **right**: `newW = startW + dx`
- **left**: recalcula posición izquierda y ancho
- **bottom**: `newH = startH + dy`
- **top**: recalcula posición superior y alto

### 4.3 Handles de redimensionado

El CSS crea 8 handles (top, bottom, left, right, nw, ne, sw, se) con diferentes posiciones y cursores.

## 5. Gestión de Z-Index

```javascript
_updateZIndex(toFront = true) {
  if (this._state === 'minimized') {
    this.element.style.zIndex = BASE_Z_INDEX - 10; // Siempre atrás
  } else if (toFront) {
    globalZIndex++;  // Se incrementa solo al activar
    this.element.style.zIndex = globalZIndex;
  }
}
```

Las ventanas minimizadas siempre tienen z-index bajo (BASE_Z_INDEX - 10).

## 6. Sistema de Botones

### 6.1 Botones creados

1. **btnMin** (🠋): Minimizar
2. **btnMax** (🠉): Maximizar
3. **btnRes** (🗗): Restaurar
4. **btnClose** (✕): Cerrar

### 6.2 Lógica de visibilidad

```javascript
if (this._state === 'maximized') {
  btnMin.visible, btnRes.visible, btnMax.hidden
} else if (this._state === 'minimized') {
  btnMax.visible, btnRes.visible, btnMin.hidden
} else { // normal
  btnMin.visible, btnMax.visible, btnRes.hidden
}
```

Cada botón ejecuta su acción directamente (sin lógica if):
- btnMin → `minimize()`
- btnMax → `maximize()`
- btnRes → `restore()`

## 7. Estructura HTML Generada

```html
<div class="wt-window" id="wt-1">
  <div class="wt-resize wt-resize-top"></div>
  <div class="wt-resize wt-resize-bottom"></div>
  <div class="wt-resize wt-resize-left"></div>
  <div class="wt-resize wt-resize-right"></div>
  <div class="wt-resize wt-resize-nw"></div>
  <div class="wt-resize wt-resize-ne"></div>
  <div class="wt-resize wt-resize-sw"></div>
  <div class="wt-resize wt-resize-se"></div>

  <div class="wt-header draggable">
    <div class="wt-title-container">
      <span class="wt-title">Título</span>
      <input class="wt-title-input" style="display:none">
    </div>
    <div class="wt-controls">
      <button class="wt-btn">🠋</button>
      <button class="wt-btn">🠉</button>
      <button class="wt-btn close">✕</button>
    </div>
  </div>

  <div class="wt-main">
    <!-- Contenido del usuario -->
  </div>
</div>
```

## 8. API Pública (WindowManager)

El objeto retornado por `WindowManager.create()` expone:

```javascript
{
  // Identificación
  id,           // string único
  main,         // Elemento main para contenido
  window,       // Elemento raíz de la ventana

  // Estado
  close(), destroy(), minimize(), maximize(), restore(), toggleMaximize(),
  isMinimized(), isMaximized(), isVisible(),

  // Setters
  setTitle(str), setSize(w, h), setPosition(x, y),
  setTitleColor(c), setTitleBg(c), setBg(c),

  // Setter múltiple
  update(opts),

  // Getters
  getState(), getId(), getMain(), focus()
}
```

### 8.1 Método getState()

El método `getState()` devuelve un objeto completo con todas las propiedades necesarias para persistencia:

```javascript
{
  x, y, width, height,           // Posición y dimensiones
  state,                          // 'normal' | 'minimized' | 'maximized'
  isMinimized, isMaximized, isVisible,  // Estados booleanos
  title,                          // Título de la ventana
  titleBg, titleColor,            // Colores del header
  bg                              // Color de fondo del área de contenido
}
```

La inclusión de titleBg, titleColor y bg permite reconstruir la ventana exactamente como era.

### 8.2 Método createFromState

Método estático para recrear una ventana desde un estado guardado:

```javascript
WindowManager.createFromState(parent, state, content)
```

- **parent**: HTMLElement contenedor donde se creará la ventana
- **state**: Objeto devuelto por getState()
- **content**: Contenido a insertar en el main (string o HTMLElement, opcional)

El flujo interno:
1. Extrae las propiedades válidas del estado (title, titleBg, titleColor, bg, width, height, x, y)
2. Llama a `create()` con esas opciones
3. Inserta el contenido en main si se proporciona
4. Aplica el estado guardado (maximize/minimize si corresponde)

## 9. Notas de Implementación

### 9.1 Diseño de estado

Se usa un solo `_state` (en lugar de `_isMinimized` y `_isMaximized`) para mayor claridad:
- `'normal'` - Estado estándar
- `'minimized'` - Ventana como miniatura
- `'maximized'` - Ventana ocupa todo el padre

### 9.2 Preservación de estado "normal"

Los valores de `_x`, `_y`, `_width`, `_height` siempre representan el estado "normal". Los cambios de maximize/minimize solo modifican los estilos temporalmente, no estas propiedades.

### 9.3 Estilos vs propiedades

- **Maximizar**: Solo cambia `style.left/top/width/height` a valores temporales
- **Minimizar**: Solo cambia `style.width/height` y añade clase `.minimized`
- **Restaurar**: Elimina estilos temporales y restaura valores de propiedades

## 10. Extensiones Futuras

El código está preparado para añadir:
- Temas/configuración global
- Animaciones
- Persistencia de estado
- Más opciones de personalización
- Eventos adicionales
- Accesibilidad (ARIA)
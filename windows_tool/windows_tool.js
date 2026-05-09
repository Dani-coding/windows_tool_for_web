(function() {
  'use strict';

  const MIN_WIDTH = 200;
  const MIN_HEIGHT = 150;
  const MINIMIZED_WIDTH = 100;
  const MINIMIZED_HEIGHT_ICON = 60;
  const MINIMIZED_HEIGHT_TOTAL = 84;
  const BASE_Z_INDEX = 100;

  let windowIdCounter = 0;
  let globalZIndex = BASE_Z_INDEX;
  let activeWindow = null;
  let minimizeOrderCounter = 0;

  class Window {
    constructor(options) {
      this.id = 'wt-' + (++windowIdCounter);
      this.parent = options.parent;
      this._title = options.title || '';
      this._titleBg = options.titleBg || '#333';
      this._titleColor = options.titleColor || '#fff';
      this._bg = options.bg || '#1a1a1a';
      this._width = options.width || null;
      this._height = options.height || null;
      this._x = options.x || null;
      this._y = options.y || null;

      this._state = 'normal';
      this._isVisible = true;
      this._prevPos = { x: 0, y: 0, w: 0, h: 0 };

      this.element = null;
      this.header = null;
      this.titleEl = null;
      this.main = null;

      this._isDragging = false;
      this._dragOffset = { x: 0, y: 0 };
      this._isResizing = false;
      this._resizeDir = null;
      this._resizeStart = { x: 0, y: 0, w: 0, h: 0 };

      this._isEditingTitle = false;

      this._createDOM();
      this._initPosition();
      this._bindEvents();
      this._updateZIndex();

      this._emitEvent('window-created', { id: this.id, state: this.getState() });
    }

    _createDOM() {
      this.element = document.createElement('div');
      this.element.className = 'wt-window';
      this.element.id = this.id;
      this.element.style.backgroundColor = this._bg;

      this.header = document.createElement('div');
      this.header.className = 'wt-header draggable';
      this.header.style.backgroundColor = this._titleBg;
      this.header.style.color = this._titleColor;

      const titleContainer = document.createElement('div');
      titleContainer.className = 'wt-title-container';

      this.titleEl = document.createElement('span');
      this.titleEl.className = 'wt-title';
      this.titleEl.textContent = this._title;
      this.titleEl.style.color = this._titleColor;
      titleContainer.appendChild(this.titleEl);

      this.titleInput = document.createElement('input');
      this.titleInput.className = 'wt-title-input';
      this.titleInput.type = 'text';
      this.titleInput.style.display = 'none';
      this.titleInput.style.color = this._titleColor;
      titleContainer.appendChild(this.titleInput);

      this.header.appendChild(titleContainer);

      const controls = document.createElement('div');
      controls.className = 'wt-controls';

      this.btnMin = document.createElement('button');
      this.btnMin.className = 'wt-btn';
      this.btnMin.textContent = '🠋';
      this.btnMin.title = 'Minimizar';
      controls.appendChild(this.btnMin);

      this.btnRes = document.createElement('button');
      this.btnRes.className = 'wt-btn';
      this.btnRes.textContent = '🗗';
      this.btnRes.title = 'Restaurar';
      this.btnRes.style.display = 'none';
      controls.appendChild(this.btnRes);

      this.btnMax = document.createElement('button');
      this.btnMax.className = 'wt-btn';
      this.btnMax.textContent = '🠉';
      this.btnMax.title = 'Maximizar';
      controls.appendChild(this.btnMax);

      this.btnClose = document.createElement('button');
      this.btnClose.className = 'wt-btn close';
      this.btnClose.textContent = '✕';
      this.btnClose.title = 'Cerrar';
      controls.appendChild(this.btnClose);

      this.header.appendChild(controls);
      this.element.appendChild(this.header);

      this.main = document.createElement('div');
      this.main.className = 'wt-main';
      this.main.style.backgroundColor = this._bg;
      this.element.appendChild(this.main);

      this._createResizeHandles();

      this.parent.appendChild(this.element);
    }

    _createResizeHandles() {
      const handles = ['top', 'bottom', 'left', 'right', 'nw', 'ne', 'sw', 'se'];
      handles.forEach(dir => {
        const handle = document.createElement('div');
        handle.className = `wt-resize wt-resize-${dir}`;
        this.element.appendChild(handle);
      });
    }

    _initPosition() {
      const parentRect = this.parent.getBoundingClientRect();
      const defaultW = this._width || parentRect.width * 0.5;
      const defaultH = this._height || parentRect.height * 0.5;

      let x = this._x;
      let y = this._y;
      if (x === null || y === null) {
        x = (parentRect.width - defaultW) / 2;
        y = (parentRect.height - defaultH) / 2;
      }

      this._width = defaultW;
      this._height = defaultH;
      this._x = x;
      this._y = y;

      this._applyPosition();
    }

    _applyPosition() {
      
      this.element.style.left = this._x + 'px';
      this.element.style.top = this._y + 'px';
      this.element.style.width = this._width + 'px';
      this.element.style.height = this._height + 'px';
    }

    _bindEvents() {
      this.header.addEventListener('mousedown', this._onHeaderMouseDown.bind(this));
      this.header.addEventListener('dblclick', this._onTitleDblClick.bind(this));

      this.btnMin.addEventListener('click', () => this.minimize());
      this.btnMax.addEventListener('click', () => this.maximize());
      this.btnRes.addEventListener('click', () => this.restore());
      this.btnClose.addEventListener('click', () => this.close());

      this.titleInput.addEventListener('keydown', this._onTitleInputKeydown.bind(this));
      this.titleInput.addEventListener('blur', this._onTitleInputBlur.bind(this));

      const resizeHandles = this.element.querySelectorAll('.wt-resize');
      resizeHandles.forEach(handle => {
        handle.addEventListener('mousedown', this._onResizeMouseDown.bind(this));
      });

      this.element.addEventListener('mousedown', () => {
        this.focus();
      });

      document.addEventListener('mousemove', this._onMouseMove.bind(this));
      document.addEventListener('mouseup', this._onMouseUp.bind(this));
    }

    _onHeaderMouseDown(e) {
      if (this._isEditingTitle) return;
      if (e.target.closest('.wt-controls')) return;

      this._isDragging = true;
      const rect = this.element.getBoundingClientRect();
      this._dragOffset.x = e.clientX - rect.left;
      this._dragOffset.y = e.clientY - rect.top;
      e.preventDefault();
    }

    _onTitleDblClick(e) {
      if (e.target.closest('.wt-controls')) return;
      this._startTitleEdit();
    }

    _startTitleEdit() {
      this._isEditingTitle = true;
      this.titleEl.style.display = 'none';
      this.titleInput.style.display = 'block';
      this.titleInput.value = this._title;
      this.titleInput.select();
      this.titleInput.focus();
    }

    _finishTitleEdit(save) {
      if (!this._isEditingTitle) return;

      if (save) {
        this._title = this.titleInput.value.trim();
        this.titleEl.textContent = this._title;
      }

      this.titleInput.style.display = 'none';
      this.titleEl.style.display = 'block';
      this._isEditingTitle = false;
    }

    _onTitleInputKeydown(e) {
      if (e.key === 'Enter') {
        this._finishTitleEdit(true);
      } else if (e.key === 'Escape') {
        this._finishTitleEdit(false);
      }
    }

    _onTitleInputBlur() {
      this._finishTitleEdit(true);
    }

    _onResizeMouseDown(e) {
      const classes = e.target.className.split(' ');
      const dirClass = classes.find(c => c.startsWith('wt-resize-'));
      const dir = dirClass ? dirClass.replace('wt-resize-', '') : null;
      if (!dir) return;

      this._isResizing = true;
      this._resizeDir = dir;
      const rect = this.element.getBoundingClientRect();
      this._resizeStart = {
        x: e.clientX,
        y: e.clientY,
        w: rect.width,
        h: rect.height,
        left: rect.left,
        top: rect.top
      };
      
      e.preventDefault();
      e.stopPropagation();
    }

    _onMouseMove(e) {
      if (this._isDragging) {
        const parentRect = this.parent.getBoundingClientRect();
        let newX = e.clientX - parentRect.left - this._dragOffset.x;
        let newY = e.clientY - parentRect.top - this._dragOffset.y;

        newX = Math.max(0, Math.min(newX, parentRect.width - 50));
        newY = Math.max(0, Math.min(newY, parentRect.height - 50));

        this._x = newX;
        this._y = newY;
        this._applyPosition();
      }

      if (this._isResizing) {
        
        const dx = e.clientX - this._resizeStart.x;
        const dy = e.clientY - this._resizeStart.y;
        const dir = this._resizeDir;

        let newW = this._resizeStart.w;
        let newH = this._resizeStart.h;
        let newX = this._resizeStart.left;
        let newY = this._resizeStart.top;

        const isRight = dir === 'right' || dir === 'ne' || dir === 'se';
        const isLeft = dir === 'left' || dir === 'sw' || dir === 'nw';
        const isBottom = dir === 'bottom' || dir === 'sw' || dir === 'se';
        const isTop = dir === 'top' || dir === 'nw' || dir === 'ne';

        if (isRight) {
          newW = Math.max(MIN_WIDTH, this._resizeStart.w + dx);
        }
        if (isLeft) {
          const potentialW = Math.max(MIN_WIDTH, this._resizeStart.w - dx);
          newX = this._resizeStart.left + (this._resizeStart.w - potentialW);
          newW = potentialW;
        }
        if (isBottom) {
          newH = Math.max(MIN_HEIGHT, this._resizeStart.h + dy);
        }
        if (isTop) {
          const potentialH = Math.max(MIN_HEIGHT, this._resizeStart.h - dy);
          newY = this._resizeStart.top + (this._resizeStart.h - potentialH);
          newH = potentialH;
        }

        const parentRect = this.parent.getBoundingClientRect();
        newX = Math.max(0, Math.min(newX, parentRect.width - MIN_WIDTH));
        newY = Math.max(0, Math.min(newY, parentRect.height - MIN_HEIGHT));

        this._x = newX - parentRect.left;
        this._y = newY - parentRect.top;
        this._width = newW;
        this._height = newH;
        this._applyPosition();
      }
    }

    _onMouseUp() {
      this._isDragging = false;
      this._isResizing = false;
      this._resizeDir = null;
    }

    focus() {
      if (activeWindow && activeWindow !== this) {
        activeWindow._updateZIndex(false);
      }
      activeWindow = this;
      this._updateZIndex(true);
    }

    _updateZIndex(toFront = true) {
      if (this._state === 'minimized') {
        this.element.style.zIndex = BASE_Z_INDEX - 10;
      } else if (toFront) {
        globalZIndex++;
        this.element.style.zIndex = globalZIndex;
      } else {
        this.element.style.zIndex = BASE_Z_INDEX;
      }
    }

    close() {
      this._isVisible = false;
      this.element.style.display = 'none';
      this._emitEvent('window-closed', { id: this.id });
    }

    destroy() {
      this.element.remove();
    }

    minimize() {
      if (this._state === 'minimized') return;

      this._state = 'minimized';
      this._minimizeOrder = ++minimizeOrderCounter;
      this.element.setAttribute('data-minimize-order', this._minimizeOrder);
      this.element.classList.add('minimized');
      this.element.style.width = MINIMIZED_WIDTH + 'px';
      this.element.style.height = MINIMIZED_HEIGHT_TOTAL + 'px';
      this.element.style.zIndex = BASE_Z_INDEX - 10;

      this._repositionMinimized();
      this._updateControls();
      this._emitEvent('window-minimized', { id: this.id });
    }

    maximize() {
      if (this._state === 'maximized') return;

      this._state = 'maximized';
      this.element.classList.remove('minimized');
      this.element.style.left = '0px';
      this.element.style.top = '0px';
      this.element.style.width = '100%';
      this.element.style.height = '100%';

      this._updateControls();
      this.focus();
      this._emitEvent('window-maximized', { id: this.id });
    }

    restore() {
      if (this._state === 'normal') return;

      this._state = 'normal';

      this.element.classList.remove('minimized');
      this.element.style.left = this._x + 'px';
      this.element.style.top = this._y + 'px';
      this.element.style.width = this._width + 'px';
      this.element.style.height = this._height + 'px';

      this._updateControls();
      this._repositionMinimized();

      this._emitEvent('window-restored', { id: this.id, prevState: { x: this._x, y: this._y, w: this._width, h: this._height } });
    }

    toggleMaximize() {
      if (this._state === 'maximized') {
        this.restore();
      } else {
        this.maximize();
      }
    }

    _updateControls() {
      if (this._state === 'maximized') {
        this.btnMin.style.display = 'flex';
        this.btnMax.style.display = 'none';
        this.btnRes.style.display = 'flex';
      } else if (this._state === 'minimized') {
        this.btnMin.style.display = 'none';
        this.btnMax.style.display = 'flex';
        this.btnRes.style.display = 'flex';
      } else {
        this.btnMin.style.display = 'flex';
        this.btnMax.style.display = 'flex';
        this.btnRes.style.display = 'none';
      }
    }

    _repositionMinimized() {
      let windows = Array.from(this.parent.querySelectorAll('.wt-window.minimized'));
      windows.sort((a, b) => {
        const orderA = parseInt(a.getAttribute('data-minimize-order') || '0', 10);
        const orderB = parseInt(b.getAttribute('data-minimize-order') || '0', 10);
        return orderA - orderB;
      });

      const iconWidth = MINIMIZED_WIDTH + 4;
      const rowHeight = MINIMIZED_HEIGHT_TOTAL + 4;
      const maxPerRow = Math.floor(this.parent.clientWidth / iconWidth) || 1;

      const parentHeight = this.parent.clientHeight;

      windows.forEach((win, index) => {
        const row = Math.floor(index / maxPerRow);
        const col = index % maxPerRow;

        const y = parentHeight - (row + 1) * rowHeight;
        const x = col * iconWidth;

        win.style.left = x + 'px';
        win.style.top = y + 'px';
      });
    }

    isMinimized() {
      return this._state === 'minimized';
    }

    isMaximized() {
      return this._state === 'maximized';
    }

    isVisible() {
      return this._isVisible;
    }

    getState() {
      return {
        x: this._x,
        y: this._y,
        width: this._width,
        height: this._height,
        state: this._state,
        isMinimized: this._state === 'minimized',
        isMaximized: this._state === 'maximized',
        isVisible: this._isVisible,
        title: this._title,
        titleBg: this._titleBg,
        titleColor: this._titleColor,
        bg: this._bg
      };
    }

    getId() {
      return this.id;
    }

    getMain() {
      return this.main;
    }

    setTitle(str) {
      this._title = str;
      this.titleEl.textContent = str;
    }

    setSize(w, h) {
      this._width = Math.max(MIN_WIDTH, w);
      this._height = Math.max(MIN_HEIGHT, h);
      this._applyPosition();
    }

    setPosition(x, y) {
      this._x = x;
      this._y = y;
      this._applyPosition();
    }

    setTitleColor(c) {
      this._titleColor = c;
      this.header.style.color = c;
      this.titleEl.style.color = c;
      this.titleInput.style.color = c;
    }

    setTitleBg(c) {
      this._titleBg = c;
      this.header.style.backgroundColor = c;
    }

    setBg(c) {
      this._bg = c;
      this.element.style.backgroundColor = c;
      this.main.style.backgroundColor = c;
    }

    update(opts) {
      if (opts.title !== undefined) this.setTitle(opts.title);
      if (opts.width !== undefined || opts.height !== undefined) {
        this.setSize(opts.width || this._width, opts.height || this._height);
      }
      if (opts.x !== undefined || opts.y !== undefined) {
        this.setPosition(opts.x || this._x, opts.y || this._y);
      }
      if (opts.titleBg !== undefined) this.setTitleBg(opts.titleBg);
      if (opts.titleColor !== undefined) this.setTitleColor(opts.titleColor);
      if (opts.bg !== undefined) this.setBg(opts.bg);
    }

    _emitEvent(type, detail) {
      const event = new CustomEvent(type, { detail });
      document.dispatchEvent(event);
    }
  }

  window.WindowManager = {
    create: function(options) {
      if (!options.parent || !(options.parent instanceof HTMLElement)) {
        throw new Error('WindowManager.create: parent es requerido y debe ser un HTMLElement');
      }

      const win = new Window(options);
      return {
        id: win.id,
        main: win.main,
        window: win.element,
        close: () => win.close(),
        destroy: () => win.destroy(),
        minimize: () => win.minimize(),
        maximize: () => win.maximize(),
        restore: () => win.restore(),
        toggleMaximize: () => win.toggleMaximize(),
        isMinimized: () => win.isMinimized(),
        isMaximized: () => win.isMaximized(),
        isVisible: () => win.isVisible(),
        focus: () => win.focus(),
        getState: () => win.getState(),
        getId: () => win.getId(),
        getMain: () => win.getMain(),
        setTitle: (str) => win.setTitle(str),
        setSize: (w, h) => win.setSize(w, h),
        setPosition: (x, y) => win.setPosition(x, y),
        setTitleColor: (c) => win.setTitleColor(c),
        setTitleBg: (c) => win.setTitleBg(c),
        setBg: (c) => win.setBg(c),
        update: (opts) => win.update(opts)
      };
    },

    createFromState: function(parent, state, content) {
      if (!parent || !(parent instanceof HTMLElement)) {
        throw new Error('WindowManager.createFromState: parent es requerido y debe ser un HTMLElement');
      }

      const options = {
        parent: parent,
        title: state.title,
        titleBg: state.titleBg,
        titleColor: state.titleColor,
        bg: state.bg,
        width: state.width,
        height: state.height,
        x: state.x,
        y: state.y
      };

      const win = WindowManager.create(options);

      if (content !== undefined) {
        if (typeof content === 'string') {
          win.main.innerHTML = content;
        } else if (content instanceof HTMLElement) {
          win.main.appendChild(content);
        }
      }

      if (state.state === 'maximized') {
        win.maximize();
      } else if (state.state === 'minimized') {
        win.minimize();
      }

      return win;
    }
  };

})();
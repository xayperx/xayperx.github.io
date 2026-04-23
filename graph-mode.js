/**
 * graph-mode.js — Reckoner
 * ──────────────────────────────────────────────────────────────────────────
 * Интерактивный режим графиков: квадратная сетка, несколько функций,
 * автодоводка к пересечениям, выбор цвета, зум/пан.
 * ──────────────────────────────────────────────────────────────────────────
 */

class GraphMode {

  constructor(containerId) {
    this.containerId = containerId;
    this.container   = document.getElementById(containerId);
    this.functions   = [];   // { id, fn, color, compiled, error }
    this._nextId     = 0;

    // Вид (единственный ppu — одинаковый для X и Y → квадратные ячейки)
    this.originX = 0;   // мат. координаты центра холста
    this.originY = 0;
    this.ppu     = 45;  // пикселей на единицу

    // Взаимодействие
    this._isPanning  = false;
    this._panStart   = null;
    this._mousePos   = null;   // { x, y } в пикселях
    this._snapPoint  = null;   // { x, y } в мат. координатах
    this._snapEntry  = null;   // ссылка на entry функции (null = пересечение)
    this._snapLabel  = '';

    this._W = 0;
    this._H = 0;
    this._dpr = window.devicePixelRatio || 1;

    this._built = false;
  }

  // ── Инициализация DOM ───────────────────────────────────────────────────

  build() {
    if (this._built) { this._syncSize(); this._render(); return; }
    this._built = true;

    this.container.innerHTML = `
      <div class="gm-layout">

        <div class="gm-sidebar">
          <div class="gm-sidebar-hdr">
            <span class="gm-sidebar-title" id="gm-sidebar-title">Funktionen</span>
            <button class="gm-add-btn" id="gm-add-btn" title="">＋ <span id="gm-add-label">Add</span></button>
          </div>
          <div class="gm-fn-list" id="gm-fn-list"></div>
          <div class="gm-sidebar-hint">
            <span id="gm-hint-text"></span>
          </div>
        </div>

        <div class="gm-canvas-wrap" id="gm-canvas-wrap">
          <canvas id="gm-canvas" style="cursor:crosshair"></canvas>
          <div class="gm-zoom-btns">
            <button class="gm-zoom-btn" id="gm-zoom-in"  title="" id="gm-zoom-in-btn">＋</button>
            <button class="gm-zoom-btn" id="gm-zoom-rst" title="" id="gm-zoom-rst-btn">↺</button>
            <button class="gm-zoom-btn" id="gm-zoom-out" title="" id="gm-zoom-out-btn">－</button>
          </div>
        </div>

      </div>`;

    this.canvas = document.getElementById('gm-canvas');
    this.ctx    = this.canvas.getContext('2d');

    this._syncSize();
    this._bindEvents();

    // Первая пустая строка
    this._addEntry('');

    document.getElementById('gm-add-btn').addEventListener('click', () => {
      this._addEntry('');
      this._focusLastInput();
    });
    document.getElementById('gm-zoom-in' ).addEventListener('click', () => this._zoom(1.45));
    document.getElementById('gm-zoom-out').addEventListener('click', () => this._zoom(1 / 1.45));
    document.getElementById('gm-zoom-rst').addEventListener('click', () => {
      this.ppu = 45; this.originX = 0; this.originY = 0; this._render();
    });

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => { this._syncSize(); this._render(); });
      this._ro.observe(document.getElementById('gm-canvas-wrap'));
    }

    this._render();
  }

  // ── Публичное API ───────────────────────────────────────────────────────

  /** Нарисовать функцию (вызывается из примеров или window.solve). */
  plot(fnStr) {
    const empty = this.functions.find(e => !e.fn);
    if (empty) {
      this._updateEntry(empty, fnStr);
      this._refreshSidebar();
    } else {
      this._addEntry(fnStr);
    }
    this._render();
  }

  /** Очистить все функции. */
  clearAll() {
    this.functions = [];
    this._addEntry('');
    this._render();
  }

  // ── Управление записями ─────────────────────────────────────────────────

  _palette() {
    return ['#2563eb','#dc2626','#16a34a','#d97706','#7c3aed','#db2777','#0891b2','#ea580c'];
  }

  _addEntry(fnStr) {
    const color = this._palette()[this.functions.length % this._palette().length];
    const entry = { id: this._nextId++, fn: fnStr, color, compiled: null, error: false };
    this._compile(entry);
    this.functions.push(entry);
    this._refreshSidebar();
    return entry;
  }

  _updateEntry(entry, fnStr) {
    entry.fn = fnStr;
    this._compile(entry);
  }

  _compile(entry) {
    entry.error = false;
    if (!entry.fn.trim()) { entry.compiled = null; return; }
    try { entry.compiled = math.compile(entry.fn); }
    catch { entry.compiled = null; entry.error = true; }
  }

  _refreshSidebar() {
    const list = document.getElementById('gm-fn-list');
    if (!list) return;
    list.innerHTML = '';

    this.functions.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'gm-fn-row' + (entry.error ? ' gm-fn-error' : '');
      row.innerHTML = `
        <div class="gm-fn-num" style="background:${entry.color}20;color:${entry.color}">${idx + 1}</div>
        <label class="gm-color-wrap" title="Цвет">
          <span class="gm-color-swatch" style="background:${entry.color}"></span>
          <input type="color" class="gm-color-inp" value="${entry.color}" data-id="${entry.id}">
        </label>
        <input type="text" class="gm-fn-inp" placeholder="f(x) = …" value="${entry.fn}"
               data-id="${entry.id}" autocomplete="off" spellcheck="false">
        <button class="gm-fn-del" data-id="${entry.id}" title="Удалить">×</button>`;
      list.appendChild(row);

      // Обработчики
      const textInput = row.querySelector('.gm-fn-inp');
      const colorInput = row.querySelector('.gm-color-inp');
      const swatch     = row.querySelector('.gm-color-swatch');
      const numBadge   = row.querySelector('.gm-fn-num');

      textInput.addEventListener('input', e => {
        this._updateEntry(entry, e.target.value.trim());
        row.classList.toggle('gm-fn-error', entry.error);
        this._render();
      });

      colorInput.addEventListener('input', e => {
        entry.color = e.target.value;
        swatch.style.background = entry.color;
        numBadge.style.background = entry.color + '20';
        numBadge.style.color = entry.color;
        this._render();
      });

      row.querySelector('.gm-fn-del').addEventListener('click', () => {
        this.functions = this.functions.filter(f => f.id !== entry.id);
        if (!this.functions.length) this._addEntry('');
        else { this._refreshSidebar(); this._render(); }
      });
    });
  }

  _focusLastInput() {
    const inputs = document.querySelectorAll('.gm-fn-inp');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }

  // ── Размер холста ────────────────────────────────────────────────────────

  _syncSize() {
    const wrap = document.getElementById('gm-canvas-wrap');
    if (!wrap || !this.canvas) return;
    const dpr = this._dpr;
    const w   = wrap.clientWidth  || 600;
    const h   = wrap.clientHeight || 480;
    this.canvas.width  = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width  = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._W = w;
    this._H = h;
  }

  // ── Координатные преобразования ──────────────────────────────────────────

  _mx(x) { return (x - this.originX) * this.ppu + this._W / 2; }
  _my(y) { return -(y - this.originY) * this.ppu + this._H / 2; }
  _px(px){ return (px - this._W / 2) / this.ppu + this.originX; }
  _py(py){ return -((py - this._H / 2) / this.ppu) + this.originY; }

  // ── Зум ─────────────────────────────────────────────────────────────────

  _zoom(factor, cx, cy) {
    const anchorX = (cx !== undefined) ? this._px(cx) : this.originX;
    const anchorY = (cy !== undefined) ? this._py(cy) : this.originY;
    this.ppu = Math.max(4, Math.min(800, this.ppu * factor));
    if (cx !== undefined) {
      this.originX = anchorX - (cx - this._W / 2) / this.ppu;
      this.originY = anchorY + (cy - this._H / 2) / this.ppu;
    }
    this._render();
  }

  // ── События ──────────────────────────────────────────────────────────────

  _bindEvents() {
    const c = this.canvas;

    // Панорамирование мышью
    c.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      this._isPanning = true;
      this._panStart  = { x: e.offsetX, y: e.offsetY, ox: this.originX, oy: this.originY };
      c.style.cursor  = 'grabbing';
    });
    window.addEventListener('mouseup', () => {
      this._isPanning = false;
      if (this.canvas) this.canvas.style.cursor = 'crosshair';
    });

    c.addEventListener('mousemove', e => {
      this._mousePos = { x: e.offsetX, y: e.offsetY };
      if (this._isPanning) {
        const dx = (e.offsetX - this._panStart.x) / this.ppu;
        const dy = (e.offsetY - this._panStart.y) / this.ppu;
        this.originX = this._panStart.ox - dx;
        this.originY = this._panStart.oy + dy;
      }
      this._computeSnap();
      this._render();
    });

    c.addEventListener('mouseleave', () => {
      this._mousePos  = null;
      this._snapPoint = null;
      this._render();
    });

    // Зум колесом (zoom to cursor)
    c.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 0.85;
      this._zoom(factor, e.offsetX, e.offsetY);
    }, { passive: false });

    // Touch
    let lastTouchDist = null;
    let lastTouchMid  = null;
    c.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        const r  = c.getBoundingClientRect();
        const t  = e.touches[0];
        this._isPanning = true;
        this._panStart  = { x: t.clientX - r.left, y: t.clientY - r.top, ox: this.originX, oy: this.originY };
      }
      lastTouchDist = null;
    }, { passive: true });

    c.addEventListener('touchmove', e => {
      e.preventDefault();
      const r = c.getBoundingClientRect();
      if (e.touches.length === 1 && this._isPanning) {
        const t  = e.touches[0];
        const dx = (t.clientX - r.left - this._panStart.x) / this.ppu;
        const dy = (t.clientY - r.top  - this._panStart.y) / this.ppu;
        this.originX = this._panStart.ox - dx;
        this.originY = this._panStart.oy + dy;
        this._render();
      } else if (e.touches.length === 2) {
        const t0 = e.touches[0], t1 = e.touches[1];
        const d  = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
        const mx = ((t0.clientX + t1.clientX) / 2 - r.left);
        const my = ((t0.clientY + t1.clientY) / 2 - r.top);
        if (lastTouchDist) this._zoom(d / lastTouchDist, mx, my);
        lastTouchDist = d;
      }
    }, { passive: false });

    c.addEventListener('touchend', () => { this._isPanning = false; lastTouchDist = null; });
  }

  // ── Автодоводка ──────────────────────────────────────────────────────────

  _computeSnap() {
    this._snapPoint = null;
    this._snapEntry = null;
    this._snapLabel = '';
    if (!this._mousePos) return;

    const mx      = this._px(this._mousePos.x);
    const my      = this._py(this._mousePos.y);
    const thresh  = 22 / this.ppu;   // 22px в мат. единицах
    const active  = this.functions.filter(f => f.compiled);

    // 1. Ближайшая точка на каждой кривой
    let bestPx = Infinity;
    for (const entry of active) {
      try {
        const fy = entry.compiled.evaluate({ x: mx });
        if (typeof fy === 'number' && isFinite(fy)) {
          const distPx = Math.abs((fy - my) * this.ppu);
          if (distPx < bestPx && distPx < 22) {
            bestPx = distPx;
            this._snapPoint = { x: mx, y: fy };
            this._snapEntry = entry;
            this._snapLabel = '';
          }
        }
      } catch {}
    }

    // 2. Пересечения в видимой зоне (приоритет если <= 20px)
    if (active.length >= 2) {
      const xMin = this._px(0);
      const xMax = this._px(this._W);
      const ints = this._findIntersections(active, xMin, xMax);
      for (const pt of ints) {
        const distPx = Math.hypot((pt.x - mx) * this.ppu, (pt.y - my) * this.ppu);
        if (distPx < 20) {
          this._snapPoint = pt;
          this._snapEntry = null;
          this._snapLabel = '∩';
          break;
        }
      }
    }
  }

  /** Находит пересечения всех пар функций методом бисекции. */
  _findIntersections(fns, xMin, xMax) {
    const results = [];
    const N  = 400;
    const dx = (xMax - xMin) / N;

    for (let i = 0; i < fns.length; i++) {
      for (let j = i + 1; j < fns.length; j++) {
        const fi = fns[i].compiled;
        const fj = fns[j].compiled;
        let prevDiff = null;
        let prevX    = xMin;

        for (let k = 0; k <= N; k++) {
          const x = xMin + k * dx;
          try {
            const yi = fi.evaluate({ x });
            const yj = fj.evaluate({ x });
            if (typeof yi !== 'number' || typeof yj !== 'number' ||
                !isFinite(yi) || !isFinite(yj)) { prevDiff = null; continue; }

            const diff = yi - yj;
            if (prevDiff !== null && prevDiff * diff < 0) {
              // Бисекция
              let lo = prevX, hi = x, pd = prevDiff;
              for (let iter = 0; iter < 42; iter++) {
                const mid = (lo + hi) / 2;
                const ymi = fi.evaluate({ x: mid });
                const ymj = fj.evaluate({ x: mid });
                const dm  = ymi - ymj;
                if (Math.abs(dm) < 1e-12) { lo = hi = mid; break; }
                if (pd * dm < 0) { hi = mid; } else { lo = mid; pd = dm; }
              }
              const xInt = (lo + hi) / 2;
              try {
                const yInt = fi.evaluate({ x: xInt });
                if (isFinite(yInt)) results.push({ x: xInt, y: yInt });
              } catch {}
            }
            prevDiff = diff;
            prevX    = x;
          } catch { prevDiff = null; }
        }
      }
    }
    return results;
  }

  // ── Рендеринг ────────────────────────────────────────────────────────────

  _render() {
    if (!this.ctx || !this._W) return;
    const { ctx, _W: W, _H: H } = this;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    this._drawGrid(ctx, W, H);
    this._drawAxes(ctx, W, H);
    this._drawCurves(ctx, W, H);
    this._drawCrosshair(ctx, W, H);
  }

  // ── Сетка ────────────────────────────────────────────────────────────────

  _drawGrid(ctx, W, H) {
    // Шаг сетки — подбираем так, чтобы между линиями было ~60–80px
    const step = this._niceStep(70 / this.ppu);

    const xStart = Math.floor(this._px(0)  / step) * step - step;
    const xEnd   = Math.ceil (this._px(W)  / step) * step + step;
    const yStart = Math.floor(this._py(H)  / step) * step - step;
    const yEnd   = Math.ceil (this._py(0)  / step) * step + step;

    // Мелкая сетка (в 5 раз мельче)
    const smallStep = step / 5;
    ctx.save();
    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth   = 0.5;
    for (let x = Math.floor(this._px(0) / smallStep) * smallStep; x <= xEnd; x += smallStep) {
      const px = Math.round(this._mx(x)) + 0.5;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    for (let y = Math.floor(this._py(H) / smallStep) * smallStep; y <= yEnd; y += smallStep) {
      const py = Math.round(this._my(y)) + 0.5;
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }
    ctx.restore();

    // Основная сетка
    ctx.save();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth   = 1;
    for (let x = xStart; x <= xEnd; x += step) {
      const px = Math.round(this._mx(x)) + 0.5;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    for (let y = yStart; y <= yEnd; y += step) {
      const py = Math.round(this._my(y)) + 0.5;
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }
    ctx.restore();

    // Подписи осей
    const ox = this._mx(0);
    const oy = this._my(0);
    ctx.save();
    ctx.font      = '11px system-ui, sans-serif';
    ctx.fillStyle = '#9ca3af';

    // X-подписи
    ctx.textAlign   = 'center';
    ctx.textBaseline = 'top';
    for (let x = xStart; x <= xEnd; x += step) {
      if (Math.abs(x) < step * 0.01) continue;
      const px = this._mx(x);
      const ty = Math.min(Math.max(oy + 5, 2), H - 16);
      ctx.fillText(this._fmt(x), px, ty);
    }

    // Y-подписи
    ctx.textAlign    = 'right';
    ctx.textBaseline = 'middle';
    for (let y = yStart; y <= yEnd; y += step) {
      if (Math.abs(y) < step * 0.01) continue;
      const py = this._my(y);
      const tx = Math.min(Math.max(ox - 6, 4), W - 4);
      ctx.fillText(this._fmt(y), tx, py);
    }

    // «0» в центре
    if (ox > 4 && ox < W - 4 && oy > 4 && oy < H - 4) {
      ctx.textAlign    = 'right';
      ctx.textBaseline = 'top';
      ctx.fillStyle    = '#6b7280';
      ctx.fillText('0', ox - 5, oy + 5);
    }
    ctx.restore();
  }

  // ── Оси ─────────────────────────────────────────────────────────────────

  _drawAxes(ctx, W, H) {
    const ox = Math.round(this._mx(0)) + 0.5;
    const oy = Math.round(this._my(0)) + 0.5;

    ctx.save();
    ctx.strokeStyle = '#374151';
    ctx.lineWidth   = 1.5;

    if (ox >= 0 && ox <= W) {
      ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke();
    }
    if (oy >= 0 && oy <= H) {
      ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke();
    }

    // Стрелки осей
    if (ox >= 0 && ox <= W) this._arrowHead(ctx, ox, 8, 'up');
    if (oy >= 0 && oy <= H) this._arrowHead(ctx, W - 8, oy, 'right');

    ctx.restore();
  }

  _arrowHead(ctx, x, y, dir) {
    const s = 5;
    ctx.save();
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    if (dir === 'up') {
      ctx.moveTo(x, y); ctx.lineTo(x - s, y + s * 2); ctx.lineTo(x + s, y + s * 2);
    } else {
      ctx.moveTo(x, y); ctx.lineTo(x - s * 2, y - s); ctx.lineTo(x - s * 2, y + s);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ── Кривые ──────────────────────────────────────────────────────────────

  _drawCurves(ctx, W, H) {
    const xMin      = this._px(-10);   // немного шире экрана
    const xMax      = this._px(W + 10);
    const samples   = W * 2;
    const dx        = (xMax - xMin) / samples;
    const jumpLimit = H * 0.5;

    for (const entry of this.functions) {
      if (!entry.compiled) continue;

      ctx.save();
      ctx.strokeStyle = entry.color;
      ctx.lineWidth   = 2.5;
      ctx.lineJoin    = 'round';
      ctx.lineCap     = 'round';
      ctx.setLineDash([]);

      let penDown = false;
      let prevPy  = null;
      ctx.beginPath();

      for (let i = 0; i <= samples; i++) {
        const xm = xMin + i * dx;
        let ym;
        try {
          ym = entry.compiled.evaluate({ x: xm });
          if (typeof ym !== 'number') ym = NaN;
        } catch { ym = NaN; }

        const cpx = this._mx(xm);
        const cpy = this._my(ym);
        const valid = isFinite(ym) && !isNaN(ym) && cpy > -H * 0.5 && cpy < H * 1.5;

        if (!valid) { penDown = false; prevPy = null; continue; }
        if (penDown && prevPy !== null && Math.abs(cpy - prevPy) > jumpLimit) {
          penDown = false;
        }
        if (!penDown) { ctx.moveTo(cpx, cpy); penDown = true; }
        else            ctx.lineTo(cpx, cpy);
        prevPy = cpy;
      }

      ctx.stroke();

      // Подпись кривой у правого края
      if (entry.fn) {
        try {
          const xLabel  = this._px(W - 50);
          const yLabel  = entry.compiled.evaluate({ x: xLabel });
          if (isFinite(yLabel)) {
            const pyLabel = this._my(yLabel);
            if (pyLabel > 12 && pyLabel < H - 12) {
              ctx.save();
              ctx.font         = 'bold 12px monospace';
              ctx.fillStyle    = entry.color;
              ctx.textBaseline = 'bottom';
              ctx.fillText('f' + (this.functions.indexOf(entry) + 1) + '(x)', W - 48, pyLabel - 3);
              ctx.restore();
            }
          }
        } catch {}
      }

      ctx.restore();
    }
  }

  // ── Перекрестие и снэп ───────────────────────────────────────────────────

  _drawCrosshair(ctx, W, H) {
    if (!this._mousePos) return;

    const snap = !!this._snapPoint;
    const cpx  = snap ? this._mx(this._snapPoint.x) : this._mousePos.x;
    const cpy  = snap ? this._my(this._snapPoint.y) : this._mousePos.y;
    const mathX = snap ? this._snapPoint.x : this._px(this._mousePos.x);
    const mathY = snap ? this._snapPoint.y : this._py(this._mousePos.y);

    // Перекрестные линии
    ctx.save();
    ctx.strokeStyle = 'rgba(107,114,128,0.45)';
    ctx.lineWidth   = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(cpx, 0); ctx.lineTo(cpx, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, cpy); ctx.lineTo(W, cpy); ctx.stroke();
    ctx.restore();

    // Точка
    const dotColor = snap
      ? (this._snapEntry ? this._snapEntry.color : '#dc2626')
      : '#374151';
    const dotR = snap ? 6 : 4;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cpx, cpy, dotR, 0, Math.PI * 2);
    ctx.fillStyle   = dotColor;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.restore();

    // Метка-пересечение
    if (snap && !this._snapEntry) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cpx, cpy, 10, 0, Math.PI * 2);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth   = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Тултип с координатами
    const xStr    = this._fmt(mathX);
    const yStr    = this._fmt(mathY);
    const label   = snap && !this._snapEntry
      ? `∩ (${xStr}, ${yStr})`
      : `(${xStr}, ${yStr})`;

    ctx.save();
    ctx.font = 'bold 11px monospace';
    const tw  = ctx.measureText(label).width + 18;
    const th  = 24;
    let tx = cpx + 14;
    let ty = cpy - 32;
    if (tx + tw > W - 4) tx = cpx - tw - 14;
    if (ty < 4)          ty = cpy + 10;
    if (ty + th > H - 4) ty = cpy - th - 10;

    const bgColor = snap
      ? (this._snapEntry ? this._snapEntry.color : '#dc2626')
      : '#1f2937';

    ctx.beginPath();
    // Используем roundRect если поддерживается, иначе fallback
    if (ctx.roundRect) {
      ctx.roundRect(tx, ty, tw, th, 5);
    } else {
      ctx.rect(tx, ty, tw, th);
    }
    ctx.fillStyle = bgColor;
    ctx.fill();

    ctx.fillStyle    = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tx + 9, ty + th / 2);
    ctx.restore();

    // Проекции на оси (засечки)
    const ox = this._mx(0);
    const oy = this._my(0);
    ctx.save();
    ctx.strokeStyle = dotColor;
    ctx.lineWidth   = 1;
    ctx.setLineDash([]);

    if (oy >= 0 && oy <= H) {
      ctx.beginPath(); ctx.moveTo(cpx, oy - 4); ctx.lineTo(cpx, oy + 4); ctx.stroke();
    }
    if (ox >= 0 && ox <= W) {
      ctx.beginPath(); ctx.moveTo(ox - 4, cpy); ctx.lineTo(ox + 4, cpy); ctx.stroke();
    }
    ctx.restore();
  }

  // ── Утилиты ──────────────────────────────────────────────────────────────

  _niceStep(t) {
    if (!t || t <= 0) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(t)));
    const f   = t / mag;
    const n   = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
    return n * mag;
  }

  _fmt(n) {
    if (!isFinite(n)) return '?';
    if (n === 0) return '0';
    if (Math.abs(n) >= 1e5 || (Math.abs(n) < 0.001 && n !== 0))
      return n.toExponential(2);
    // Убираем лишние нули
    const s = +n.toPrecision(5);
    return String(s);
  }
  /** Update UI text when language changes */
  updateLabels() {
    const el = (id) => document.getElementById(id);
    if (el('gm-sidebar-title')) el('gm-sidebar-title').textContent = T('Функции','Functions','Funktionen');
    if (el('gm-add-label'))     el('gm-add-label').textContent     = T('Добавить','Add','Hinzufügen');
    if (el('gm-hint-text'))     el('gm-hint-text').textContent     = T('Зум: колесо мыши · Панорама: перетащите','Zoom: mouse wheel · Pan: drag','Zoom: Mausrad · Verschieben: ziehen');
    if (el('gm-zoom-in-btn'))   el('gm-zoom-in-btn').title         = T('Приблизить','Zoom in','Vergrößern');
    if (el('gm-zoom-rst-btn'))  el('gm-zoom-rst-btn').title        = T('Сбросить','Reset','Zurücksetzen');
    if (el('gm-zoom-out-btn'))  el('gm-zoom-out-btn').title        = T('Отдалить','Zoom out','Verkleinern');
    // Update all function inputs placeholder
    document.querySelectorAll('.gm-fn-input').forEach(inp => {
      inp.placeholder = T('f(x) = …','f(x) = …','f(x) = …');
    });
    // Update error labels
    document.querySelectorAll('.gm-fn-err').forEach(err => {
      if (err.dataset.rawErr) {
        err.textContent = T('Ошибка: ','Error: ','Fehler: ') + err.dataset.rawErr;
      }
    });
  }


}

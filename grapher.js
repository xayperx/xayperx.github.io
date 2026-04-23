/**
 * grapher.js — Reckoner
 * ──────────────────────────────────────────────────────────────────────────
 * Класс Grapher: декартова сетка + построение графиков f(x) на <canvas>.
 *
 * Публичный API
 *   new Grapher(canvasId)    — конструктор
 *   grapher.plot(exprStr)    — нарисовать график f(x)
 *   grapher.clear()          — очистить холст
 * ──────────────────────────────────────────────────────────────────────────
 */

class Grapher {

  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) {
      console.warn('[Grapher] canvas #' + canvasId + ' не найден');
      return;
    }
    this.ctx = this.canvas.getContext('2d');

    // Математическая область обзора по умолчанию
    this.xMin = -8;
    this.xMax =  8;
    this.yMin = -6;
    this.yMax =  6;

    // Последнее выражение — для перерисовки при ресайзе
    this._lastExpr = null;

    // HiDPI
    this._dpr = window.devicePixelRatio || 1;
    this._syncCanvasSize();

    // Перерисовка при изменении размера панели
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => {
        this._syncCanvasSize();
        if (this._lastExpr) this.plot(this._lastExpr, false);
        else                this._drawGrid();
      });
      this._ro.observe(this.canvas.parentElement || this.canvas);
    }
  }

  // ── Публичные ─────────────────────────────────────────────────────────

  /** Строит график f(x) = exprStr. */
  plot(exprStr, autoScale = true) {
    if (!this.canvas) return;
    this._lastExpr = exprStr;

    let compiled;
    try {
      compiled = math.compile(exprStr);
    } catch (e) {
      console.warn('[Grapher] compile error:', e.message);
      return;
    }

    if (autoScale) this._autoScaleY(compiled);

    this._drawGrid();
    this._drawCurve(compiled);

    // Обновляем подпись
    const titleEl = document.getElementById('graph-title');
    if (titleEl) titleEl.textContent = 'f(x) = ' + exprStr;
  }

  /** Очищает холст и рисует только сетку. */
  clear() {
    this._lastExpr = null;
    this._drawGrid();
    const titleEl = document.getElementById('graph-title');
    if (titleEl) titleEl.textContent = 'График';
  }

  // ── Размер холста ─────────────────────────────────────────────────────

  _syncCanvasSize() {
    const el   = this.canvas;
    const dpr  = this._dpr;
    // Логический размер берём из CSS или атрибута
    const logW = el.clientWidth  || parseInt(el.getAttribute('width'))  || 600;
    const logH = el.clientHeight || parseInt(el.getAttribute('height')) || 380;
    el.width  = Math.round(logW * dpr);
    el.height = Math.round(logH * dpr);
    this._W = el.width;
    this._H = el.height;
  }

  // ── Автомасштаб Y ─────────────────────────────────────────────────────

  _autoScaleY(compiled) {
    const N  = 500;
    const dx = (this.xMax - this.xMin) / N;
    let lo =  Infinity, hi = -Infinity;

    for (let i = 0; i <= N; i++) {
      const x = this.xMin + i * dx;
      try {
        const y = compiled.evaluate({ x });
        if (typeof y === 'number' && isFinite(y)) {
          if (y < lo) lo = y;
          if (y > hi) hi = y;
        }
      } catch {}
    }

    if (!isFinite(lo) || !isFinite(hi)) return; // нет валидных точек

    if (hi === lo) { lo -= 1; hi += 1; }
    const pad  = (hi - lo) * 0.18;
    this.yMin  = lo - pad;
    this.yMax  = hi + pad;
  }

  // ── Координатные преобразования ───────────────────────────────────────

  _toPixX(x) { return (x - this.xMin) / (this.xMax - this.xMin) * this._W; }
  _toPixY(y) { return (1 - (y - this.yMin) / (this.yMax - this.yMin)) * this._H; }

  // ── Рисование сетки ───────────────────────────────────────────────────

  _drawGrid() {
    const { ctx, _W: W, _H: H } = this;
    ctx.clearRect(0, 0, W, H);

    // Фон
    ctx.fillStyle = this._css('--color-background-secondary', '#111827');
    ctx.fillRect(0, 0, W, H);

    const xStep = this._niceStep((this.xMax - this.xMin) / 10);
    const yStep = this._niceStep((this.yMax - this.yMin) / 8);

    // Линии сетки
    ctx.save();
    ctx.strokeStyle = this._css('--color-border-tertiary', '#1f2937');
    ctx.lineWidth   = this._dpr;
    ctx.setLineDash([3 * this._dpr, 5 * this._dpr]);

    for (let x = Math.ceil(this.xMin / xStep) * xStep; x <= this.xMax + xStep * 0.01; x += xStep) {
      const px = this._toPixX(x);
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    for (let y = Math.ceil(this.yMin / yStep) * yStep; y <= this.yMax + yStep * 0.01; y += yStep) {
      const py = this._toPixY(y);
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }
    ctx.restore();

    // Оси
    const ox = this._toPixX(0);
    const oy = this._toPixY(0);
    const axColor = this._css('--color-border-primary', '#374151');

    ctx.save();
    ctx.strokeStyle = axColor;
    ctx.lineWidth   = 1.5 * this._dpr;
    ctx.setLineDash([]);

    if (ox >= 0 && ox <= W) { ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke(); this._arrow(ox, 4 * this._dpr, 'up'); }
    if (oy >= 0 && oy <= H) { ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke(); this._arrow(W - 4 * this._dpr, oy, 'right'); }

    // Засечки
    ctx.lineWidth = this._dpr;
    const tick = 5 * this._dpr;

    for (let x = Math.ceil(this.xMin / xStep) * xStep; x <= this.xMax; x += xStep) {
      if (Math.abs(x) < xStep * 0.01) continue;
      const px = this._toPixX(x);
      const py = Math.min(Math.max(oy, 0), H);
      ctx.beginPath(); ctx.moveTo(px, py - tick); ctx.lineTo(px, py + tick); ctx.stroke();
    }
    for (let y = Math.ceil(this.yMin / yStep) * yStep; y <= this.yMax; y += yStep) {
      if (Math.abs(y) < yStep * 0.01) continue;
      const py = this._toPixY(y);
      const px = Math.min(Math.max(ox, 0), W);
      ctx.beginPath(); ctx.moveTo(px - tick, py); ctx.lineTo(px + tick, py); ctx.stroke();
    }
    ctx.restore();

    // Подписи
    const fs = Math.round(10 * this._dpr);
    ctx.save();
    ctx.font      = fs + 'px monospace';
    ctx.fillStyle = this._css('--color-text-tertiary', '#6b7280');
    ctx.textAlign = 'center';

    for (let x = Math.ceil(this.xMin / xStep) * xStep; x <= this.xMax; x += xStep) {
      if (Math.abs(x) < xStep * 0.01) continue;
      const px = this._toPixX(x);
      const py = Math.min(Math.max(oy + 14 * this._dpr, 14 * this._dpr), H - 4);
      ctx.fillText(this._fmt(x), px, py);
    }
    ctx.textAlign = 'right';
    for (let y = Math.ceil(this.yMin / yStep) * yStep; y <= this.yMax; y += yStep) {
      if (Math.abs(y) < yStep * 0.01) continue;
      const py = this._toPixY(y);
      const px = Math.min(Math.max(ox - 7 * this._dpr, 30 * this._dpr), W - 4);
      ctx.fillText(this._fmt(y), px, py + fs * 0.35);
    }

    // «0» в пересечении осей
    if (ox > 8 && ox < W - 8 && oy > 8 && oy < H - 8) {
      ctx.textAlign = 'right';
      ctx.fillText('0', ox - 6 * this._dpr, oy + 12 * this._dpr);
    }

    // Метки осей x / y
    const accent = this._css('--color-text-info', '#3b82f6');
    ctx.fillStyle = accent;
    ctx.font = 'italic ' + Math.round(11 * this._dpr) + 'px sans-serif';
    if (ox >= 0 && ox <= W) { ctx.textAlign = 'center'; ctx.fillText('y', ox + 12 * this._dpr, 14 * this._dpr); }
    if (oy >= 0 && oy <= H) { ctx.textAlign = 'left';   ctx.fillText('x', W - 8 * this._dpr, oy - 6 * this._dpr); }

    ctx.restore();
  }

  // ── Рисование кривой ──────────────────────────────────────────────────

  _drawCurve(compiled) {
    const { ctx, _W: W, _H: H } = this;

    ctx.save();
    ctx.strokeStyle = this._css('--color-text-info', '#3b82f6');
    ctx.lineWidth   = 2.5 * this._dpr;
    ctx.lineJoin    = 'round';
    ctx.lineCap     = 'round';
    ctx.setLineDash([]);

    const samples  = W * 2;                          // суперсэмплинг
    const dxMath   = (this.xMax - this.xMin) / samples;
    const jumpLimit = H * 0.75;                      // порог обнаружения разрыва

    let penDown = false;
    let prevYpx = null;

    ctx.beginPath();

    for (let i = 0; i <= samples; i++) {
      const xm = this.xMin + i * dxMath;
      let ym;
      try {
        ym = compiled.evaluate({ x: xm });
        if (typeof ym !== 'number') ym = NaN;
      } catch { ym = NaN; }

      const xpx = this._toPixX(xm);
      const ypx = this._toPixY(ym);

      const valid = isFinite(ym) && !isNaN(ym) && ypx > -H * 0.5 && ypx < H * 1.5;

      if (!valid) { penDown = false; prevYpx = null; continue; }

      // Обнаружение вертикального скачка (асимптота)
      if (penDown && prevYpx !== null && Math.abs(ypx - prevYpx) > jumpLimit) {
        penDown = false;
      }

      if (!penDown) { ctx.moveTo(xpx, ypx); penDown = true; }
      else            ctx.lineTo(xpx, ypx);

      prevYpx = ypx;
    }

    ctx.stroke();
    ctx.restore();
  }

  // ── Утилиты ───────────────────────────────────────────────────────────

  _arrow(px, py, dir) {
    const ctx = this.ctx;
    const s   = 5 * this._dpr;
    ctx.save();
    ctx.fillStyle = this._css('--color-border-primary', '#374151');
    ctx.setLineDash([]);
    ctx.beginPath();
    if (dir === 'up') {
      ctx.moveTo(px, py); ctx.lineTo(px - s, py + s * 2); ctx.lineTo(px + s, py + s * 2);
    } else {
      ctx.moveTo(px, py); ctx.lineTo(px - s * 2, py - s); ctx.lineTo(px - s * 2, py + s);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  _niceStep(t) {
    if (!t || t <= 0) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(t)));
    const f   = t / mag;
    const n   = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
    return n * mag;
  }

  _fmt(n) {
    if (Math.abs(n) >= 10000 || (Math.abs(n) < 0.001 && n !== 0))
      return n.toExponential(1);
    return String(+n.toPrecision(4));
  }

  _css(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
}

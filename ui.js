/**
 * ui.js — Reckoner Elite
 * ──────────────────────────────────────────────────────────────────────────
 * UI-модуль: клавиатура, шаги, KaTeX, матричный конструктор, i18n.
 *
 * API:
 *   initUI(onSolve)           — монтирует обработчики
 *   renderSteps(steps)        — рисует карточки шагов
 *   showError(msg)            — выводит ошибку
 *   renderLatex(tex)          — безопасно рендерит LaTeX
 *   showMatrixConstructor()   — открывает конструктор матриц
 *   setLanguage(lang)         — переключает язык интерфейса
 * ──────────────────────────────────────────────────────────────────────────
 */

// ═══════════════════════════════════════════════════════════════════════════
// Локализация (i18n)
// ═══════════════════════════════════════════════════════════════════════════

const LANGUAGES = {
  ru: {
    placeholder: {
      solve:    '2x - 3 > 5  или  x² - 5x + 6 = 0  или  x + y = 5 ; x - y = 1',
      simplify: '(2 + 3) × 4 − √16',
      analyze:  'x² − 5x + 6  или  sin(x) + x²',
      graph:    'sin(x)  или  x² − 3  или  1/x',
      matrix:   '[[1,2],[3,4]]  или  det([[a,b],[c,d]])  или  inv(...)',
      calculus: 'derivative(x²,x)  или  integrate(x²,x,0,1)  или  log(100,10)',
    },
    solveBtn:      'Вычислить',
    solveBtnSolve: 'Решить',
    solveBtnSimp:  'Упростить',
    solveBtnGraph: 'Построить',

    tabSolve:    'Решение',
    tabSimplify: 'Упрощение',
    tabAnalyze:  'Анализ',
    tabGraph:    'График',
    tabMatrix:   'Матрицы',
    tabCalculus: 'Вычисления',

    modeFactorize:  'Разложить',
    modeSimplify:   'Упростить',
    modeDerivative: 'Производная',

    kbDigits:  'Цифры',
    kbOps:     'Операторы',
    kbIneq:    'Неравенства',
    kbVars:    'Переменные и функции',
    kbCalc:    'Вычисления',
    kbMatrix:  'Матрицы',
    kbActions: 'Действия',

    examplesLabel: 'Примеры',
    emptyState:    'Введите выражение и нажмите «Вычислить»',
    errorPrefix:   'Ошибка',

    matrixTitle:  'Конструктор матрицы',
    matrixSize:   'Размер:',
    matrixCancel: 'Отмена',
    matrixInsert: 'Вставить →',
    matrixWarn:   '⚠ Пустые ячейки заменены нулями',

    kbToggleShow: '⌨ Клавиатура',
    kbToggleHide: '⌨ Скрыть',
    symMatrixLabel: 'Матрица',
    noResult: 'Нет результата',
  },

  en: {
    placeholder: {
      solve:    '2x - 3 > 5  or  x² - 5x + 6 = 0  or  x + y = 5 ; x - y = 1',
      simplify: '(2 + 3) * 4 - sqrt(16)',
      analyze:  'x^2 - 5x + 6  or  sin(x) + x^2',
      graph:    'sin(x)  or  x^2 - 3  or  1/x',
      matrix:   '[[1,2],[3,4]]  or  det([[a,b],[c,d]])  or  inv(...)',
      calculus: 'derivative(x^2,x)  or  integrate(x^2,x,0,1)  or  log(100,10)',
    },
    solveBtn:      'Calculate',
    solveBtnSolve: 'Solve',
    solveBtnSimp:  'Simplify',
    solveBtnGraph: 'Plot',

    tabSolve:    'Solve',
    tabSimplify: 'Simplify',
    tabAnalyze:  'Analyze',
    tabGraph:    'Graph',
    tabMatrix:   'Matrices',
    tabCalculus: 'Calculus',

    modeFactorize:  'Factorize',
    modeSimplify:   'Simplify',
    modeDerivative: 'Derivative',

    kbDigits:  'Digits',
    kbOps:     'Operators',
    kbIneq:    'Inequalities',
    kbVars:    'Variables & Functions',
    kbCalc:    'Calculus',
    kbMatrix:  'Matrices',
    kbActions: 'Actions',

    examplesLabel: 'Examples',
    emptyState:    'Enter an expression and press "Calculate"',
    errorPrefix:   'Error',

    matrixTitle:  'Matrix Constructor',
    matrixSize:   'Size:',
    matrixCancel: 'Cancel',
    matrixInsert: 'Insert →',
    matrixWarn:   '⚠ Empty cells replaced with zeros',

    kbToggleShow: '⌨ Keyboard',
    kbToggleHide: '⌨ Hide',
    symMatrixLabel: 'Matrix',
    noResult: 'No result',
  },

  de: {
    placeholder: {
      solve:    '2x - 3 > 5  oder  x² - 5x + 6 = 0  oder  x + y = 5 ; x - y = 1',
      simplify: '(2 + 3) * 4 - sqrt(16)',
      analyze:  'x^2 - 5x + 6  oder  sin(x) + x^2',
      graph:    'sin(x)  oder  x^2 - 3  oder  1/x',
      matrix:   '[[1,2],[3,4]]  oder  det([[a,b],[c,d]])  oder  inv(...)',
      calculus: 'derivative(x^2,x)  oder  integrate(x^2,x,0,1)  oder  log(100,10)',
    },
    solveBtn:      'Berechnen',
    solveBtnSolve: 'Lösen',
    solveBtnSimp:  'Vereinfachen',
    solveBtnGraph: 'Zeichnen',

    tabSolve:    'Lösen',
    tabSimplify: 'Vereinfachen',
    tabAnalyze:  'Analysieren',
    tabGraph:    'Graph',
    tabMatrix:   'Matrizen',
    tabCalculus: 'Analysis',

    modeFactorize:  'Faktorisieren',
    modeSimplify:   'Vereinfachen',
    modeDerivative: 'Ableitung',

    kbDigits:  'Ziffern',
    kbOps:     'Operatoren',
    kbIneq:    'Ungleichungen',
    kbVars:    'Variablen & Funktionen',
    kbCalc:    'Infinitesimalrechnung',
    kbMatrix:  'Matrizen',
    kbActions: 'Aktionen',

    examplesLabel: 'Beispiele',
    emptyState:    'Ausdruck eingeben und auf „Berechnen" drücken',
    errorPrefix:   'Fehler',

    matrixTitle:  'Matrixkonstruktor',
    matrixSize:   'Größe:',
    matrixCancel: 'Abbrechen',
    matrixInsert: 'Einfügen →',
    matrixWarn:   '⚠ Leere Zellen durch Nullen ersetzt',

    kbToggleShow: '⌨ Tastatur',
    kbToggleHide: '⌨ Ausblenden',
    symMatrixLabel: 'Matrix',
    noResult: 'Kein Ergebnis',
  },
};

// ─── Language state ────────────────────────────────────────────────────────

let _currentLang = 'ru';
let _currentSection = 'solve';

/** Возвращает строку перевода. */
function t(key, lang) {
  lang = lang || _currentLang;
  return LANGUAGES[lang]?.[key] ?? LANGUAGES.ru[key] ?? key;
}

/** Применяет язык ко всему интерфейсу. */
function setLanguage(lang, section) {
  if (!LANGUAGES[lang]) return;
  _currentLang = lang;
  // Синхронизируем с T() в solver/analyzer (читают window._currentLang)
  window._currentLang = lang;
  if (section) _currentSection = section;

  const L = LANGUAGES[lang];

  // Кнопки языка
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === lang);
  });

  // Вкладки разделов
  const tabKeys = {
    solve: 'tabSolve', simplify: 'tabSimplify',
    analyze: 'tabAnalyze', graph: 'tabGraph',
    matrix: 'tabMatrix', calculus: 'tabCalculus',
  };
  document.querySelectorAll('.section-tab').forEach(tab => {
    const k = tabKeys[tab.dataset.section];
    if (k && L[k]) tab.textContent = L[k];
  });

  // Подтабы анализа
  const modeKeys = { factorize: 'modeFactorize', simplify: 'modeSimplify', derivative: 'modeDerivative' };
  document.querySelectorAll('.analyze-mode-tab').forEach(tab => {
    const k = modeKeys[tab.dataset.mode];
    if (k && L[k]) tab.textContent = L[k];
  });

  // Placeholder инпута
  const input = document.getElementById('expr-input');
  const sec = _currentSection;
  if (input && L.placeholder?.[sec]) input.placeholder = L.placeholder[sec];

  // Кнопка «Вычислить» + Enter-кнопка клавиатуры
  const btnKeys = {
    solve: 'solveBtnSolve', simplify: 'solveBtnSimp', graph: 'solveBtnGraph',
  };
  const solveLabel = L[btnKeys[sec]] ?? L.solveBtn;

  const btn = document.getElementById('solve-btn');
  if (btn) btn.textContent = solveLabel;

  const kbEnter = document.getElementById('kb-enter');
  if (kbEnter) kbEnter.textContent = solveLabel;

  // All data-i18n elements (labels, buttons, spans)
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    if (L[k]) el.textContent = L[k];
  });

  // Пустое состояние (если уже отрисовано)
  const emEl = document.querySelector('[data-i18n="emptyState"]');
  if (emEl) emEl.textContent = L.emptyState ?? '';

  // Kb toggle text
  const kbToggle = document.getElementById('kb-toggle');
  if (kbToggle) {
    const open = document.getElementById('math-keyboard')?.classList.contains('kb-open');
    kbToggle.textContent = open ? L.kbToggleHide : L.kbToggleShow;
  }

  // Update graph mode labels if built
  if (window.graphMode && typeof window.graphMode.updateLabels === 'function') {
    window.graphMode.updateLabels();
  }

  // Update html lang attribute
  document.documentElement.lang = lang;

  // ── Мгновенный перерасчёт шагов при смене языка ──────────────────────
  // Если есть текст в поле (или сохранённый последний запрос) — пересчитываем
  const _inp = document.getElementById('expr-input');
  const _raw = _inp?.value.trim() || window._lastSolveInput;
  const _nonGraph = _currentSection !== 'graph';
  if (_raw && _nonGraph && typeof window.solve === 'function') {
    requestAnimationFrame(() => {
      if (_inp && !_inp.value.trim() && window._lastSolveInput) {
        _inp.value = window._lastSolveInput;
      }
      try { window.solve(); } catch {}
    });
  }
}

// ─── KaTeX helper ──────────────────────────────────────────────────────────

function renderLatex(tex) {
  if (typeof window.katex === 'undefined') return `<code>${tex}</code>`;
  try {
    return window.katex.renderToString(String(tex), { displayMode: false, throwOnError: false });
  } catch {
    return `<code>${_esc(tex)}</code>`;
  }
}

// ─── Step rendering ─────────────────────────────────────────────────────────

function renderSteps(steps) {
  const area = document.getElementById('steps-area');
  if (!area) return;
  area.innerHTML = '';

  if (!steps?.length) {
    area.innerHTML = '<div class="empty-state">' + (LANGUAGES[_currentLang]?.noResult ?? 'No result') + '</div>';
    return;
  }

  const container = document.createElement('div');
  container.className = 'steps-container';

  steps.forEach((step, i) => {
    const isFinal = step.isFinal || i === steps.length - 1;
    const card = document.createElement('div');
    card.className = 'step-card';

    // Left: numbered circle
    const numCol = document.createElement('div');
    numCol.className = 'step-num-col';
    const numEl = document.createElement('div');
    numEl.className = 'step-num' + (isFinal ? ' final' : '');
    numEl.textContent = i + 1;
    numCol.appendChild(numEl);

    // Right: body with left border
    const bodyCol = document.createElement('div');
    bodyCol.className = 'step-body-col';

    // Description (with inline KaTeX for any $...$ in text)
    const descEl = document.createElement('div');
    descEl.className = 'step-desc';
    descEl.innerHTML = _renderInlineLatex(_esc(step.description));

    // Formula block
    const formulaEl = document.createElement('div');
    formulaEl.className = 'step-formula';
    formulaEl.innerHTML = renderLatex(step.formula);

    bodyCol.appendChild(descEl);
    bodyCol.appendChild(formulaEl);
    card.appendChild(numCol);
    card.appendChild(bodyCol);
    container.appendChild(card);

    // Staggered fade-in
    requestAnimationFrame(() => {
      setTimeout(() => card.classList.add('visible'), 40 + i * 80);
    });
  });

  area.appendChild(container);
}

function showError(msg) {
  const area = document.getElementById('steps-area');
  const prefix = t('errorPrefix');
  if (area) area.innerHTML = `<div class="error-box">⚠ ${prefix}: ${_esc(msg)}</div>`;
}

// ─── Matrix Constructor ────────────────────────────────────────────────────

function showMatrixConstructor() {
  const existingModal = document.getElementById('matrix-modal');
  if (existingModal) { existingModal.remove(); return; }

  const L = LANGUAGES[_currentLang];

  const overlay = document.createElement('div');
  overlay.id = 'matrix-modal';
  overlay.innerHTML = `
    <div class="mmc-backdrop" id="mmc-backdrop"></div>
    <div class="mmc-dialog" role="dialog" aria-modal="true" aria-label="${L.matrixTitle}">
      <div class="mmc-header">
        <span class="mmc-title">${L.matrixTitle}</span>
        <button class="mmc-close" id="mmc-close" title="${L.matrixCancel}">×</button>
      </div>
      <div class="mmc-size-row">
        <span class="mmc-size-label">${L.matrixSize}</span>
        <button class="mmc-size-btn active" data-r="2" data-c="2">2 × 2</button>
        <button class="mmc-size-btn" data-r="3" data-c="3">3 × 3</button>
        <button class="mmc-size-btn" data-r="2" data-c="3">2 × 3</button>
        <button class="mmc-size-btn" data-r="3" data-c="2">3 × 2</button>
      </div>
      <div class="mmc-grid-wrap" id="mmc-grid"></div>
      <div class="mmc-preview" id="mmc-preview"></div>
      <div class="mmc-footer">
        <button class="mmc-btn-cancel" id="mmc-cancel">${L.matrixCancel}</button>
        <button class="mmc-btn-insert" id="mmc-insert">${L.matrixInsert}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  let currentRows = 2, currentCols = 2;

  function buildGrid(rows, cols) {
    currentRows = rows; currentCols = cols;
    const wrap = document.getElementById('mmc-grid');
    wrap.innerHTML = '';
    wrap.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.inputMode = 'decimal';
        inp.className = 'mmc-cell';
        inp.placeholder = `a${r + 1}${c + 1}`;
        inp.dataset.r = r; inp.dataset.c = c;
        inp.addEventListener('input', updatePreview);
        inp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            const cells = wrap.querySelectorAll('.mmc-cell');
            const idx = Array.from(cells).indexOf(inp);
            const next = cells[idx + 1];
            if (next) next.focus(); else document.getElementById('mmc-insert').focus();
          }
        });
        wrap.appendChild(inp);
      }
    }
    const first = wrap.querySelector('.mmc-cell');
    if (first) setTimeout(() => first.focus(), 50);
    updatePreview();
  }

  function updatePreview() {
    const wrap = document.getElementById('mmc-grid');
    const cells = wrap.querySelectorAll('.mmc-cell');
    const matrix = [];
    for (let r = 0; r < currentRows; r++) {
      const row = [];
      for (let c = 0; c < currentCols; c++) {
        row.push(cells[r * currentCols + c].value.trim() || '0');
      }
      matrix.push(row);
    }
    const str = '[' + matrix.map(r => '[' + r.join(',') + ']').join(',') + ']';
    const prev = document.getElementById('mmc-preview');
    if (prev) prev.textContent = str;
  }

  overlay.querySelectorAll('.mmc-size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      overlay.querySelectorAll('.mmc-size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      buildGrid(+btn.dataset.r, +btn.dataset.c);
    });
  });

  function closeModal() { overlay.remove(); }
  document.getElementById('mmc-close').addEventListener('click', closeModal);
  document.getElementById('mmc-cancel').addEventListener('click', closeModal);
  document.getElementById('mmc-backdrop').addEventListener('click', closeModal);

  document.getElementById('mmc-insert').addEventListener('click', () => {
    const wrap = document.getElementById('mmc-grid');
    const cells = wrap.querySelectorAll('.mmc-cell');
    const matrix = [];
    let hasEmpty = false;
    for (let r = 0; r < currentRows; r++) {
      const row = [];
      for (let c = 0; c < currentCols; c++) {
        const val = cells[r * currentCols + c].value.trim();
        if (val === '') {
          hasEmpty = true;
          cells[r * currentCols + c].classList.add('mmc-cell-error');
          row.push('0');
        } else {
          cells[r * currentCols + c].classList.remove('mmc-cell-error');
          row.push(val);
        }
      }
      matrix.push(row);
    }

    if (hasEmpty) {
      let errEl = document.getElementById('mmc-err');
      if (!errEl) {
        errEl = document.createElement('div');
        errEl.id = 'mmc-err';
        errEl.className = 'mmc-error-msg';
        overlay.querySelector('.mmc-footer').prepend(errEl);
      }
      errEl.textContent = L.matrixWarn;
    }

    const str = '[' + matrix.map(r => '[' + r.join(',') + ']').join(',') + ']';
    const input = document.getElementById('expr-input');
    if (input) {
      const s = input.selectionStart ?? input.value.length;
      const e = input.selectionEnd   ?? input.value.length;
      input.value = input.value.slice(0, s) + str + input.value.slice(e);
      input.focus();
      const pos = s + str.length;
      input.setSelectionRange(pos, pos);
    }
    closeModal();
  });

  overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  buildGrid(2, 2);
}

// ─── UI initialisation ─────────────────────────────────────────────────────

function initUI(onSolve, onLangChange) {
  const input    = document.getElementById('expr-input');
  const kbPanel  = document.getElementById('math-keyboard');
  const kbToggle = document.getElementById('kb-toggle');

  if (!input) { console.warn('[Reckoner] #expr-input не найден'); return; }

  // ── Вставка символа ──────────────────────────────────────────────────
  function insertAtCursor(text) {
    const s  = input.selectionStart ?? input.value.length;
    const e  = input.selectionEnd   ?? input.value.length;
    const ch = text === '−' ? '-' : text;
    input.value = input.value.slice(0, s) + ch + input.value.slice(e);
    const pos = s + ch.length;
    input.focus();
    input.setSelectionRange(pos, pos);
  }

  // ── Публичные хелперы ─────────────────────────────────────────────────
  window.kbInsert  = (text) => insertAtCursor(text);
  window.kbBackspace = () => {
    const s = input.selectionStart ?? input.value.length;
    const e = input.selectionEnd   ?? input.value.length;
    if (s !== e) {
      input.value = input.value.slice(0, s) + input.value.slice(e);
      input.focus(); input.setSelectionRange(s, s);
    } else if (s > 0) {
      input.value = input.value.slice(0, s - 1) + input.value.slice(s);
      input.focus(); input.setSelectionRange(s - 1, s - 1);
    } else { input.focus(); }
  };
  window.kbClear = () => { input.value = ''; input.focus(); };
  window.showMatrixConstructor = showMatrixConstructor;

  // ── Делегирование: клавиатура + тулбар ───────────────────────────────
  function _handleBtnClick(e) {
    const btn = e.target.closest('[data-insert]');
    if (btn) { insertAtCursor(btn.dataset.insert); return; }

    const matBtn = e.target.closest('[data-action="matrix"]');
    if (matBtn) { showMatrixConstructor(); return; }

    const tplBtn = e.target.closest('[data-tpl]');
    if (tplBtn) {
      const tpl    = tplBtn.dataset.tpl;
      const cursor = parseInt(tplBtn.dataset.cursor ?? tpl.length, 10);
      const s  = input.selectionStart ?? input.value.length;
      const e2 = input.selectionEnd   ?? input.value.length;
      input.value = input.value.slice(0, s) + tpl + input.value.slice(e2);
      input.focus();
      input.setSelectionRange(s + cursor, s + cursor);
    }
  }

  if (kbPanel) kbPanel.addEventListener('click', _handleBtnClick);

  // Symbol toolbar
  const symToolbar = document.querySelector('.sym-toolbar');
  if (symToolbar) symToolbar.addEventListener('click', _handleBtnClick);

  // ── AC / ⌫ / Enter ────────────────────────────────────────────────────
  _on('kb-clear', 'click', () => window.kbClear());
  _on('kb-back',  'click', () => window.kbBackspace());
  _on('kb-enter', 'click', () => onSolve?.());

  // ── Toggle keyboard ──────────────────────────────────────────────────
  if (kbToggle && kbPanel) {
    kbToggle.addEventListener('click', () => {
      const open = kbPanel.classList.toggle('kb-open');
      kbToggle.classList.toggle('active', open);
      kbToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      const L = LANGUAGES[_currentLang];
      kbToggle.textContent = open ? L.kbToggleHide : L.kbToggleShow;
      document.body.classList.toggle('kb-visible', open);
      if (open) {
        // Sync keyboard height as CSS var for page bottom padding
        requestAnimationFrame(() => {
          const h = kbPanel.getBoundingClientRect().height;
          document.documentElement.style.setProperty('--kb-height', h + 'px');
        });
        input.focus();
      } else {
        document.documentElement.style.setProperty('--kb-height', '0px');
      }
    });
  }

  // ── Enter in field ────────────────────────────────────────────────────
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') onSolve?.(); });

  // ── Solve button ──────────────────────────────────────────────────────
  _on('solve-btn', 'click', () => onSolve?.());

  // ── Language switcher ─────────────────────────────────────────────────
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setLanguage(btn.dataset.lang, _currentSection);
      if (onLangChange) onLangChange(btn.dataset.lang);
    });
  });

  // Initial language apply
  setLanguage(_currentLang, _currentSection);
}

// ─── Private helpers ───────────────────────────────────────────────────────

function _esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Обрабатывает вхождения $...$ в описании шага, заменяя их inline-KaTeX.
 * Например: «Вычисляем $\\det(A)$ по формуле» → KaTeX для det(A).
 */
function _renderInlineLatex(html) {
  // html уже заэскейплен, нужно вернуть сырые LaTeX-фрагменты
  // Паттерн: &dollar;...&dollar; (после эскейпа $ не меняется)
  return html.replace(/\$([^$]+)\$/g, (_, tex) => {
    if (typeof window.katex === 'undefined') return `<code>${tex}</code>`;
    try {
      return window.katex.renderToString(tex, { displayMode: false, throwOnError: false });
    } catch { return `<code>${tex}</code>`; }
  });
}

function _on(id, event, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, handler);
}

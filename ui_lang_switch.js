/**
 * ui_lang_switch.js — Reckoner Elite
 * ──────────────────────────────────────────────────────────────────────────
 * Три добавления в ui.js:
 *
 *   1. _lastSolveInput  — хранение последнего запроса для перерисовки.
 *   2. Обновлённый setLanguage() — синхронизация window._currentLang
 *      и мгновенный перерасчёт шагов при смене языка.
 *   3. HTML-фрагмент кнопок RU | EN | DE для index.html.
 *
 * Как применять:
 *   • Скопируйте блок «ДОБАВИТЬ В ui.js» прямо в файл.
 *   • Замените существующую функцию setLanguage() на новую версию ниже.
 *   • Вставьте HTML-фрагмент в <header> перед кнопкой «⌨ Клавиатура».
 * ──────────────────────────────────────────────────────────────────────────
 */


// ═══════════════════════════════════════════════════════════════════════════
// ДОБАВИТЬ В ui.js — блок «Language state» (рядом с _currentLang)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Последний успешно вычисленный ввод.
 * Используется для мгновенного перерасчёта шагов при смене языка.
 * @type {string|null}
 */
let _lastSolveInput = null;

/**
 * Запоминаем ввод после каждого успешного вычисления.
 * Вставьте в начало window.solve() (main.js):
 *
 *   window.solve = function solve() {
 *     const raw = document.getElementById('expr-input')?.value.trim();
 *     if (!raw) return;
 *     _lastSolveInput = raw;  // ← добавить эту строку
 *     ...
 *   };
 */


// ═══════════════════════════════════════════════════════════════════════════
// ЗАМЕНИТЬ существующий setLanguage() в ui.js на этот:
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Переключает язык интерфейса и мгновенно перерисовывает шаги решения.
 *
 * @param {string} lang       'ru' | 'en' | 'de'
 * @param {string} [section]  Текущий раздел (из activateSection)
 */
function setLanguage(lang, section) {
  if (!LANGUAGES[lang]) return;

  // ── 1. Обновляем глобальный язык ──────────────────────────────────────
  _currentLang = lang;

  // Синхронизация с i18n.js — T() читает window._currentLang
  window._currentLang = lang;

  if (section) _currentSection = section;

  const L = LANGUAGES[lang];

  // ── 2. Кнопки языка ───────────────────────────────────────────────────
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === lang);
    b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false');
  });

  // ── 3. Вкладки разделов ────────────────────────────────────────────────
  const tabKeys = {
    solve: 'tabSolve', simplify: 'tabSimplify',
    analyze: 'tabAnalyze', graph: 'tabGraph',
    matrix: 'tabMatrix', calculus: 'tabCalculus',
  };
  document.querySelectorAll('.section-tab').forEach(tab => {
    const k = tabKeys[tab.dataset.section];
    if (k && L[k]) tab.textContent = L[k];
  });

  // ── 4. Подтабы анализа ─────────────────────────────────────────────────
  const modeKeys = {
    factorize: 'modeFactorize',
    simplify:  'modeSimplify',
    derivative:'modeDerivative',
  };
  document.querySelectorAll('.analyze-mode-tab').forEach(tab => {
    const k = modeKeys[tab.dataset.mode];
    if (k && L[k]) tab.textContent = L[k];
  });

  // ── 5. Placeholder поля ввода ──────────────────────────────────────────
  const input = document.getElementById('expr-input');
  const sec = _currentSection;
  if (input && L.placeholder?.[sec]) input.placeholder = L.placeholder[sec];

  // ── 6. Кнопка «Вычислить» ─────────────────────────────────────────────
  const btnKeys = {
    solve: 'solveBtnSolve', simplify: 'solveBtnSimp', graph: 'solveBtnGraph',
  };
  const solveLabel = L[btnKeys[sec]] ?? L.solveBtn;

  const btn = document.getElementById('solve-btn');
  if (btn) btn.textContent = solveLabel;

  const kbEnter = document.getElementById('kb-enter');
  if (kbEnter) kbEnter.textContent = solveLabel;

  // ── 7. Элементы с data-i18n ────────────────────────────────────────────
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    if (L[k]) el.textContent = L[k];
  });

  // ── 8. Пустое состояние (если отображается) ───────────────────────────
  const emEl = document.querySelector('[data-i18n="emptyState"]');
  if (emEl) emEl.textContent = L.emptyState ?? '';

  // ── 9. Тогл клавиатуры ────────────────────────────────────────────────
  const kbToggle = document.getElementById('kb-toggle');
  if (kbToggle) {
    const open = document.getElementById('math-keyboard')?.classList.contains('kb-open');
    kbToggle.textContent = open ? L.kbToggleHide : L.kbToggleShow;
  }

  // ── 10. lang-атрибут документа ────────────────────────────────────────
  document.documentElement.lang = lang;

  // ── 11. Graph-режим ───────────────────────────────────────────────────
  if (window.graphMode && typeof window.graphMode.updateLabels === 'function') {
    window.graphMode.updateLabels();
  }

  // ── 12. МГНОВЕННЫЙ ПЕРЕРАСЧЁТ ШАГОВ ──────────────────────────────────
  //
  // Если в поле есть текст (или мы помним последний успешный запрос),
  // перезапускаем solver — шаги строятся заново с новым языком.
  //
  // Используем requestAnimationFrame, чтобы сначала обновился DOM
  // (кнопки, вкладки), и только затем запустился пересчёт.
  //
  const currentInput = input?.value.trim() || _lastSolveInput;
  const isNonGraph   = sec !== 'graph';

  if (currentInput && isNonGraph && typeof window.solve === 'function') {
    requestAnimationFrame(() => {
      // Восстанавливаем текст в поле, если нужно
      if (input && !input.value.trim() && _lastSolveInput) {
        input.value = _lastSolveInput;
      }
      // Тихий запуск — шаги пересчитаются с новым _currentLang
      try { window.solve(); } catch {}
    });
  }
}


// ═══════════════════════════════════════════════════════════════════════════
// ОБНОВЛЁННЫЙ initUI() — вставить в блок «Language switcher»
// ═══════════════════════════════════════════════════════════════════════════

/*
  Внутри initUI(onSolve, onLangChange) замените блок «Language switcher»:

  // ── Language switcher ─────────────────────────────────────────────────
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const newLang = btn.dataset.lang;
      setLanguage(newLang, _currentSection);
      if (onLangChange) onLangChange(newLang);
    });
  });

  Это уже есть в текущем ui.js — ничего менять не нужно,
  поскольку новый setLanguage() сам вызывает window.solve().
*/


// ═══════════════════════════════════════════════════════════════════════════
// HTML-ФРАГМЕНТ — вставить в index.html в <header> / верхнюю панель
// ═══════════════════════════════════════════════════════════════════════════

/*
  Найдите в index.html кнопку kb-toggle (⌨ Клавиатура).
  Вставьте ДО неё следующий блок:

  <!-- ── Переключатель языка ─────────────────────────────────── -->
  <div class="lang-switcher" role="group" aria-label="Language">
    <button class="lang-btn active"
            data-lang="ru"
            aria-pressed="true"
            title="Русский">RU</button>
    <button class="lang-btn"
            data-lang="en"
            aria-pressed="false"
            title="English">EN</button>
    <button class="lang-btn"
            data-lang="de"
            aria-pressed="false"
            title="Deutsch">DE</button>
  </div>

  CSS (добавить в <style> или .css):

  .lang-switcher {
    display: flex;
    gap: 2px;
    align-items: center;
  }

  .lang-btn {
    padding: 5px 10px;
    border-radius: 8px;
    border: 1.5px solid var(--color-border-secondary, #e5e7eb);
    background: transparent;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .04em;
    cursor: pointer;
    color: var(--color-text-secondary, #6b7280);
    font-family: var(--font-mono, monospace);
    transition: background .12s, color .12s, border-color .12s;
    user-select: none;
  }

  .lang-btn:hover {
    border-color: var(--color-text-info, #3b82f6);
    color: var(--color-text-info, #3b82f6);
  }

  .lang-btn.active {
    background: var(--color-text-info, #3b82f6);
    border-color: var(--color-text-info, #3b82f6);
    color: #fff;
  }

  .lang-btn:focus-visible {
    outline: 2px solid var(--color-text-info, #3b82f6);
    outline-offset: 2px;
  }
*/


// ═══════════════════════════════════════════════════════════════════════════
// ПОРЯДОК ПОДКЛЮЧЕНИЯ СКРИПТОВ В index.html
// ═══════════════════════════════════════════════════════════════════════════

/*
  Критичен правильный порядок <script>:

  <script src="translations.js"></script>   ← 1. Словарь (новый файл)
  <script src="i18n.js"></script>           ← 2. Функция T()  (обновлённая)
  <script src="parser.js"></script>
  <script src="simplifier.js"></script>
  <script src="solver.js"></script>
  <script src="analyzer.js"></script>       ← использует T()
  <script src="grapher.js"></script>
  <script src="graph-mode.js"></script>
  <script src="ui.js"></script>             ← содержит setLanguage()
  <script src="main.js"></script>           ← window.solve, _lastSolveInput

  translations.js ОБЯЗАТЕЛЬНО должен быть первым,
  потому что T() обращается к TRANSLATIONS при каждом вызове.
*/


// ═══════════════════════════════════════════════════════════════════════════
// ПОПРАВКА ДЛЯ main.js — запоминать ввод
// ═══════════════════════════════════════════════════════════════════════════

/*
  В main.js в начале window.solve добавьте одну строку:

  window.solve = function solve() {
    const input = document.getElementById('expr-input');
    const raw   = input?.value.trim();
    if (!raw) return;

    _lastSolveInput = raw;   // ← ДОБАВИТЬ: запоминаем для re-render при смене языка

    if (activeSection === 'graph') { ... }
    ...
  };

  Переменная _lastSolveInput объявлена в ui.js и доступна глобально.
*/

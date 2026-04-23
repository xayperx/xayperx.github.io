/**
 * main.js — Reckoner Elite
 * ──────────────────────────────────────────────────────────────────────────
 * Точка входа. Управляет разделами и диспетчеризирует ввод в решатели.
 * ──────────────────────────────────────────────────────────────────────────
 */

// ─── GraphMode singleton ──────────────────────────────────────────────────
let graphMode = null;

// ─── Примеры (i18n-независимые — формулы универсальны) ───────────────────

const EXAMPLES = {
  simplify: [
    { label: '(2+3)*4 - sqrt(16)' },
    { label: '2*(x + 3) - x' },
    { label: 'sqrt(25) + abs(-7)' },
    { label: '(x+1)*(x-1)' },
    { label: '3*(2x - 4) + 5' },
  ],
  solve: [
    { label: '2x + 5 = 13' },
    { label: 'x^2 - 5x + 6 = 0' },
    { label: 'sqrt(25) + x = 10' },
    { label: 'abs(x) = 7' },
    { label: '2x - 3 > 5',        cls: 'ineq-chip' },
    { label: '-3x + 1 <= 10',     cls: 'ineq-chip' },
    { label: 'x/2 - 1 >= 3',      cls: 'ineq-chip' },
    { label: 'x+y=5; x-y=1',      cls: 'sys-chip'  },
    { label: '2x+y=7; x-y=2',     cls: 'sys-chip'  },
    { label: '3x+2y=12; x+y=5',   cls: 'sys-chip'  },
    { label: 'x^2+y^2=25; x-y=1', cls: 'sys-chip nl-chip' },
    { label: 'x^2+y=4; x+y=2',    cls: 'sys-chip nl-chip' },
    { label: 'x*y=6; x+y=5',      cls: 'sys-chip nl-chip' },
  ],
  analyze: [
    { label: 'x^2 - 4' },
    { label: 'x^2 - 5x + 6' },
    { label: 'x^3 - x' },
    { label: 'sin(x) + x^2' },
    { label: '2*x + 3*x - x' },
  ],
  graph: [
    { label: 'x^2' },
    { label: 'sin(x)' },
    { label: 'cos(x)' },
    { label: '1/x' },
    { label: 'sqrt(x)' },
    { label: 'x^3 - x' },
    { label: 'tan(x)' },
    { label: 'exp(x)' },
  ],
  matrix: [
    { label: '[[1,2],[3,4]]',                          cls: 'mat-chip' },
    { label: 'det([[1,2],[3,4]])',                      cls: 'mat-chip' },
    { label: 'inv([[1,2],[3,4]])',                      cls: 'mat-chip' },
    { label: 'det([[2,1,0],[1,3,1],[0,1,2]])',         cls: 'mat-chip' },
    { label: 'inv([[2,1],[5,3]])',                      cls: 'mat-chip' },
    { label: '[[1,0,0],[0,2,0],[0,0,3]]',              cls: 'mat-chip' },
    { label: 'det([[1,2,3],[4,5,6],[7,8,9]])',         cls: 'mat-chip' },
    { label: 'inv([[3,0],[0,2]])',                      cls: 'mat-chip' },
  ],
  calculus: [
    { label: 'derivative(x^2 + log(x), x)',            cls: 'calc-chip' },
    { label: 'derivative(sin(x)*cos(x), x)',           cls: 'calc-chip' },
    { label: 'derivative(exp(x^2), x)',                cls: 'calc-chip' },
    { label: 'integrate(x^2, x, 0, 1)',                cls: 'calc-chip' },
    { label: 'integrate(sin(x), x, 0, 3.14159)',       cls: 'calc-chip' },
    { label: 'integrate(x^2, x)',                      cls: 'calc-chip' },
    { label: 'integrate(cos(x), x)',                   cls: 'calc-chip' },
    { label: 'log(100, 10)',                            cls: 'calc-chip' },
    { label: 'log(2.71828)',                            cls: 'calc-chip' },
  ],
};

// ─── State ────────────────────────────────────────────────────────────────

let activeSection = 'solve';
const simplifier  = new Simplifier();

// ─── Section switcher ─────────────────────────────────────────────────────

function activateSection(section) {
  activeSection = section;

  document.querySelectorAll('.section-tab').forEach(tab => {
    const isActive = tab.dataset.section === section;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  // Sync placeholder + button label + tab names for current section
  setLanguage(_currentLang, section);

  // Analyze sub-tabs
  const modesPanel = document.getElementById('analyze-modes');
  if (modesPanel) modesPanel.classList.toggle('visible', section === 'analyze');

  renderExamples(section);

  const stepsArea = document.getElementById('steps-area');
  const graphArea = document.getElementById('graph-mode-area');

  if (section === 'graph') {
    if (stepsArea) stepsArea.style.display = 'none';
    if (graphArea) {
      graphArea.style.display = 'block';
      if (!graphMode) graphMode = new GraphMode('graph-mode-area');
      graphMode.build();
    }
  } else {
    if (stepsArea) stepsArea.style.display = '';
    if (graphArea) graphArea.style.display = 'none';
    const emptyMsg = LANGUAGES[_currentLang]?.emptyState ?? T('Введите выражение и нажмите «Вычислить»','Enter an expression and press Calculate','Ausdruck eingeben und Berechnen drücken');
    const area = document.getElementById('steps-area');
    if (area) area.innerHTML =
      `<div class="empty-state"><span class="empty-state-icon">∑</span><span>${emptyMsg}</span></div>`;
  }
}

function renderExamples(section) {
  const row = document.getElementById('examples-row');
  if (!row) return;
  row.innerHTML = '';
  (EXAMPLES[section] ?? []).forEach(ex => {
    const chip = document.createElement('button');
    chip.className   = 'ex-chip' + (ex.cls ? ' ' + ex.cls : '');
    chip.textContent = ex.label;
    chip.setAttribute('role', 'listitem');
    chip.addEventListener('click', () => {
      const input = document.getElementById('expr-input');
      if (input) input.value = ex.label;
      window.solve();
    });
    row.appendChild(chip);
  });
}

// ─── Main solver ──────────────────────────────────────────────────────────

window.solve = function solve() {
  const input = document.getElementById('expr-input');
  const raw   = input?.value.trim();
  if (!raw) return;

  // Запоминаем для перерасчёта при смене языка
  window._lastSolveInput = raw;

  if (activeSection === 'graph') {
    if (graphMode) graphMode.plot(raw);
    return;
  }

  try {
    let steps;

    if (activeSection === 'simplify') {
      if (raw.includes(';')) throw new Error(T('Системы уравнений доступны в разделе «Решение»','Systems of equations are available in the Solve section','Gleichungssysteme sind im Abschnitt Lösen verfügbar'));
      const tokens = tokenize(raw);
      const ast    = parse(tokens);
      steps        = simplifier.simplifyWithSteps(ast);

    } else if (activeSection === 'solve') {
  if (raw.includes(';')) {
    const info = analyzeSystem(raw);

    if (info.route === 'error') {
      throw new Error(info.errorMessage);
    }

    if (info.route === 'cramer') {
      const solver = new MathSolver(null);
      steps = solver.solveSystem(info.equations.join('; '));
    }

    if (info.route === 'numerical') {
      const solver = new MathSolver(null);
      steps = solver.solveSystem(info.equations.join('; '));
    }
  } else {
    const tokens = tokenize(raw);
    const ast    = parse(tokens);
    const solver = new MathSolver(ast);
    steps        = solver.solveStepByStep();
  }

    } else if (activeSection === 'analyze') {
      const mode = document.querySelector('.analyze-mode-tab.active')?.dataset.mode ?? 'factorize';
      if      (mode === 'derivative') steps = Analyzer.getDerivative(raw);
      else if (mode === 'simplify')   steps = Analyzer.simplify(raw);
      else                            steps = Analyzer.factorize(raw);

    } else if (activeSection === 'matrix') {
      steps = Analyzer.processMatrix(raw);

    } else if (activeSection === 'calculus') {
      steps = Analyzer.processCalculus(raw);
    }

    renderSteps(steps);

  } catch (err) {
    showError(err.message);
  }
};

// ─── Добавить вкладки Matrix и Calculus ──────────────────────────────────

function _ensureExtraTabs() {
  const tabsContainer = document.querySelector('.section-tabs');
  if (!tabsContainer) return;

  const extra = [
    { section: 'matrix',   labelKey: 'tabMatrix'   },
    { section: 'calculus', labelKey: 'tabCalculus'  },
  ];

  extra.forEach(({ section, labelKey }) => {
    if (tabsContainer.querySelector(`[data-section="${section}"]`)) return;
    const tab = document.createElement('button');
    tab.className       = 'section-tab';
    tab.dataset.section = section;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', 'false');
    tab.textContent = LANGUAGES[_currentLang]?.[labelKey] ?? section;
    tab.addEventListener('click', () => activateSection(section));
    tabsContainer.appendChild(tab);
  });
}

// ─── Bootstrap ────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {

  _ensureExtraTabs();

  // Mount all handlers — pass a language-change hook
  initUI(window.solve, (lang) => {
    // When language switches, rebuild graph mode so labels are in new lang
    if (window.graphMode) {
      window.graphMode._built = false;
      window.graphMode = null;
    }
    _ensureExtraTabs();
  });

  // Section tabs (including dynamically added)
  document.querySelectorAll('.section-tab').forEach(tab => {
    tab.addEventListener('click', () => activateSection(tab.dataset.section));
  });

  // Analyze sub-tabs
  document.querySelectorAll('.analyze-mode-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.analyze-mode-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Activate starting section
  activateSection(activeSection);
});

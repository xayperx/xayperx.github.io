/**
 * solver.js — Reckoner  (подробные шаги)
 */

const S = new Simplifier();

function polyDeg(p) {
  let m = 0;
  for (const [d, c] of Object.entries(p))
    if (Math.abs(c) > 1e-10) m = Math.max(m, Number(d));
  return m;
}

function linTex(a, b) {
  const parts = [];
  if (Math.abs(a) > 1e-10) {
    if      (a ===  1) parts.push('x');
    else if (a === -1) parts.push('-x');
    else               parts.push(`${fmtNum(a)}x`);
  }
  if (Math.abs(b) > 1e-10) {
    if (parts.length === 0) parts.push(fmtNum(b));
    else parts.push(b > 0 ? `+ ${fmtNum(b)}` : `- ${fmtNum(Math.abs(b))}`);
  }
  return parts.length ? parts.join(' ') : '0';
}

function quadTex(a, b, c) {
  const parts = [];
  const push = (coef, pow) => {
    const abs = Math.abs(coef);
    if (abs < 1e-10) return;
    const sign = parts.length === 0 ? (coef < 0 ? '-' : '') : (coef < 0 ? '- ' : '+ ');
    const body = pow === 2
      ? (abs === 1 ? 'x^2' : `${fmtNum(abs)}x^2`)
      : pow === 1
        ? (abs === 1 ? 'x' : `${fmtNum(abs)}x`)
        : fmtNum(abs);
    parts.push(sign + body);
  };
  push(a, 2); push(b, 1); push(c, 0);
  return parts.length ? parts.join(' ') : '0';
}

class MathSolver {
  constructor(ast) {
    this.ast = ast;
    this.graphState = null;
  }

  solveStepByStep() {
    const ast = this.ast;
    if (!ast) throw new Error(T('Нет выражения для решения','No expression to solve','Kein Ausdruck zum Lösen'));
    if (ast.type === 'Ineq') return this._solveInequality(ast);
    if (ast.type === 'Eq')   return this._solveEquation(ast);
    return this._simplifyExpr(ast);
  }

  // ── Системы уравнений ────────────────────────────────────────────────────

  // Роутер: получает строку "eq1; eq2", определяет тип и вызывает нужный метод
  solveSystem(equationsStr) {
    const equations = equationsStr.split(';').map(eq => eq.trim());
    const analysis  = this.analyzeSystem(equations);

    if (analysis.numVars === 2 && analysis.isLinear) return this.solveCramer(equations);
    if (analysis.isLinear)                           return this.solveGauss(equations);
    return this.solveNonLinear(equations);
  }

  // Анализ типа системы (линейная / нелинейная, число переменных)
  analyzeSystem(equations) {
    const vars = new Set();
    let isLinear = true;

    equations.forEach(eq => {
      if (/[a-z]\s*\*\s*[a-z]/.test(eq)) isLinear = false;      // произведение x*y
      if (/sqrt|sin|cos|tan|log|exp/.test(eq)) isLinear = false; // функции
      const m = eq.match(/[a-z]\^\d*|[a-z]/g);
      if (m) m.forEach(v => {
        vars.add(v.replace(/\^\d*/, ''));
        if (v.includes('^') && parseInt(v.split('^')[1]) > 1) isLinear = false;
      });
    });

    return { numVars: vars.size, isLinear, vars: Array.from(vars) };
  }

  // Метод Крамера для линейной системы 2×2
  solveCramer(equations) {
    const steps = [];
    const push  = (d, f) => steps.push({ description: d, formula: f });

    const ast1 = parse(tokenize(equations[0]));
    const ast2 = parse(tokenize(equations[1]));
    if (ast1.type !== 'Eq') throw new Error(T('Первое выражение не является уравнением','First expression is not an equation','Erster Ausdruck ist keine Gleichung'));
    if (ast2.type !== 'Eq') throw new Error(T('Второе выражение не является уравнением','Second expression is not an equation','Zweiter Ausdruck ist keine Gleichung'));

    const e1 = _toLinear2(ast1);
    const e2 = _toLinear2(ast2);

    push(T('Запишем систему в стандартном виде','Write the system in standard form','System in Standardform aufschreiben'),
      `\\begin{cases} ${S.bilinearToLatex(e1.x, e1.y, e1.c)} \\\\ ${S.bilinearToLatex(e2.x, e2.y, e2.c)} \\end{cases}`);

    push(T('Матричная запись системы','Matrix form of the system','Matrixdarstellung des Systems'),
      `\\begin{pmatrix} ${fmtNum(e1.x)} & ${fmtNum(e1.y)} \\\\ ${fmtNum(e2.x)} & ${fmtNum(e2.y)} \\end{pmatrix} \\begin{pmatrix} x \\\\ y \\end{pmatrix} = \\begin{pmatrix} ${fmtNum(e1.c)} \\\\ ${fmtNum(e2.c)} \\end{pmatrix}`);

    push(T('Формула определителя матрицы 2×2','2×2 matrix determinant formula','Formel für die 2×2-Determinante'),
      `D = a_1 b_2 - a_2 b_1`);

    const det = e1.x * e2.y - e2.x * e1.y;
    push(T('Подставляем и вычисляем главный определитель D','Substitute and compute the main determinant D','Hauptdeterminante D berechnen'),
      `D = \\begin{vmatrix} ${fmtNum(e1.x)} & ${fmtNum(e1.y)} \\\\ ${fmtNum(e2.x)} & ${fmtNum(e2.y)} \\end{vmatrix} = ${fmtNum(e1.x)} \\cdot ${fmtNum(e2.y)} - ${fmtNum(e2.x)} \\cdot ${fmtNum(e1.y)} = ${fmtNum(e1.x * e2.y)} - (${fmtNum(e2.x * e1.y)}) = ${fmtNum(det)}`);

    if (Math.abs(det) < 1e-12) {
      const dx = e1.c * e2.y - e2.c * e1.y;
      if (Math.abs(dx) < 1e-12)
        throw new Error(T('Система имеет бесконечно много решений (уравнения зависимы)','System has infinitely many solutions (dependent equations)','Unendlich viele Lösungen (abhängige Gleichungen)'));
      throw new Error(T('Система несовместна (нет решений)','System is inconsistent (no solutions)','System ist inkonsistent (keine Lösungen)'));
    }

    const Dx = e1.c * e2.y - e2.c * e1.y;
    push(T('Заменяем первый столбец свободными членами → вычисляем D_x','Replace first column with constants → compute D_x','Erste Spalte ersetzen → D_x berechnen'),
      `D_x = \\begin{vmatrix} ${fmtNum(e1.c)} & ${fmtNum(e1.y)} \\\\ ${fmtNum(e2.c)} & ${fmtNum(e2.y)} \\end{vmatrix} = ${fmtNum(e1.c)} \\cdot ${fmtNum(e2.y)} - ${fmtNum(e2.c)} \\cdot ${fmtNum(e1.y)} = ${fmtNum(Dx)}`);

    const Dy = e1.x * e2.c - e2.x * e1.c;
    push(T('Заменяем второй столбец свободными членами → вычисляем D_y','Replace second column with constants → compute D_y','Zweite Spalte ersetzen → D_y berechnen'),
      `D_y = \\begin{vmatrix} ${fmtNum(e1.x)} & ${fmtNum(e1.c)} \\\\ ${fmtNum(e2.x)} & ${fmtNum(e2.c)} \\end{vmatrix} = ${fmtNum(e1.x)} \\cdot ${fmtNum(e2.c)} - ${fmtNum(e2.x)} \\cdot ${fmtNum(e1.c)} = ${fmtNum(Dy)}`);

    push(T('Правило Крамера: делим определители','Cramer rule: divide the determinants','Cramer-Regel: Determinanten dividieren'),
      `x = \\frac{D_x}{D} = \\frac{${fmtNum(Dx)}}{${fmtNum(det)}}, \\qquad y = \\frac{D_y}{D} = \\frac{${fmtNum(Dy)}}{${fmtNum(det)}}`);

    const x = Dx / det;
    const y = Dy / det;

    const chk1 = e1.x * x + e1.y * y;
    const chk2 = e2.x * x + e2.y * y;
    push(T('Проверка подстановкой в оба уравнения','Verify by substituting into both equations','Probe durch Einsetzen in beide Gleichungen'),
      `\\begin{cases} ${fmtNum(e1.x)} \\cdot ${fmtNum(x)} + ${fmtNum(e1.y)} \\cdot ${fmtNum(y)} = ${fmtNum(chk1)} \\stackrel{?}{=} ${fmtNum(e1.c)} \\;\\checkmark \\\\ ${fmtNum(e2.x)} \\cdot ${fmtNum(x)} + ${fmtNum(e2.y)} \\cdot ${fmtNum(y)} = ${fmtNum(chk2)} \\stackrel{?}{=} ${fmtNum(e2.c)} \\;\\checkmark \\end{cases}`);

    push(T('Ответ','Answer','Antwort'), `x = ${fmtNum(x)}, \\qquad y = ${fmtNum(y)}`);
    steps[steps.length - 1].isFinal = true;

    this.graphState = { type: 'system', e1, e2, solution: { x, y } };
    return steps;
  }

  // Метод Гаусса для линейных систем бо́льшего размера (заглушка — fallback на lusolve)
  solveGauss(equations) {
    const steps = [];
    const push  = (d, f) => steps.push({ description: d, formula: f });
    try {
      const { A, b } = parseSystemToMatrix(equations);
      push(T('Линейная система — применяем метод Гаусса (LU-разложение)','Linear system — applying Gaussian elimination (LU decomposition)','Lineares System — Gaußsches Eliminationsverfahren'),
        `A = ${JSON.stringify(A)},\\quad b = ${JSON.stringify(b)}`);
      const result = math.lusolve(A, b);
      const vars   = equations[0].match(/[a-z]/g) || ['x','y','z'];
      const unique = [...new Set(vars)];
      const ans    = unique.map((v, i) => `${v} = ${fmtNum(result[i][0])}`).join(', \\qquad ');
      push(T('Ответ','Answer','Antwort'), ans);
      steps[steps.length - 1].isFinal = true;
    } catch(e) {
      push(T('Ошибка в методе Гаусса','Error in Gaussian method','Fehler im Gaußschen Verfahren'), e.message);
    }
    return steps;
  }

  // Метод Ньютона–Рафсона для нелинейных систем
  solveNonLinear(equations) {
    const steps = [];
    const push = (d, f) => steps.push({ description: d, formula: f });

    // ── 1. Извлечь переменные ────────────────────────────────────────────────
    const varSet = new Set();
    equations.forEach(eq => {
      const m = eq.match(/[a-zA-Z]/g) || [];
      m.filter(v => !['e', 'E'].includes(v)).forEach(v => varSet.add(v));
    });
    const varNames = Array.from(varSet).sort();
    const n = varNames.length;

    if (n === 0) throw new Error(T('Переменные не найдены','No variables found','Keine Variablen gefunden'));
    if (equations.length < n) throw new Error(T('Система недоопределена','System is underdetermined','System ist unterbestimmt'));

    // ── 2. Скомпилировать F_i = LHS − RHS ───────────────────────────────────
    const exprStrings = equations.map(eq => {
      const p = eq.split('=');
      if (p.length !== 2) throw new Error(T('Неверный формат: ','Invalid format: ','Ungültiges Format: ') + eq);
      return `(${p[0].trim()}) - (${p[1].trim()})`;
    });

    let compiled;
    try { compiled = exprStrings.map(s => math.compile(s)); }
    catch(e) { throw new Error(T('Не удалось разобрать: ','Could not parse: ','Parse-Fehler: ') + e.message); }

    function evalF(point) {
      const scope = {};
      varNames.forEach((v, i) => { scope[v] = point[i]; });
      return compiled.map(c => {
        try { const v = Number(c.evaluate(scope)); return isFinite(v) ? v : NaN; }
        catch { return NaN; }
      });
    }

    // ── 3. Числовой Якобиан (конечные разности) ──────────────────────────────
    const H = 1e-6;
    function evalJ(point) {
      const f0 = evalF(point);
      const J  = [];
      for (let i = 0; i < compiled.length; i++) {
        J[i] = [];
        for (let j = 0; j < n; j++) {
          const p1 = point.slice(); p1[j] += H;
          J[i][j] = (evalF(p1)[i] - f0[i]) / H;
        }
      }
      return J;
    }

    // ── 4. Один шаг Ньютона ──────────────────────────────────────────────────
    function newtonStep(point) {
      const F     = evalF(point);
      if (F.some(v => !isFinite(v))) throw new Error('NaN in F');
      const J     = evalJ(point);
      const delta = math.lusolve(J, F.map(v => -v));
      const flat  = Array.isArray(delta[0]) ? delta.map(r => r[0]) : Array.from(delta);
      return point.map((v, i) => v + flat[i]);
    }

    function residual(pt) { const F = evalF(pt); return Math.sqrt(F.reduce((s,v) => s + v*v, 0)); }
    function isSame(a, b) { return a.every((v, i) => Math.abs(v - b[i]) < 1e-4); }

    // ── 5. Поиск всех решений из множества начальных точек ───────────────────
    const grid = [-4, -1.5, -0.5, 0.5, 1.5, 4];
    const seeds = n === 1
      ? grid.map(a => [a])
      : n === 2
        ? grid.flatMap(a => grid.map(b => [a, b]))
        : [-2,0,2].flatMap(a => [-2,0,2].flatMap(b => [-2,0,2].map(c => [a,b,c])));

    const TOL = 1e-9, MAX_ITER = 100;
    const solutions = [];
    let firstHistory = null;

    for (const seed of seeds) {
      let p = seed.slice();
      const history = [p.slice()];
      let ok = false;
      for (let k = 0; k < MAX_ITER; k++) {
        let pNext;
        try { pNext = newtonStep(p); } catch { break; }
        if (pNext.some(v => !isFinite(v))) break;
        history.push(pNext.slice());
        const diff = Math.max(...pNext.map((v, i) => Math.abs(v - p[i])));
        p = pNext;
        if (diff < TOL) { ok = true; break; }
      }
      if (!ok || residual(p) > 1e-6 || p.some(v => !isFinite(v))) continue;
      if (!solutions.some(s => isSame(s.point, p))) {
        solutions.push({ point: p, history });
        if (!firstHistory) firstHistory = history;
      }
    }

    // ── 6. Шаги ─────────────────────────────────────────────────────────────
    const eqLatex = equations.map(eq => {
      const p = eq.split('='); return `${p[0].trim()} = ${p[1].trim()}`;
    }).join(' \\\\ ');

    push(T('Нелинейная система уравнений','Nonlinear system of equations','Nichtlineares Gleichungssystem'),
      `\\begin{cases} ${eqLatex} \\end{cases}`);

    const fLatex = exprStrings.map((s, i) =>
      `F_{${i+1}}(${varNames.join(',')}) = ${s.replace(/\*\*/g,'^')}`
    ).join(' \\\\ ');
    push(T('Перепишем в виде F(x) = 0','Rewrite as F(x) = 0','Umschreiben als F(x) = 0'),
      `\\begin{cases} ${fLatex} \\end{cases}`);

    push(T('Метод Ньютона–Рафсона: итерационная формула',
           'Newton–Raphson method: iteration formula',
           'Newton-Raphson-Methode: Iterationsformel'),
      `\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - J^{-1}(\\mathbf{x}^{(k)}) \\cdot F(\\mathbf{x}^{(k)})`);

    push(T('Якобиан вычисляется численно (конечные разности)',
           'Jacobian computed numerically (finite differences)',
           'Jacobi-Matrix numerisch (finite Differenzen)'),
      `\\frac{\\partial F_i}{\\partial x_j} \\approx \\frac{F_i(\\mathbf{x}+h\\mathbf{e}_j)-F_i(\\mathbf{x})}{h},\\quad h=${H}`);

    // Первые итерации
    if (firstHistory && firstHistory.length > 1) {
      const show = Math.min(firstHistory.length - 1, 4);
      for (let k = 0; k < show; k++) {
        const pt  = firstHistory[k];
        const ptN = firstHistory[k + 1];
        const res = residual(pt);
        const cur = varNames.map((v,i) => `${v}^{(${k})}=${fmtNum(pt[i])}`).join(',\\;');
        const nxt = varNames.map((v,i) => `${v}^{(${k+1})}=${fmtNum(ptN[i])}`).join(',\\;');
        push(T(`Итерация ${k+1}`,`Iteration ${k+1}`,`Iteration ${k+1}`),
          `${cur} \\quad \\|F\\| = ${res.toExponential(2)} \\quad \\Rightarrow \\quad ${nxt}`);
      }
    }

    // ── 7. Результаты ───────────────────────────────────────────────────────
    if (solutions.length === 0) {
      push(T('Решений не найдено (метод не сошёлся)','No solutions found (method did not converge)','Keine Lösungen gefunden'), '');
      steps[steps.length - 1].isFinal = true;
      return steps;
    }

    solutions.forEach((sol, idx) => {
      const pt  = sol.point;
      const res = residual(pt);
      const lbl = solutions.length > 1 ? ` ${idx + 1}` : '';

      const verifyLines = equations.map(eq => {
        const p = eq.split('=');
        const scope = {};
        varNames.forEach((v, vi) => { scope[v] = pt[vi]; });
        let lv = NaN, rv = NaN;
        try { lv = Number(math.evaluate(p[0], scope)); } catch {}
        try { rv = Number(math.evaluate(p[1], scope)); } catch {}
        return `${p[0].trim()} = ${fmtNum(lv)} \\stackrel{?}{=} ${fmtNum(rv)} = ${p[1].trim()} \\;\\checkmark`;
      });

      push(T(`Проверка (невязка ‖F‖=${res.toExponential(2)})`,
             `Verify (residual ‖F‖=${res.toExponential(2)})`,
             `Probe (Residuum ‖F‖=${res.toExponential(2)})`),
        `\\begin{cases} ${verifyLines.join(' \\\\ ')} \\end{cases}`);

      push(T(`Ответ${lbl}`,`Answer${lbl}`,`Antwort${lbl}`),
        varNames.map((v,i) => `${v} = ${fmtNum(pt[i])}`).join(', \\qquad '));
    });

    steps[steps.length - 1].isFinal = true;

    if (n === 2 && solutions.length > 0)
      this.graphState = { type: 'nonlinear_system', equations, varNames,
                          solutions: solutions.map(s => s.point) };
    return steps;
  }

  // ── Упрощение выражения ──────────────────────────────────────────────────

  _simplifyExpr(ast) {
    const steps = [];
    const push  = (d, f) => steps.push({ description: d, formula: f });

    push(T('Исходное выражение','Original expression','Ausgangsausdruck'), astToLatex(ast));

    try {
      const val = evalNode(ast, {});
      const tex  = fmtNum(val);
      if (tex !== astToLatex(ast)) push(T('Вычисляем числовое значение','Compute numerical value','Numerischen Wert berechnen'), tex);
      steps[steps.length - 1].isFinal = true;
      this.graphState = { type: 'expr', ast };
      return steps;
    } catch { /* содержит переменные */ }

    const simplified = S.simplifyWithSteps(ast);
    steps.length = 0;
    simplified.forEach(s => steps.push(s));
    this.graphState = { type: 'expr', ast: simplified[simplified.length - 1]?.ast ?? ast };
    return steps;
  }

  // ── Уравнения ────────────────────────────────────────────────────────────

  _solveEquation(ast) {
    const steps = [];
    const push  = (d, f) => steps.push({ description: d, formula: f });

    const left  = S.simplify(ast.left);
    const right = S.simplify(ast.right);

    push(T('Исходное уравнение','Original equation','Ausgangsgleichung'), `${astToLatex(left)} = ${astToLatex(right)}`);

    const lhs    = S.simplify({ type: 'BinOp', op: '-', left, right });
    const lhsTex = astToLatex(lhs);
    if (lhsTex !== astToLatex(left)) {
      push(T('Переносим все члены в левую часть (вычитаем правую из обеих частей)','Move all terms to the left side','Alle Terme auf die linke Seite bringen'),
        `${lhsTex} = 0`);
    }

    // ── Специальный случай: abs(x) = const ─────────────────────────────
    if (_detectAbsEquation(ast)) {
      return _solveAbsEquation(ast, steps, push);
    }

    let poly;
    try { poly = S.toPolynomial(lhs); }
    catch (e) { throw new Error(T('Не удалось распознать уравнение: ','Could not parse the equation: ','Gleichung konnte nicht erkannt werden: ') + e.message); }

    const deg = polyDeg(poly);

    if (deg === 0) {
      const c = poly[0] ?? 0;
      if (Math.abs(c) < 1e-10)
        push(T('Обе части тождественно равны — уравнение верно при любом x','Both sides are identical — equation holds for all x','Beide Seiten identisch — Gleichung gilt für alle x'), 'x \\in \\mathbb{R}');
      else
        push(T(`Получаем ${fmtNum(c)} = 0 — противоречие, уравнение решений не имеет`,`Got ${fmtNum(c)} = 0 — contradiction, no solutions exist`,`Ergibt ${fmtNum(c)} = 0 — Widerspruch, keine Lösungen`), '\\varnothing');
      steps[steps.length - 1].isFinal = true;
      return steps;
    }

    if (deg === 1) return this._linear(poly, steps);
    if (deg === 2) return this._quadratic(poly, steps);

    throw new Error(T(`Уравнения степени ${deg} пока не поддерживаются`,`Equations of degree ${deg} are not yet supported`,`Gleichungen vom Grad ${deg} werden noch nicht unterstützt`));
  }

  // ── Линейное уравнение ───────────────────────────────────────────────────

  _linear(poly, steps) {
    const push = (d, f) => steps.push({ description: d, formula: f });
    const a = poly[1] ?? 0;
    const b = poly[0] ?? 0;

    push(T('Тип уравнения — линейное (степень 1), стандартный вид: ax + b = 0','Linear equation (degree 1), standard form: ax + b = 0','Lineare Gleichung (Grad 1), Standardform: ax + b = 0'),
      `${linTex(a, b)} = 0`);

    if (Math.abs(a) < 1e-12) throw new Error(T('Коэффициент при x равен нулю','Coefficient of x is zero','Koeffizient von x ist null'));

    push(T(`Определяем коэффициенты: a = ${fmtNum(a)}, b = ${fmtNum(b)}`,`Identify coefficients: a = ${fmtNum(a)}, b = ${fmtNum(b)}`,`Koeffizienten bestimmen: a = ${fmtNum(a)}, b = ${fmtNum(b)}`),
      `a = ${fmtNum(a)}, \\quad b = ${fmtNum(b)}`);

    if (Math.abs(b) > 1e-12) {
      push(
        b > 0
          ? T(`Вычитаем ${fmtNum(b)} из обеих частей, чтобы оставить x слева`,`Subtract ${fmtNum(b)} from both sides to isolate x`,`${fmtNum(b)} von beiden Seiten subtrahieren`)
          : T(`Прибавляем ${fmtNum(Math.abs(b))} к обеим частям`,`Add ${fmtNum(Math.abs(b))} to both sides`,`${fmtNum(Math.abs(b))} zu beiden Seiten addieren`),
        `${linTex(a, 0)} = ${fmtNum(-b)}`
      );
    }

    if (Math.abs(a - 1) > 1e-12) {
      push(T(`Делим обе части на коэффициент при x: ${fmtNum(a)}`,`Divide both sides by the x-coefficient: ${fmtNum(a)}`,`Beide Seiten durch Koeffizienten von x dividieren: ${fmtNum(a)}`),
        `x = \\frac{${fmtNum(-b)}}{${fmtNum(a)}}`);
    }

    const x = -b / a;

    if (Math.abs(a - 1) > 1e-12 && Math.abs(x - Math.round(x)) > 1e-10) {
      push(T('Вычисляем значение дроби','Compute the fraction value','Bruchzahl berechnen'), `x = ${fmtNum(x)}`);
    }

    const checkVal = a * x + b;
    push(T(`Проверка: подставляем x = ${fmtNum(x)} в исходное уравнение`,`Check: substitute x = ${fmtNum(x)} into the original equation`,`Probe: x = ${fmtNum(x)} in die Originalgleichung einsetzen`),
      `${fmtNum(a)} \\cdot (${fmtNum(x)}) + (${fmtNum(b)}) = ${fmtNum(checkVal)} = 0 \\;\\checkmark`);

    push(T('Ответ','Answer','Antwort'), `x = ${fmtNum(x)}`);
    steps[steps.length - 1].isFinal = true;
    this.graphState = { type: 'linear', poly, root: x };
    return steps;
  }

  // ── Квадратное уравнение ─────────────────────────────────────────────────

  _quadratic(poly, steps) {
    const push = (d, f) => steps.push({ description: d, formula: f });
    const a = poly[2] ?? 0;
    const b = poly[1] ?? 0;
    const c = poly[0] ?? 0;

    push(T('Тип уравнения — квадратное (степень 2), стандартный вид: ax² + bx + c = 0','Quadratic equation (degree 2), standard form: ax² + bx + c = 0','Quadratische Gleichung (Grad 2), Standardform: ax² + bx + c = 0'),
      `${quadTex(a, b, c)} = 0`);

    push(T('Выписываем коэффициенты','Write out the coefficients','Koeffizienten aufschreiben'),
      `a = ${fmtNum(a)}, \\quad b = ${fmtNum(b)}, \\quad c = ${fmtNum(c)}`);

    push(T('Формула дискриминанта','Discriminant formula','Diskriminantenformel'), `D = b^2 - 4ac`);

    push(T('Подставляем значения a, b, c','Substitute values of a, b, c','Werte von a, b, c einsetzen'),
      `D = (${fmtNum(b)})^2 - 4 \\cdot ${fmtNum(a)} \\cdot ${fmtNum(c)}`);

    const b2  = b * b;
    const fac = 4 * a * c;
    const D   = b2 - fac;

    push(T('Вычисляем каждое слагаемое','Compute each term','Jeden Summanden berechnen'),
      `D = ${fmtNum(b2)} - ${fmtNum(fac)}`);

    push(T('Итоговое значение дискриминанта','Final value of the discriminant','Endwert der Diskriminante'),
      `D = ${fmtNum(D)}`);

    if (D < -1e-10) {
      push(T('D < 0 — дискриминант отрицательный','D < 0 — discriminant is negative','D < 0 — Diskriminante ist negativ'), 'x \\notin \\mathbb{R}');
      push(T('Вещественных корней нет','No real roots','Keine reellen Wurzeln'), '\\varnothing');
      steps[steps.length - 1].isFinal = true;
      this.graphState = { type: 'quadratic', poly, roots: [] };
      return steps;
    }

    if (Math.abs(D) < 1e-10) {
      push(T('D = 0 — парабола касается оси x, один двукратный корень','D = 0 — parabola touches x-axis, one double root','D = 0 — Parabel berührt x-Achse, eine doppelte Wurzel'),
        `x_{1,2} = -\\frac{b}{2a}`);
      push(T('Подставляем b и a','Substitute b and a','b und a einsetzen'),
        `x_{1,2} = -\\frac{${fmtNum(b)}}{2 \\cdot ${fmtNum(a)}} = -\\frac{${fmtNum(b)}}{${fmtNum(2 * a)}}`);
      const x0 = -b / (2 * a);
      push(T('Ответ','Answer','Antwort'), `x_1 = x_2 = ${fmtNum(x0)}`);
      steps[steps.length - 1].isFinal = true;
      this.graphState = { type: 'quadratic', poly, roots: [x0] };
      return steps;
    }

    push(T('D > 0 — два различных вещественных корня, используем формулу','D > 0 — two distinct real roots, apply the formula','D > 0 — zwei verschiedene reelle Wurzeln, Formel anwenden'),
      `x_{1,2} = \\frac{-b \\pm \\sqrt{D}}{2a}`);

    push(T('Подставляем −b, √D, 2a','Substitute −b, sqrt(D), 2a','−b, sqrt(D), 2a einsetzen'),
      `x_{1,2} = \\frac{${fmtNum(-b)} \\pm \\sqrt{${fmtNum(D)}}}{${fmtNum(2 * a)}}`);

    const sqrtD   = Math.sqrt(D);
    const sqrtTex = fmtSqrt(D);
    if (sqrtTex !== fmtNum(sqrtD)) {
      push(T(`Вычисляем корень: ${sqrtTex}`,`Compute the root: ${sqrtTex}`,`Wurzel berechnen: ${sqrtTex}`),
        `\\sqrt{${fmtNum(D)}} = ${sqrtTex} \\approx ${fmtNum(sqrtD)}`);
    }

    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);

    push(T('Корень x₁ (знак «плюс»)','Root x₁ (plus sign)','Wurzel x₁ (Pluszeichen)'),
      `x_1 = \\frac{${fmtNum(-b)} + ${sqrtTex}}{${fmtNum(2 * a)}} = \\frac{${fmtNum(-b + sqrtD)}}{${fmtNum(2 * a)}} = ${fmtNum(x1)}`);

    push(T('Корень x₂ (знак «минус»)','Root x₂ (minus sign)','Wurzel x₂ (Minuszeichen)'),
      `x_2 = \\frac{${fmtNum(-b)} - ${sqrtTex}}{${fmtNum(2 * a)}} = \\frac{${fmtNum(-b - sqrtD)}}{${fmtNum(2 * a)}} = ${fmtNum(x2)}`);

    const vSum  = x1 + x2;
    const vProd = x1 * x2;
    if (Math.abs(vSum - (-b / a)) < 1e-8 && Math.abs(vProd - (c / a)) < 1e-8) {
      push(T('Проверка теоремой Виета: x₁ + x₂ = −b/a  и  x₁·x₂ = c/a','Vieta check: x₁+x₂=−b/a and x₁·x₂=c/a','Vieta-Kontrolle: x₁+x₂=−b/a und x₁·x₂=c/a'),
        `x_1 + x_2 = ${fmtNum(vSum)} = \\frac{${fmtNum(-b)}}{${fmtNum(a)}} \\;\\checkmark \\qquad x_1 \\cdot x_2 = ${fmtNum(vProd)} = \\frac{${fmtNum(c)}}{${fmtNum(a)}} \\;\\checkmark`);
    }

    push(T('Ответ','Answer','Antwort'), `x_1 = ${fmtNum(x1)}, \\qquad x_2 = ${fmtNum(x2)}`);
    steps[steps.length - 1].isFinal = true;
    this.graphState = { type: 'quadratic', poly, roots: [x1, x2] };
    return steps;
  }

  // ── Неравенства ──────────────────────────────────────────────────────────

  _solveInequality(ast) {
    const steps = [];
    const push  = (d, f) => steps.push({ description: d, formula: f });
    let rel     = ast.rel;

    const left  = S.simplify(ast.left);
    const right = S.simplify(ast.right);

    push(T('Исходное неравенство','Original inequality','Ausgangsungleichung'),
      `${astToLatex(left)} ${INEQ_LATEX[rel]} ${astToLatex(right)}`);

    const lhs    = S.simplify({ type: 'BinOp', op: '-', left, right });
    const lhsTex = astToLatex(lhs);
    push(T('Переносим всё в левую часть','Move everything to the left side','Alles auf die linke Seite bringen'),
      `${lhsTex} ${INEQ_LATEX[rel]} 0`);

    let poly;
    try { poly = S.toPolynomial(lhs); }
    catch (e) { throw new Error(T('Не удалось разобрать неравенство: ','Could not parse the inequality: ','Ungleichung konnte nicht verarbeitet werden: ') + e.message); }

    const deg = polyDeg(poly);
    if (deg > 1) throw new Error(T('Поддерживаются только линейные неравенства','Only linear inequalities are supported','Nur lineare Ungleichungen werden unterstützt'));

    let a = poly[1] ?? 0;
    let b = poly[0] ?? 0;

    if (Math.abs(a) < 1e-12) {
      const holds = _evalIneq(b, rel, 0);
      push(
        holds
          ? T(`${fmtNum(b)} ${INEQ_LATEX[rel]} 0 — верно для всех x`,`${fmtNum(b)} ${INEQ_LATEX[rel]} 0 — true for all x`,`${fmtNum(b)} ${INEQ_LATEX[rel]} 0 — gilt für alle x`)
          : T(`${fmtNum(b)} ${INEQ_LATEX[rel]} 0 — неверно, решений нет`,`${fmtNum(b)} ${INEQ_LATEX[rel]} 0 — false, no solutions`,`${fmtNum(b)} ${INEQ_LATEX[rel]} 0 — falsch, keine Lösungen`),
        holds ? 'x \\in \\mathbb{R}' : '\\varnothing'
      );
      steps[steps.length - 1].isFinal = true;
      return steps;
    }

    push(T('Определяем коэффициенты линейного неравенства','Identify coefficients of the linear inequality','Koeffizienten der linearen Ungleichung bestimmen'),
      `a = ${fmtNum(a)}, \\quad b = ${fmtNum(b)}`);

    push(T('Стандартный вид: ax + b ◇ 0','Standard form: ax + b ◇ 0','Standardform: ax + b ◇ 0'),
      `${linTex(a, b)} ${INEQ_LATEX[rel]} 0`);

    if (Math.abs(b) > 1e-12) {
      push(
        b > 0
          ? T(`Вычитаем ${fmtNum(b)} из обеих частей`,`Subtract ${fmtNum(b)} from both sides`,`${fmtNum(b)} von beiden Seiten subtrahieren`)
          : T(`Прибавляем ${fmtNum(Math.abs(b))} к обеим частям`,`Add ${fmtNum(Math.abs(b))} to both sides`,`${fmtNum(Math.abs(b))} zu beiden Seiten addieren`),
        `${linTex(a, 0)} ${INEQ_LATEX[rel]} ${fmtNum(-b)}`
      );
    }

    if (a < 0) {
      push(T(`Делим на ${fmtNum(a)} — коэффициент ОТРИЦАТЕЛЬНЫЙ → знак неравенства меняется`,`Divide by ${fmtNum(a)} — NEGATIVE coefficient → inequality sign flips`,`Division durch ${fmtNum(a)} — NEGATIVER Koeffizient → Ungleichungszeichen umkehren`),
        `\\text{при делении на отрицательное число: } ${INEQ_LATEX[rel]} \\;\\longrightarrow\\; ${INEQ_LATEX[INEQ_FLIP[rel]]}`);
      rel = INEQ_FLIP[rel];
      push(T('Результат после деления','Result after division','Ergebnis nach der Division'),
        `x ${INEQ_LATEX[rel]} ${fmtNum(-b / a)}`);
    } else if (Math.abs(a - 1) > 1e-12) {
      push(T(`Делим обе части на ${fmtNum(a)} (положительное, знак сохраняется)`,`Divide both sides by ${fmtNum(a)} (positive, sign unchanged)`,`Beide Seiten durch ${fmtNum(a)} dividieren (positiv, Zeichen bleibt)`),
        `x ${INEQ_LATEX[rel]} ${fmtNum(-b / a)}`);
    }

    const bound    = -b / a;
    const isStrict = rel === 'GT' || rel === 'LT';
    push(T('Граничная точка и тип включения','Boundary point and inclusion type','Grenzpunkt und Einschlusstyp'),
      `x_0 = ${fmtNum(bound)} \\; — \\; ${isStrict ? '\\text{не входит в ответ (строгое неравенство)}' : '\\text{входит в ответ (нестрогое неравенство)}'}`);

    push(T('Ответ в интервальной записи','Answer in interval notation','Antwort in Intervallschreibweise'), _ineqAnswerTex(rel, bound));
    steps[steps.length - 1].isFinal = true;
    this.graphState = { type: 'ineq', rel, bound };
    return steps;
  }
}

// ─── helpers ─────────────────────────────────────────────────────────────

function _toLinear2(eq) {
  const l = S.toBilinear(eq.left);
  const r = S.toBilinear(eq.right);
  return { x: l.x - r.x, y: l.y - r.y, c: r.c - l.c };
}

function _evalIneq(a, rel, b) {
  switch (rel) {
    case 'GT':  return a >  b;
    case 'LT':  return a <  b;
    case 'GTE': return a >= b;
    case 'LTE': return a <= b;
    default:    return false;
  }
}

function _ineqAnswerTex(rel, bound) {
  const b = fmtNum(bound);
  switch (rel) {
    case 'GT':  return `x \\in (${b},\\, +\\infty)`;
    case 'LT':  return `x \\in (-\\infty,\\, ${b})`;
    case 'GTE': return `x \\in [${b},\\, +\\infty)`;
    case 'LTE': return `x \\in (-\\infty,\\, ${b}]`;
    default:    return `x ${INEQ_LATEX[rel] ?? rel} ${b}`;
  }
}

/**
 * Определяет, является ли уравнение вида abs(expr) = const.
 */
function _detectAbsEquation(ast) {
  if (ast.type !== 'Eq') return false;
  const check = (node) =>
    node.type === 'Func' && node.name === 'abs';
  return check(ast.left) || check(ast.right);
}

/**
 * Решает уравнение abs(f(x)) = c с пошаговым объяснением.
 */
function _solveAbsEquation(ast, steps, push) {
  // Приводим к виду: left=abs(...), right=const
  let absNode = ast.left;
  let constNode = ast.right;
  if (absNode.type !== 'Func' || absNode.name !== 'abs') {
    absNode = ast.right;
    constNode = ast.left;
  }

  const inner = absNode.args ? absNode.args[0] : absNode.arg;
  const innerTex = astToLatex(inner);
  const constTex = astToLatex(S.simplify(constNode));
  let c;
  try { c = evalNode(S.simplify(constNode), {}); }
  catch { throw new Error(T('Не удалось распознать уравнение: ','Could not parse the equation: ','Gleichung konnte nicht erkannt werden: ') + constTex); }

  push(
    T('Определение модуля: |A| = c означает A = c или A = −c',
      'Definition of absolute value: |A| = c means A = c or A = −c',
      'Definition des Betrags: |A| = c bedeutet A = c oder A = −c'),
    `|${innerTex}| = ${constTex}`
  );

  if (c < -1e-12) {
    push(
      T('Правая часть отрицательна — модуль не может быть отрицательным',
        'Right side is negative — absolute value cannot be negative',
        'Rechte Seite ist negativ — Betrag kann nicht negativ sein'),
      '\\varnothing'
    );
    steps[steps.length - 1].isFinal = true;
    return steps;
  }

  if (Math.abs(c) < 1e-12) {
    push(
      T('|A| = 0 только если A = 0',
        '|A| = 0 only if A = 0',
        '|A| = 0 nur wenn A = 0'),
      `${innerTex} = 0`
    );
    // Try to solve inner = 0
    try {
      const innerAst = { type: 'Eq', left: inner, right: { type: 'Num', value: 0 } };
      const innerSolver = new MathSolver(innerAst);
      const innerSteps = innerSolver._solveEquation(innerAst);
      innerSteps.forEach(s => steps.push(s));
    } catch {
      steps[steps.length - 1].isFinal = true;
    }
    return steps;
  }

  push(
    T('Раскладываем на два случая',
      'Split into two cases',
      'Zwei Fälle aufstellen'),
    `\\begin{cases} ${innerTex} = ${constTex} \\\\ ${innerTex} = -${constTex} \\end{cases}`
  );

  // Solve case 1: inner = c
  push(
    T('Случай 1: выражение под модулем положительное',
      'Case 1: expression inside is positive',
      'Fall 1: Ausdruck innen ist positiv'),
    `${innerTex} = ${constTex}`
  );
  try {
    const eq1 = { type: 'Eq', left: inner, right: { type: 'Num', value: c } };
    const poly1 = S.toPolynomial(S.simplify({ type: 'BinOp', op: '-', left: inner, right: { type: 'Num', value: c } }));
    const deg1 = polyDeg(poly1);
    if (deg1 === 1) {
      const a1 = poly1[1] ?? 0, b1 = poly1[0] ?? 0;
      const x1 = -b1 / a1;
      push(T('Ответ для случая 1','Answer for case 1','Antwort für Fall 1'), `x_1 = ${fmtNum(x1)}`);
    }
  } catch { /* skip */ }

  // Solve case 2: inner = -c
  push(
    T('Случай 2: выражение под модулем отрицательное',
      'Case 2: expression inside is negative',
      'Fall 2: Ausdruck innen ist negativ'),
    `${innerTex} = -${constTex}`
  );
  try {
    const poly2 = S.toPolynomial(S.simplify({ type: 'BinOp', op: '-', left: inner, right: { type: 'Num', value: -c } }));
    const deg2 = polyDeg(poly2);
    if (deg2 === 1) {
      const a2 = poly2[1] ?? 0, b2 = poly2[0] ?? 0;
      const x2 = -b2 / a2;
      push(T('Ответ для случая 2','Answer for case 2','Antwort für Fall 2'), `x_2 = ${fmtNum(x2)}`);
    }
  } catch { /* skip */ }

  // Final combined answer
  try {
    const poly1 = S.toPolynomial(S.simplify({ type: 'BinOp', op: '-', left: inner, right: { type: 'Num', value: c } }));
    const poly2 = S.toPolynomial(S.simplify({ type: 'BinOp', op: '-', left: inner, right: { type: 'Num', value: -c } }));
    const a1 = poly1[1] ?? 0, b1 = poly1[0] ?? 0;
    const a2 = poly2[1] ?? 0, b2 = poly2[0] ?? 0;
    const x1 = -b1 / a1;
    const x2 = -b2 / a2;
    push(T('Ответ','Answer','Antwort'), `x_1 = ${fmtNum(x1)}, \\qquad x_2 = ${fmtNum(x2)}`);
  } catch {
    push(T('Ответ','Answer','Antwort'), `|${innerTex}| = ${constTex}`);
  }

  steps[steps.length - 1].isFinal = true;
  return steps;
}

// ═══════════════════════════════════════════════════════════════════════════
// GLOBAL EXPORTS
// ═══════════════════════════════════════════════════════════════════════════
(function _exportSolverGlobals() {
  const g = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  g.MathSolver = MathSolver;
})();

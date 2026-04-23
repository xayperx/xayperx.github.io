/**
 * analyzer.js — Reckoner
 *
 * MatrixAnalyzer — пошаговые решения для матричных операций:
 *   MatrixAnalyzer.process(str)   → Step[]
 *
 * Analyzer — производные, упрощение, разложение, вычисления:
 *   Analyzer.getDerivative(expr)  → Step[]
 *   Analyzer.simplify(expr)       → Step[]
 *   Analyzer.factorize(expr)      → Step[]
 *   Analyzer.processMatrix(str)   → Step[]   (делегирует в MatrixAnalyzer)
 *   Analyzer.processCalculus(str) → Step[]
 *   Analyzer.processIntegral(str) → Step[]   (расширенные шаги)
 */

// ═══════════════════════════════════════════════════════════════════════════
// MatrixAnalyzer
// ═══════════════════════════════════════════════════════════════════════════

const MatrixAnalyzer = (() => {

  // ── Форматирование ─────────────────────────────────────────────────────

  function _gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { [a, b] = [b, a % b]; }
    return a || 1;
  }

  function _fmtN(v) {
    v = typeof v === 'number' ? v : Number(v);
    if (!isFinite(v)) return '?';
    const r = Math.round(v * 1e9) / 1e9;
    if (Number.isInteger(r)) return String(r);
    for (let d = 2; d <= 999; d++) {
      const n = Math.round(v * d);
      if (Math.abs(n / d - v) < 1e-9) {
        const g  = _gcd(Math.abs(n), d);
        const nd = n / g, dd = d / g;
        return nd < 0
          ? `-\\frac{${-nd}}{${dd}}`
          :  `\\frac{${nd}}{${dd}}`;
      }
    }
    return String(+v.toFixed(6));
  }

  function _matLatex(arr) {
    const rows = arr.map(row => row.map(v => _fmtN(Number(v))).join(' & '));
    return `\\begin{pmatrix} ${rows.join(' \\\\ ')} \\end{pmatrix}`;
  }

  function _exprMat(exprArr) {
    return `\\begin{pmatrix} ${exprArr.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
  }

  // ── Парсинг ────────────────────────────────────────────────────────────

  function _parseMatrix(str) {
    let mathVal;
    try { mathVal = math.evaluate(str.trim()); }
    catch (e) { throw new Error(T(`Ошибка разбора матрицы «${str}»: ${e.message}`,`Matrix parse error "${str}": ${e.message}`,`Matrix-Parsefehler "${str}": ${e.message}`)); }

    const raw = typeof mathVal.toArray === 'function' ? mathVal.toArray() : mathVal;
    if (!Array.isArray(raw) || !Array.isArray(raw[0]))
      throw new Error(T(`«${str}» не является двумерной матрицей [[…],[…]].`,`"${str}" is not a 2D matrix [[…],[…]].`,`"${str}" ist keine 2D-Matrix [[…],[…]].`));

    const arr = raw.map(row => row.map(v => Number(v)));
    return { arr, mathVal };
  }

  function _splitArith(str) {
    const s = str.trim();
    if (!s.startsWith('[')) return null;

    let depth = 0, end = -1;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '[') depth++;
      if (s[i] === ']') { depth--; if (depth === 0) { end = i + 1; break; } }
    }
    if (end < 0 || end >= s.length) return null;

    const leftStr = s.slice(0, end).trim();
    const rest    = s.slice(end).trimStart();
    const op      = rest[0];
    if (!['+', '-', '*'].includes(op)) return null;

    return { op, leftStr, rightStr: rest.slice(1).trimStart() };
  }

  // ── Определитель 2×2 ──────────────────────────────────────────────────

  function _det2x2(arr) {
    const [[a, b], [c, d]] = arr;
    const ad  = a * d;
    const bc  = b * c;
    const det = ad - bc;
    const steps = [];

    steps.push({
      description: T('Формула определителя матрицы 2×2','2×2 matrix determinant formula','Formel für die 2×2-Determinante'),
      formula: `\\det(A) = a \\cdot d - b \\cdot c`,
      isFinal: false,
    });

    steps.push({
      description: T('Подставляем элементы','Substitute elements','Elemente einsetzen'),
      formula:
        `\\det(A) = (${_fmtN(a)}) \\cdot (${_fmtN(d)}) - (${_fmtN(b)}) \\cdot (${_fmtN(c)})`,
      isFinal: false,
    });

    if (!Number.isInteger(ad) || !Number.isInteger(bc)) {
      steps.push({
        description: T('Вычисляем произведения','Compute the products','Produkte berechnen'),
        formula: `= ${_fmtN(ad)} - (${_fmtN(bc)})`,
        isFinal: false,
      });
    }

    steps.push({
      description: T('Результат','Result','Ergebnis'),
      formula: `\\det(A) = ${_fmtN(det)}`,
      isFinal: true,
    });

    return { steps, det };
  }

  function _sub(arr, ri, ci) {
    return arr.filter((_, i) => i !== ri).map(row => row.filter((_, j) => j !== ci));
  }

  // ── Определитель 3×3 (подробный с миноровой визуализацией) ───────────

  function _det3x3(arr) {
    const row0  = arr[0];
    const signs = [1, -1, 1];
    const steps = [];

    // Шаг 0: исходная матрица
    steps.push({
      description: T('Исходная матрица 3×3','Original 3×3 matrix','Ursprüngliche 3×3-Matrix'),
      formula: `A = ${_matLatex(arr)}`,
      isFinal: false,
    });

    // Шаг 1: формула Лапласа
    steps.push({
      description: T('Разложение по первой строке (теорема Лапласа)','Expansion along the first row (Laplace theorem)','Entwicklung nach der ersten Zeile (Laplace-Satz)'),
      formula: `\\det(A) = a_{11}\\cdot M_{11} - a_{12}\\cdot M_{12} + a_{13}\\cdot M_{13}`,
      isFinal: false,
    });

    // Шаг 2: элементы первой строки и их знаки
    const signStr = signs.map((s, i) => `${s > 0 ? '+' : '-'}a_{1${i+1}}`).join(' \\; ');
    steps.push({
      description: T('Знаки алгебраических дополнений первой строки: + − +','Signs of cofactors in the first row: + − +','Vorzeichen der Kofaktoren in der ersten Zeile: + − +'),
      formula: `\\text{Знаки: } ${signStr}`,
      isFinal: false,
    });

    // Шаг 3: визуализация трёх миноров отдельно
    const minors     = [0, 1, 2].map(ci => _sub(arr, 0, ci));
    const minorDets  = minors.map(([[p, q], [r, s]]) => p * s - q * r);

    minors.forEach((m, ci) => {
      const [[p, q], [r, s]] = m;
      const sign = signs[ci] > 0 ? '+' : '-';
      steps.push({
        description: T(`Минор M₁${ci+1}: вычёркиваем строку 1 и столбец ${ci+1}`,`Minor M₁${ci+1}: cross out row 1 and column ${ci+1}`,`Minor M₁${ci+1}: Zeile 1 und Spalte ${ci+1} streichen`),
        formula:
          `M_{1${ci+1}} = \\begin{vmatrix} ${_fmtN(p)} & ${_fmtN(q)} \\\\ ${_fmtN(r)} & ${_fmtN(s)} \\end{vmatrix}` +
          ` = ${_fmtN(p)} \\cdot ${_fmtN(s)} - ${_fmtN(q)} \\cdot ${_fmtN(r)} = ${_fmtN(minorDets[ci])}` +
          `\\quad (\\text{знак: } ${sign})`,
        isFinal: false,
      });
    });

    // Шаг 4: подстановка в формулу
    const termsLatex = [0, 1, 2].map(ci => {
      const prefix = ci === 0
        ? (signs[ci] > 0 ? '' : '-')
        : (signs[ci] > 0 ? ' + ' : ' - ');
      return `${prefix}${_fmtN(row0[ci])} \\cdot (${_fmtN(minorDets[ci])})`;
    }).join('');

    steps.push({
      description: T('Подставляем все три минора в формулу разложения','Substitute all three minors into the expansion formula','Alle drei Minoren in die Entwicklungsformel einsetzen'),
      formula: `\\det(A) = ${termsLatex}`,
      isFinal: false,
    });

    // Шаг 5: итог
    const contribs = [0, 1, 2].map(ci => signs[ci] * row0[ci] * minorDets[ci]);
    const det      = contribs.reduce((s, v) => s + v, 0);

    const sumLatex = contribs.map((v, i) => {
      const abs    = Math.abs(v);
      const prefix = i === 0 ? (v < 0 ? '-' : '') : (v < 0 ? ' - ' : ' + ');
      return `${prefix}${_fmtN(abs)}`;
    }).join('');

    steps.push({
      description: T('Складываем слагаемые','Sum the terms','Summanden addieren'),
      formula: `\\det(A) = ${sumLatex} = ${_fmtN(det)}`,
      isFinal: true,
    });

    return { steps, det };
  }

  function _detNxN(arr) {
    const n   = arr.length;
    const det = math.det(math.matrix(arr));
    return {
      steps: [
        {
          description: T(`Матрица ${n}×${n}: определитель через LU-разложение (math.js)`,`${n}×${n} matrix: determinant via LU-decomposition (math.js)`,`${n}×${n}-Matrix: Determinante via LU-Zerlegung (math.js)`),
          formula: `\\det(A) = \\det(L) \\cdot \\det(U)`,
          isFinal: false,
        },
        {
          description: T('Результат','Result','Ergebnis'),
          formula: `\\det(A) = ${_fmtN(det)}`,
          isFinal: true,
        },
      ],
      det,
    };
  }

  function _detSteps(arr) {
    const n = arr.length;
    if (n !== arr[0].length)
      throw new Error(T('Определитель определён только для квадратных матриц.','Determinant is only defined for square matrices.','Die Determinante ist nur für quadratische Matrizen definiert.'));
    if (n === 2) return _det2x2(arr);
    if (n === 3) return _det3x3(arr);
    return _detNxN(arr);
  }

  // ── Обратная матрица ───────────────────────────────────────────────────

  function _inv2x2(arr) {
    const [[a, b], [c, d]] = arr;
    const steps = [];

    const { steps: dSteps, det } = _det2x2(arr);
    dSteps.forEach(s => { s.isFinal = false; });
    steps.push(...dSteps);

    if (Math.abs(det) < 1e-12) {
      steps.push({
        description: T('det(A) = 0 — матрица вырождена, обратная не существует','det(A) = 0 — singular matrix, inverse does not exist','det(A) = 0 — singuläre Matrix, Inverse existiert nicht'),
        formula: `\\det(A) = 0 \\Rightarrow A^{-1} \\text{ не определена}`,
        isFinal: true,
      });
      return steps;
    }

    steps.push({
      description: T(`det(A) = ${_fmtN(det)} ≠ 0 → матрица обратима`,`det(A) = ${_fmtN(det)} ≠ 0 → matrix is invertible`,`det(A) = ${_fmtN(det)} ≠ 0 → Matrix ist invertierbar`),
      formula: `A^{-1} = \\frac{1}{\\det A} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}`,
      isFinal: false,
    });

    steps.push({
      description: T('Переставляем главную диагональ, меняем знаки у побочной','Swap main diagonal, negate the off-diagonal elements','Hauptdiagonale tauschen, Nebendiagonale negieren'),
      formula:
        `A^{-1} = \\frac{1}{${_fmtN(det)}} ` +
        `\\begin{pmatrix} ${_fmtN(d)} & ${_fmtN(-b)} \\\\ ${_fmtN(-c)} & ${_fmtN(a)} \\end{pmatrix}`,
      isFinal: false,
    });

    const invArr = [
      [ d / det, -b / det],
      [-c / det,  a / det],
    ];
    steps.push({
      description: T('Делим каждый элемент на det(A) — итоговая обратная матрица','Divide each element by det(A) — the resulting inverse matrix','Jeden Eintrag durch det(A) dividieren — endgültige inverse Matrix'),
      formula: `A^{-1} = ${_matLatex(invArr)}`,
      isFinal: false,
    });

    const prod = math.multiply(math.matrix(arr), math.matrix(invArr)).toArray();
    steps.push({
      description: T('Проверка: A · A⁻¹ = I₂','Verification: A · A⁻¹ = I₂','Probe: A · A⁻¹ = I₂'),
      formula: `A \\cdot A^{-1} = ${_matLatex(prod)} \\approx I_2 \\checkmark`,
      isFinal: true,
    });

    return steps;
  }

  function _inv3x3(arr) {
    const steps = [];

    const { steps: dSteps, det } = _det3x3(arr);
    dSteps.forEach(s => { s.isFinal = false; });
    steps.push(...dSteps);

    if (Math.abs(det) < 1e-12) {
      steps.push({
        description: T('det(A) = 0 — матрица вырождена','det(A) = 0 — singular matrix','det(A) = 0 — singuläre Matrix'),
        formula: `A^{-1} \\text{ не существует}`,
        isFinal: true,
      });
      return steps;
    }

    steps.push({
      description: T(`det(A) = ${_fmtN(det)} ≠ 0 → матрица обратима`,`det(A) = ${_fmtN(det)} ≠ 0 → matrix is invertible`,`det(A) = ${_fmtN(det)} ≠ 0 → Matrix ist invertierbar`),
      formula: `\\text{Метод: } A^{-1} = \\frac{1}{\\det A} \\cdot \\operatorname{adj}(A)`,
      isFinal: false,
    });

    steps.push({
      description: T('Строим матрицу кофакторов: C_{ij} = (−1)^{i+j} · det(M_{ij})','Build cofactor matrix: C_{ij} = (−1)^{i+j} · det(M_{ij})','Kofaktorenmatrix aufbauen: C_{ij} = (−1)^{i+j} · det(M_{ij})'),
      formula: `C_{ij} = (-1)^{i+j} \\cdot \\det(M_{ij})`,
      isFinal: false,
    });

    const cofExpr = arr.map((_, i) =>
      arr[0].map((__, j) => {
        const m = _sub(arr, i, j);
        const [[p, q], [r, s]] = m;
        const sign = (i + j) % 2 === 0 ? '' : '-';
        return `${sign}\\begin{vmatrix}${_fmtN(p)}&${_fmtN(q)}\\\\${_fmtN(r)}&${_fmtN(s)}\\end{vmatrix}`;
      })
    );
    steps.push({
      description: T('Матрица кофакторов: 9 определителей 2×2 со знаками','Cofactor matrix: nine 2×2 determinants with signs','Kofaktorenmatrix: neun 2×2-Determinanten mit Vorzeichen'),
      formula: _exprMat(cofExpr),
      isFinal: false,
    });

    const cofactors = arr.map((_, i) =>
      arr[0].map((__, j) => {
        const [[p, q], [r, s]] = _sub(arr, i, j);
        return ((i + j) % 2 === 0 ? 1 : -1) * (p * s - q * r);
      })
    );
    steps.push({
      description: T('Матрица кофакторов C (числовые значения)','Cofactor matrix C (numerical values)','Kofaktorenmatrix C (numerische Werte)'),
      formula: `C = ${_matLatex(cofactors)}`,
      isFinal: false,
    });

    const adj = cofactors[0].map((_, ci) => cofactors.map(row => row[ci]));
    steps.push({
      description: T('Присоединённая матрица adj(A) = Cᵀ — транспонируем матрицу кофакторов','Adjugate matrix adj(A) = Cᵀ — transpose the cofactor matrix','Adjungierte Matrix adj(A) = Cᵀ — Kofaktorenmatrix transponieren'),
      formula: `\\operatorname{adj}(A) = C^T = ${_matLatex(adj)}`,
      isFinal: false,
    });

    steps.push({
      description: T(`Делим adj(A) на det(A) = ${_fmtN(det)}`,`Divide adj(A) by det(A) = ${_fmtN(det)}`,`adj(A) durch det(A) = ${_fmtN(det)} dividieren`),
      formula: `A^{-1} = \\frac{1}{${_fmtN(det)}} \\cdot ${_matLatex(adj)}`,
      isFinal: false,
    });

    const invArr = adj.map(row => row.map(v => v / det));
    steps.push({
      description: T('Итоговая обратная матрица A⁻¹','Final inverse matrix A⁻¹','Endgültige inverse Matrix A⁻¹'),
      formula: `A^{-1} = ${_matLatex(invArr)}`,
      isFinal: false,
    });

    const prod = math.multiply(math.matrix(arr), math.matrix(invArr)).toArray();
    steps.push({
      description: T('Проверка: A · A⁻¹ = I₃','Verification: A · A⁻¹ = I₃','Probe: A · A⁻¹ = I₃'),
      formula: `A \\cdot A^{-1} = ${_matLatex(prod)} \\approx I_3 \\checkmark`,
      isFinal: true,
    });

    return steps;
  }

  function _invNxN(arr) {
    const n   = arr.length;
    const mat = math.matrix(arr);
    const det = math.det(mat);
    const steps = [];

    steps.push({
      description: T(`Матрица ${n}×${n}: метод Гаусса-Жордана (math.js)`,`${n}×${n} matrix: Gauss-Jordan method (math.js)`,`${n}×${n}-Matrix: Gauß-Jordan-Methode (math.js)`),
      formula: `[A \\mid I] \\xrightarrow{\\text{Гаусс-Жордан}} [I \\mid A^{-1}]`,
      isFinal: false,
    });

    if (Math.abs(det) < 1e-12) {
      steps.push({
        description: T('det(A) = 0 — матрица вырождена','det(A) = 0 — singular matrix','det(A) = 0 — singuläre Matrix'),
        formula: `A^{-1} \\text{ не существует}`,
        isFinal: true,
      });
      return steps;
    }

    steps.push({
      description: T(`det(A) = ${_fmtN(det)} ≠ 0`,`det(A) = ${_fmtN(det)} ≠ 0`,`det(A) = ${_fmtN(det)} ≠ 0`),
      formula: `\\det(A) = ${_fmtN(det)}`,
      isFinal: false,
    });

    const invArr = math.inv(mat).toArray();
    steps.push({
      description: T(`Обратная матрица ${n}×${n}`,`Inverse ${n}×${n} matrix`,`Inverse ${n}×${n}-Matrix`),
      formula: `A^{-1} = ${_matLatex(invArr)}`,
      isFinal: true,
    });

    return steps;
  }

  function _invSteps(arr) {
    const n = arr.length;
    if (n !== arr[0].length)
      throw new Error(T('Обратная матрица определена только для квадратных матриц.','Inverse matrix is only defined for square matrices.','Inverse Matrix ist nur für quadratische Matrizen definiert.'));
    if (n === 2) return _inv2x2(arr);
    if (n === 3) return _inv3x3(arr);
    return _invNxN(arr);
  }

  // ── Матричная арифметика ───────────────────────────────────────────────

  function _checkDims(A, B, op) {
    const [rA, cA, rB, cB] = [A.length, A[0].length, B.length, B[0].length];
    if ((op === '+' || op === '-') && (rA !== rB || cA !== cB))
      throw new Error(T(`Сложение/вычитание невозможно: A(${rA}×${cA}) и B(${rB}×${cB}) — размеры не совпадают.`,`Addition/subtraction impossible: A(${rA}×${cA}) and B(${rB}×${cB}) — dimensions mismatch.`,`Addition/Subtraktion unmöglich: A(${rA}×${cA}) und B(${rB}×${cB}) — Dimensionen stimmen nicht überein.`));
    if (op === '*' && cA !== rB)
      throw new Error(T(`Умножение невозможно: столбцов A = ${cA}, строк B = ${rB}.`,`Multiplication impossible: columns of A = ${cA}, rows of B = ${rB}. Required: columns A = rows B.`,`Multiplikation unmöglich: Spalten A = ${cA}, Zeilen B = ${rB}. Erforderlich: Spalten A = Zeilen B.`));
  }

  function _addSub(A, B, op) {
    const [r, c] = [A.length, A[0].length];
    const label  = op === '+' ? T('сложение','addition','Addition') : T('вычитание','subtraction','Subtraktion');
    const steps  = [];

    steps.push({
      description: T(`Проверяем совместимость: A(${r}×${c}) ${op} B(${r}×${c}) — допустимо`,`Check compatibility: A(${r}×${c}) ${op} B(${r}×${c}) — valid`,`Verträglichkeit prüfen: A(${r}×${c}) ${op} B(${r}×${c}) — gültig`),
      formula: `A, B \\in \\mathbb{R}^{${r}\\times${c}}`,
      isFinal: false,
    });
    steps.push({
      description: T('Правило: операция выполняется поэлементно','Rule: operation is performed element-wise','Regel: Operation elementweise durchführen'),
      formula: `(A ${op} B)_{ij} = a_{ij} ${op} b_{ij}`,
      isFinal: false,
    });

    const exprArr = A.map((row, i) =>
      row.map((a, j) => `${_fmtN(a)} ${op} ${_fmtN(B[i][j])}`)
    );
    steps.push({
      description: T(`Промежуточный вид (${label} поэлементно)`,`Intermediate form (element-wise ${label})`,`Zwischenansicht (elementweise ${label})`),
      formula: _exprMat(exprArr),
      isFinal: false,
    });

    const C = A.map((row, i) =>
      row.map((a, j) => (op === '+' ? a + B[i][j] : a - B[i][j]))
    );
    steps.push({
      description: T('Результат','Result','Ergebnis'),
      formula: _matLatex(C),
      isFinal: true,
    });

    return steps;
  }

  function _mul(A, B) {
    const [rA, cA, cB] = [A.length, A[0].length, B[0].length];
    const steps = [];

    steps.push({
      description: T(`Умножение матриц: A(${rA}×${cA}) · B(${cA}×${cB}) → C(${rA}×${cB})`,`Matrix multiplication: A(${rA}×${cA}) · B(${cA}×${cB}) → C(${rA}×${cB})`,`Matrixmultiplikation: A(${rA}×${cA}) · B(${cA}×${cB}) → C(${rA}×${cB})`),
      formula: `(AB)_{ij} = \\sum_{k=1}^{${cA}} a_{ik} \\cdot b_{kj}`,
      isFinal: false,
    });

    // Промежуточный шаг: показываем формулу для каждого элемента
    const exprArr = [];
    for (let i = 0; i < rA; i++) {
      const row = [];
      for (let j = 0; j < cB; j++) {
        const terms = A[i].map((a, k) => `${_fmtN(a)}\\cdot${_fmtN(B[k][j])}`).join('+');
        row.push(terms);
      }
      exprArr.push(row);
    }
    steps.push({
      description: T('Раскрываем скалярные произведения строк на столбцы','Expand dot products of rows and columns','Skalarprodukte von Zeilen und Spalten aufklappen'),
      formula: _exprMat(exprArr),
      isFinal: false,
    });

    const C = Array.from({ length: rA }, (_, i) =>
      Array.from({ length: cB }, (_, j) =>
        A[i].reduce((s, a, k) => s + a * B[k][j], 0)
      )
    );
    steps.push({
      description: T('Результат произведения матриц','Result of matrix multiplication','Ergebnis der Matrixmultiplikation'),
      formula: _matLatex(C),
      isFinal: true,
    });

    return steps;
  }

  // ── Транспонирование ──────────────────────────────────────────────────

  function _transpose(arr) {
    const [r, c] = [arr.length, arr[0].length];
    const steps  = [];
    steps.push({
      description: T(`Транспонирование матрицы ${r}×${c}: строки ↔ столбцы`,`Transposing ${r}×${c} matrix: rows ↔ columns`,`${r}×${c}-Matrix transponieren: Zeilen ↔ Spalten`),
      formula: `(A^T)_{ij} = a_{ji}`,
      isFinal: false,
    });
    const T = arr[0].map((_, ci) => arr.map(row => row[ci]));
    steps.push({
      description: T(`Результат — матрица ${c}×${r}`,`Result — ${c}×${r} matrix`,`Ergebnis — ${c}×${r}-Matrix`),
      formula: `A^T = ${_matLatex(T)}`,
      isFinal: true,
    });
    return steps;
  }

  // ── Информация о матрице (trace, rank, etc.) ──────────────────────────

  function _info(arr) {
    const [n, m] = [arr.length, arr[0].length];
    const isSquare = n === m;
    const steps = [
      {
        description: T(`Матрица ${n}×${m}`,`${n}×${m} matrix`,`${n}×${m}-Matrix`),
        formula: _matLatex(arr),
        isFinal: false,
      },
      {
        description: isSquare
          ? T(`Квадратная матрица ${n}×${n} — вычислим det и, при возможности, A⁻¹`,`Square ${n}×${n} matrix — compute det and, if possible, A⁻¹`,`Quadratische ${n}×${n}-Matrix — det und wenn möglich A⁻¹ berechnen`)
          : T(`Прямоугольная матрица ${n}×${m} — определитель не определён`,`Rectangular ${n}×${m} matrix — determinant not defined`,`Rechteckige ${n}×${m}-Matrix — Determinante nicht definiert`),
        formula: isSquare
          ? `\\det(A) \\text{ определён} \\Rightarrow \\exists \\, A^{-1}`
          : `\\det(A) \\text{ не определён для прямоугольной матрицы}`,
        isFinal: !isSquare,
      },
    ];

    if (!isSquare) return steps;

    const { steps: dSteps, det } = _detSteps(arr);
    dSteps.forEach(s => { s.isFinal = false; });
    steps.push(...dSteps);

    if (Math.abs(det) > 1e-12) {
      steps.push({
        description: T(`det(A) = ${_fmtN(det)} ≠ 0 → ищем обратную матрицу`,`det(A) = ${_fmtN(det)} ≠ 0 → find the inverse matrix`,`det(A) = ${_fmtN(det)} ≠ 0 → inverse Matrix suchen`),
        formula: `\\det(A) = ${_fmtN(det)} \\neq 0`,
        isFinal: false,
      });
      steps.push(..._invSteps(arr));
    } else {
      steps.push({
        description: T('det(A) = 0 — матрица вырождена, A⁻¹ не существует','det(A) = 0 — singular matrix, A⁻¹ does not exist','det(A) = 0 — singuläre Matrix, A⁻¹ existiert nicht'),
        formula: `\\det(A) = 0 \\Rightarrow A^{-1} \\text{ не определена}`,
        isFinal: true,
      });
    }

    return steps;
  }

  // ── Публичный process ─────────────────────────────────────────────────

  function process(str) {
    if (typeof math === 'undefined')
      throw new Error(T('Библиотека math.js не загружена.','Library math.js is not loaded.','Bibliothek math.js ist nicht geladen.'));

    const src = str.trim();

    // det(...)
    const dm = src.match(/^det\s*\((.+)\)$/is);
    if (dm) {
      const { arr } = _parseMatrix(dm[1].trim());
      return _detSteps(arr).steps ?? _detSteps(arr);
    }

    // inv(...)
    const im = src.match(/^inv\s*\((.+)\)$/is);
    if (im) {
      const { arr } = _parseMatrix(im[1].trim());
      return _invSteps(arr);
    }

    // transpose(...)
    const tm = src.match(/^transpose\s*\((.+)\)$/is);
    if (tm) {
      const { arr } = _parseMatrix(tm[1].trim());
      return _transpose(arr);
    }

    // [[A]] op [[B]]
    const arith = _splitArith(src);
    if (arith) {
      const { op, leftStr, rightStr } = arith;
      const A = _parseMatrix(leftStr).arr;
      const B = _parseMatrix(rightStr).arr;
      _checkDims(A, B, op);
      if (op === '+' || op === '-') return _addSub(A, B, op);
      if (op === '*')               return _mul(A, B);
    }

    // Просто матрица [[...]]
    if (src.startsWith('[')) {
      const { arr } = _parseMatrix(src);
      return _info(arr);
    }

    throw new Error(T(
      'Не удалось распознать матричное выражение. Используйте форматы: [[1,2],[3,4]], det([[…]]), inv([[…]]), [[A]]+[[B]].',
      'Could not parse matrix expression. Use: [[1,2],[3,4]], det([[…]]), inv([[…]]), [[A]]+[[B]].',
      'Matrixausdruck nicht erkennbar. Formate: [[1,2],[3,4]], det([[…]]), inv([[…]]), [[A]]+[[B]].'
    ));
  }

  return { process };
})();


// ═══════════════════════════════════════════════════════════════════════════
// Analyzer (производные, упрощение, факторизация, вычисления)
// ═══════════════════════════════════════════════════════════════════════════

const Analyzer = (() => {

  // ── Утилиты ─────────────────────────────────────────────────────────────

  function _requireMath() {
    if (typeof math === 'undefined')
      throw new Error(T('Библиотека math.js не загружена. Проверьте подключение CDN.','Library math.js is not loaded. Check CDN connection.','Bibliothek math.js nicht geladen. CDN-Verbindung prüfen.'));
  }

  function _toLaTeX(expr) {
    try { return math.parse(expr).toTex({ parenthesis: 'auto' }); }
    catch { return '\\text{' + String(expr).replace(/[_^{}\\]/g, ' ') + '}'; }
  }

  function _step(description, formulaStr, isFinal = false) {
    return { description, formula: _toLaTeX(formulaStr), isFinal };
  }

  function _stepRaw(description, latexStr, isFinal = false) {
    return { description, formula: latexStr, isFinal };
  }

  // ── Определение типа функции для интегрирования ───────────────────────

  function _integralTypeName(expr) {
    const e = expr.trim().toLowerCase();
    if (/^-?[\d.]+$/.test(e))                return T('Константа','Constant','Konstante');
    if (/^[a-z]$/.test(e))                    return T('Линейная (x¹)','Linear (x¹)','Linear (x¹)');
    if (/[a-z]\^[\d]+/.test(e) && !/[+\-]/.test(e)) return T('Степенная функция xⁿ','Power function xⁿ','Potenzfunktion xⁿ');
    if (e.includes('sin'))                     return T('Тригонометрическая (sin)','Trigonometric (sin)','Trigonometrisch (sin)');
    if (e.includes('cos'))                     return T('Тригонометрическая (cos)','Trigonometric (cos)','Trigonometrisch (cos)');
    if (e.includes('tan'))                     return T('Тригонометрическая (tan)','Trigonometric (tan)','Trigonometrisch (tan)');
    if (e.includes('exp') || /e\^/.test(e))    return T('Показательная (eˣ)','Exponential (eˣ)','Exponentialfunktion (eˣ)');
    if (e.includes('log') || e.includes('ln')) return T('Логарифмическая','Logarithmic','Logarithmisch');
    if (e.includes('sqrt'))                    return T('Степенная (√x = x^½)','Power (√x = x^½)','Potenz (√x = x^½)');
    if (e.includes('+') || e.includes('-'))    return T('Сумма / разность функций','Sum / difference of functions','Summe / Differenz von Funktionen');
    if (e.includes('*'))                       return T('Произведение функций','Product of functions','Produkt von Funktionen');
    if (e.includes('/'))                       return T('Частное функций','Quotient of functions','Quotient von Funktionen');
    return T('Общий вид','General form','Allgemeine Form');
  }

  function _integralFormula(expr, v) {
    const e = expr.trim().toLowerCase();
    // Степенная xⁿ
    const pm = expr.match(new RegExp(`^([a-zA-Z])\\^([-\\d.]+)$`));
    if (pm && pm[1] === v) {
      const n = parseFloat(pm[2]);
      if (n === -1) return `\\int x^{-1}\\,dx = \\ln|x| + C`;
      return `\\int x^{n}\\,dx = \\frac{x^{n+1}}{n+1} + C,\\quad n=${n}`;
    }
    if (e === v)       return `\\int x\\,dx = \\frac{x^2}{2} + C`;
    if (/^[\d.]+$/.test(e)) return `\\int c\\,dx = c \\cdot x + C`;
    if (e.includes('sin')) return `\\int \\sin(x)\\,dx = -\\cos(x) + C`;
    if (e.includes('cos')) return `\\int \\cos(x)\\,dx = \\sin(x) + C`;
    if (e.includes('exp')) return `\\int e^x\\,dx = e^x + C`;
    if (e.includes('log')) return `\\int \\ln(x)\\,dx = x\\ln(x) - x + C`;
    if (e.includes('sqrt')) return `\\int \\sqrt{x}\\,dx = \\frac{2}{3}x^{3/2} + C`;
    if (e.includes('+') || e.includes('-'))
      return `\\int [f(x) \\pm g(x)]\\,dx = \\int f(x)\\,dx \\pm \\int g(x)\\,dx`;
    return null;
  }

  // ── Расширенные шаги интегрирования ──────────────────────────────────

  function processIntegral(str) {
    _requireMath();
    const src = str.trim();
    const steps = [];

    // Определённый интеграл: integrate(expr, var, a, b)
    const dim = src.match(/^(?:integrate|int)\s*\(\s*(.+?)\s*,\s*([a-zA-Z])\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/i);
    if (dim) {
      const [, ep, vn, as_, bs] = dim;
      const a = parseFloat(as_), b = parseFloat(bs);

      steps.push(_stepRaw(T('Определённый интеграл','Definite integral','Bestimmtes Integral'),
        `\\int_{${a}}^{${b}} ${_toLaTeX(ep)} \\, d${vn}`));

      // Тип функции
      const typeName = _integralTypeName(ep);
      steps.push(_stepRaw(T(`Тип подынтегральной функции: ${typeName}`,`Type of integrand: ${typeName}`,`Typ des Integranden: ${typeName}`),
        `f(${vn}) = ${_toLaTeX(ep)}`));

      // Попытка аналитической первообразной
      let antideriv = null;
      try { antideriv = _integrateNode(math.parse(ep), vn); } catch {}

      if (antideriv) {
        let simpAD = antideriv;
        try { simpAD = math.simplify(antideriv).toString(); } catch {}

        steps.push(_stepRaw(T('Находим первообразную F(x)','Find the antiderivative F(x)','Stammfunktion F(x) bestimmen'),
          `F(${vn}) = ${_toLaTeX(simpAD)}`));

        steps.push(_stepRaw(T('Применяем формулу Ньютона–Лейбница','Apply the Newton–Leibniz formula','Newton-Leibniz-Formel anwenden'),
          `\\int_{a}^{b} f(x)\\,dx = F(b) - F(a) = F(${b}) - F(${a})`));

        let comp;
        try { comp = math.compile(simpAD); } catch {}
        if (comp) {
          let Fb, Fa;
          try { Fb = comp.evaluate({ [vn]: b }); } catch {}
          try { Fa = comp.evaluate({ [vn]: a }); } catch {}
          if (Fb !== undefined && Fa !== undefined) {
            const exact = Fb - Fa;
            steps.push(_stepRaw(T('Подставляем пределы','Substitute the limits','Grenzen einsetzen'),
              `F(${b}) - F(${a}) = ${+Fb.toFixed(8)} - (${+Fa.toFixed(8)}) = ${+exact.toFixed(8)}`));
            steps.push(_stepRaw(T('Ответ','Answer','Antwort'),
              `\\int_{${a}}^{${b}} ${_toLaTeX(ep)} \\, d${vn} = ${+exact.toFixed(8)}`, true));
            return steps;
          }
        }
      }

      // Fallback: метод Симпсона
      steps.push(_stepRaw(T('Аналитическая первообразная не найдена → используем метод Симпсона (1/3)','Analytical antiderivative not found → using Simpson rule (1/3)','Analytische Stammfunktion nicht gefunden → Simpson-Methode (1/3) verwenden'),
        `\\frac{h}{3}\\left[f(x_0)+4f(x_1)+2f(x_2)+\\cdots+f(x_n)\\right]`));

      let comp2;
      try { comp2 = math.compile(ep); } catch (e) { throw new Error(T('Ошибка компиляции: ','Compilation error: ','Kompilierungsfehler: ') + e.message); }
      const N = 1000, h = (b - a) / N;
      let sum = 0;
      try {
        sum += comp2.evaluate({ [vn]: a }) + comp2.evaluate({ [vn]: b });
        for (let i = 1; i < N; i++)
          sum += (i % 2 === 0 ? 2 : 4) * comp2.evaluate({ [vn]: a + i * h });
        sum *= h / 3;
      } catch (e) { throw new Error(T('Ошибка вычисления: ','Evaluation error: ','Auswertungsfehler: ') + e.message); }

      const pts = [a, (a + b) / 2, b].map(x => {
        try { return `f(${+x.toFixed(3)}) = ${+comp2.evaluate({ [vn]: x }).toFixed(6)}`; } catch { return ''; }
      }).filter(Boolean);
      steps.push(_stepRaw(T('Контрольные точки','Control points','Kontrollpunkte'), `\\text{${pts.join(',\\quad ')}}`));
      steps.push(_stepRaw(T('Результат (численный)','Result (numerical)','Ergebnis (numerisch)'),
        `\\int_{${a}}^{${b}} ${_toLaTeX(ep)} \\, d${vn} \\approx ${+sum.toFixed(10)}`, true));
      return steps;
    }

    // Неопределённый интеграл: integrate(expr, var)
    const iim = src.match(/^(?:integrate|int)\s*\(\s*(.+?)\s*,\s*([a-zA-Z])\s*\)$/i);
    if (iim) {
      const [, ep, vn] = iim;

      steps.push(_stepRaw(T('Неопределённый интеграл','Indefinite integral','Unbestimmtes Integral'),
        `\\int ${_toLaTeX(ep)} \\, d${vn}`));

      // Тип
      const typeName = _integralTypeName(ep);
      steps.push(_stepRaw(T(`Тип функции: ${typeName}`,`Function type: ${typeName}`,`Funktionstyp: ${typeName}`),
        `f(${vn}) = ${_toLaTeX(ep)}`));

      // Применяемая формула
      const formula = _integralFormula(ep, vn);
      if (formula) {
        steps.push(_stepRaw(T('Применяем табличную формулу интегрирования','Apply the standard integration formula','Standard-Integrationsformel anwenden'), formula));
      }

      // Аналитический результат
      let ad = null;
      try { ad = _integrateNode(math.parse(ep), vn); } catch {}
      if (ad) {
        let s = ad;
        try { s = math.simplify(ad).toString(); } catch {}
        steps.push(_step(T('Вычисляем первообразную','Compute the antiderivative','Stammfunktion berechnen'), s));

        // Проверка: (F(x))' должна совпасть с f(x)
        try {
          const derCheck = math.derivative(s, vn).toString();
          const simpCheck = math.simplify(derCheck).toString();
          const fSimp    = math.simplify(ep).toString();
          const match    = simpCheck === fSimp ? '\\checkmark' : '\\approx';
          steps.push(_stepRaw(T('Проверка: F\'(x) = f(x)?','Check: F\'(x) = f(x)?','Probe: F\'(x) = f(x)?'),
            `\\frac{d}{d${vn}}\\left(${_toLaTeX(s)}\\right) = ${_toLaTeX(simpCheck)} ${match} ${_toLaTeX(ep)}`));
        } catch {}

        steps.push(_stepRaw(T('Ответ','Answer','Antwort'),
          `\\int ${_toLaTeX(ep)} \\, d${vn} = ${_toLaTeX(s)} + C`, true));
      } else {
        steps.push(_stepRaw(T('Аналитическая первообразная не найдена для данного выражения','Analytical antiderivative not found for this expression','Analytische Stammfunktion für diesen Ausdruck nicht gefunden'),
          `\\int ${_toLaTeX(ep)} \\, d${vn} = F(${vn}) + C`, true));
      }
      return steps;
    }

    throw new Error(
      T('Формат: integrate(выражение, переменная) или integrate(выражение, переменная, a, b)','Format: integrate(expression, variable) or integrate(expression, variable, a, b)','Format: integrate(Ausdruck, Variable) oder integrate(Ausdruck, Variable, a, b)')
    );
  }

  // ── Подробные правила производной ────────────────────────────────────

  function _derivativeRuleName(expr) {
    try {
      const node = math.parse(expr);
      const t    = node.type;
      if (t === 'ConstantNode') return T('Производная константы: (C)\' = 0',"Derivative of a constant: (C)' = 0","Ableitung einer Konstante: (C)' = 0");
      if (t === 'SymbolNode')   return T('Производная переменной: (x)\' = 1',"Derivative of a variable: (x)' = 1","Ableitung einer Variable: (x)' = 1");
      if (t === 'OperatorNode') {
        if (node.op === '+' || node.op === '-') return T('Правило суммы/разности: (f ± g)\' = f\' ± g\'',"Sum/difference rule: (f ± g)' = f' ± g'","Summen-/Differenzregel: (f ± g)' = f' ± g'");
        if (node.op === '*') return T('Правило произведения: (u·v)\' = u\'·v + u·v\'',"Product rule: (u·v)' = u'·v + u·v'","Produktregel: (u·v)' = u'·v + u·v'");
        if (node.op === '/') return T('Правило частного: (u/v)\' = (u\'·v − u·v\') / v²',"Quotient rule: (u/v)' = (u'·v − u·v') / v²","Quotientenregel: (u/v)' = (u'·v − u·v') / v²");
        if (node.op === '^') {
          return node.args[1].type === 'ConstantNode'
            ? T("Правило степени: (x^n)' = n·x^{n-1}","Power rule: (x^n)' = n·x^{n-1}","Potenzregel: (x^n)' = n·x^{n-1}")
            : T('Правило степени с переменным показателем: (u^v)\' = e^{v·ln u}·(v\'·ln u + v·u\'/u)',"Power rule with variable exponent: (u^v)' = e^{v·ln u}·(v'·ln u + v·u'/u)","Potenzregel mit variablem Exponenten: (u^v)' = e^{v·ln u}·(v'·ln u + v·u'/u)");
        }
      }
      if (t === 'FunctionNode') {
        const map = {
          sin: '(\\sin x)\' = \\cos x',
          cos: '(\\cos x)\' = -\\sin x',
          tan: '(\\tan x)\' = 1/\\cos^2 x',
          exp: '(e^x)\' = e^x',
          log: '(\\ln x)\' = 1/x',
          sqrt: '(\\sqrt{x})\' = 1/(2\\sqrt{x})',
          abs: '(|x|)\' = x/|x|',
        };
        const f = map[node.name];
        return f ? T(`Табличная формула: ${f}`,`Standard formula: ${f}`,`Standardformel: ${f}`) : T(`Цепное правило с функцией ${node.name}(x)`,`Chain rule with function ${node.name}(x)`,`Kettenregel mit Funktion ${node.name}(x)`);
      }
    } catch {}
    return T('Применяем правила дифференцирования','Applying differentiation rules','Ableitungsregeln anwenden');
  }

  /**
   * Для произведений и частных — выдаём дополнительный шаг с подстановкой u, v.
   */
  function _extraDerivativeSteps(expr, steps) {
    try {
      const node = math.parse(expr);
      if (node.type !== 'OperatorNode') return;

      if (node.op === '*') {
        const [u, v] = node.args;
        const uStr = u.toString(), vStr = v.toString();
        let du, dv;
        try { du = math.derivative(uStr, 'x').toString(); } catch { return; }
        try { dv = math.derivative(vStr, 'x').toString(); } catch { return; }
        steps.push(_stepRaw(
          T('Обозначаем u и v, находим u\' и v\'',"Denote u and v, find u' and v'","u und v bezeichnen, u' und v' bestimmen"),
          `u = ${_toLaTeX(uStr)},\\quad v = ${_toLaTeX(vStr)}` +
          `\\quad\\Rightarrow\\quad u' = ${_toLaTeX(du)},\\quad v' = ${_toLaTeX(dv)}`
        ));
        steps.push(_stepRaw(
          T('Правило произведения: (u·v)\' = u\'·v + u·v\'',"Product rule: (u·v)' = u'·v + u·v'","Produktregel: (u·v)' = u'·v + u·v'"),
          `(u \\cdot v)' = (${_toLaTeX(du)}) \\cdot (${_toLaTeX(vStr)}) + (${_toLaTeX(uStr)}) \\cdot (${_toLaTeX(dv)})`
        ));
      }

      if (node.op === '/') {
        const [u, v] = node.args;
        const uStr = u.toString(), vStr = v.toString();
        let du, dv;
        try { du = math.derivative(uStr, 'x').toString(); } catch { return; }
        try { dv = math.derivative(vStr, 'x').toString(); } catch { return; }
        steps.push(_stepRaw(
          T('Обозначаем u и v, находим u\' и v\'',"Denote u and v, find u' and v'","u und v bezeichnen, u' und v' bestimmen"),
          `u = ${_toLaTeX(uStr)},\\quad v = ${_toLaTeX(vStr)}` +
          `\\quad\\Rightarrow\\quad u' = ${_toLaTeX(du)},\\quad v' = ${_toLaTeX(dv)}`
        ));
        steps.push(_stepRaw(
          T('Правило частного: (u/v)\' = (u\'·v − u·v\') / v²',"Quotient rule: (u/v)' = (u'·v − u·v') / v²","Quotientenregel: (u/v)' = (u'·v − u·v') / v²"),
          `\\left(\\frac{u}{v}\\right)' = \\frac{(${_toLaTeX(du)}) \\cdot (${_toLaTeX(vStr)}) - (${_toLaTeX(uStr)}) \\cdot (${_toLaTeX(dv)})}{(${_toLaTeX(vStr)})^2}`
        ));
      }
    } catch {}
  }

  // ── getDerivative ─────────────────────────────────────────────────────

  function getDerivative(expr) {
    _requireMath();
    const src = expr.trim();
    if (!src) throw new Error(T('Введите выражение для дифференцирования.','Enter an expression to differentiate.','Geben Sie einen Ausdruck zum Ableiten ein.'));
    const steps = [];

    steps.push(_step(T('Исходная функция f(x)','Original function f(x)','Ausgangsfunktion f(x)'), src));
    steps.push(_stepRaw(T('Нужно найти производную f\'(x) по переменной x','Find the derivative f\'(x) with respect to x','Ableitung f\'(x) nach x berechnen'),
      `f'(x) = \\frac{d}{dx}\\left(${_toLaTeX(src)}\\right)`));
    steps.push(_stepRaw(T('Определяем правило','Determine the rule','Regel bestimmen'), `\\text{${_derivativeRuleName(src)}}`));

    // Дополнительные шаги для произведений и частных
    _extraDerivativeSteps(src, steps);

    let derivStr;
    try { derivStr = math.derivative(src, 'x').toString(); }
    catch (e) { throw new Error(T('Не удалось взять производную: ','Could not compute derivative: ','Ableitung konnte nicht berechnet werden: ') + e.message); }
    steps.push(_step(T('Применяем правило, получаем','Apply the rule, we get','Regel anwenden, wir erhalten'), derivStr));

    let simpStr = derivStr;
    try { simpStr = math.simplify(derivStr).toString(); } catch {}
    if (simpStr !== derivStr) steps.push(_step(T('Приводим подобные слагаемые','Simplify like terms','Gleiche Terme zusammenfassen'), simpStr));

    try {
      const s = { x: 1 };
      steps.push(_stepRaw(T('Контрольная точка x = 1','Control point x = 1','Kontrollpunkt x = 1'),
        `f(1) = ${+math.evaluate(src, s).toFixed(6)}, \\quad f'(1) = ${+math.evaluate(simpStr, s).toFixed(6)}`));
    } catch {}

    steps.push(_step(T('Ответ: f\'(x) =','Answer: f\'(x) =','Antwort: f\'(x) ='), simpStr));
    steps[steps.length - 1].isFinal = true;
    return steps;
  }

  // ── simplify ──────────────────────────────────────────────────────────

  function simplify(expr) {
    _requireMath();
    const src = expr.trim();
    if (!src) throw new Error(T('Введите выражение для упрощения.','Enter an expression to simplify.','Geben Sie einen Ausdruck zum Vereinfachen ein.'));
    const steps = [];
    steps.push(_step(T('Исходное выражение','Original expression','Ausgangsausdruck'), src));

    try {
      const val = math.evaluate(src);
      if (typeof val === 'number' && isFinite(val)) {
        const r = +val.toFixed(10).replace(/\.?0+$/, '');
        steps.push(_stepRaw(T('Вычисляем напрямую','Evaluate directly','Direkt auswerten'), `= ${r}`));
        steps.push(_stepRaw(T('Ответ','Answer','Antwort'), String(r), true));
        return steps;
      }
    } catch {}

    try {
      const vars = new Set();
      math.parse(src).traverse(n => { if (n.type === 'SymbolNode') vars.add(n.name); });
      const list = [...vars].filter(v => v !== 'e' && v !== 'pi').join(', ');
      if (list) steps.push(_stepRaw(T('Переменные','Variables','Variablen'), `\\text{Нашли: } ${list}`));
    } catch {}

    let cur = src;
    for (const { rules, label } of [
      { rules: [],                                    label: T('Раскрываем скобки и приводим подобные члены','Expand brackets and collect like terms','Klammern auflösen und gleiche Terme sammeln') },
      { rules: ['n/n -> 1'],                          label: T('Сокращаем дроби','Reduce fractions','Brüche kürzen') },
      { rules: ['n^1 -> n', 'n*1 -> n', '0+n -> n'], label: T('Убираем тривиальные множители','Remove trivial factors','Triviale Faktoren entfernen') },
    ]) {
      try {
        const res = rules.length ? math.simplify(cur, rules).toString() : math.simplify(cur).toString();
        if (res !== cur) { steps.push(_step(label, res)); cur = res; }
      } catch {}
    }

    if (cur === src) steps.push(_stepRaw(T('Уже в простейшем виде','Already in simplest form','Bereits in einfachster Form'), _toLaTeX(src)));
    steps.push(_step(T('Упрощённый результат','Simplified result','Vereinfachtes Ergebnis'), cur));
    steps[steps.length - 1].isFinal = true;
    return steps;
  }

  // ── factorize ─────────────────────────────────────────────────────────

  function factorize(expr) {
    _requireMath();
    const src = expr.trim();
    if (!src) throw new Error(T('Введите выражение для разложения.','Enter an expression to factorize.','Geben Sie einen Ausdruck zur Faktorisierung ein.'));
    const steps = [];
    steps.push(_step(T('Исходное выражение','Original expression','Ausgangsausdruck'), src));

    let simplified = src;
    try { simplified = math.simplify(src).toString(); } catch {}
    if (simplified !== src) steps.push(_step(T('Приводим подобные члены','Collect like terms','Gleiche Terme sammeln'), simplified));

    let rational = simplified;
    try { rational = math.rationalize(src).toString(); }
    catch (e) { throw new Error(T('Не удалось разложить: ','Could not factorize: ','Faktorisierung fehlgeschlagen: ') + e.message); }
    steps.push(_step(T('Приводим к форме P(x) через math.rationalize()','Bring to polynomial form P(x) via math.rationalize()','Polynomform P(x) über math.rationalize() berechnen'), rational));

    try {
      const poly   = math.rationalize(src, {}, true);
      const coeffs = poly.coefficients;
      if (Array.isArray(coeffs) && coeffs.length > 1) {
        const deg  = coeffs.length - 1;
        const cStr = coeffs.map((c, i) => `a_{${i}} = ${+c.toFixed(6)}`).join(', \\;');
        steps.push(_stepRaw(T(`Степень ${deg}, коэффициенты`,`Degree ${deg}, coefficients`,`Grad ${deg}, Koeffizienten`), `\\text{deg}=${deg},\\quad ${cStr}`));
        const ints = coeffs.filter(c => Number.isInteger(+c.toFixed(6)));
        if (ints.length === coeffs.length) {
          const abs = ints.map(c => Math.abs(Math.round(c)));
          const g   = abs.reduce((a, b) => { let aa=a,bb=b; while(bb){[aa,bb]=[bb,aa%bb];} return aa; }, abs[0]);
          if (g > 1) steps.push(_stepRaw(T(`НОД = ${g} — выносим за скобку`,`GCD = ${g} — factor out`,`GGT = ${g} — ausklammern`),
            `${g}\\cdot\\left(${_toLaTeX(math.simplify(`(${rational})/${g}`).toString())}\\right)`));
        }
      }
    } catch {}

    try {
      const s = { x: 3 };
      const v1 = +math.evaluate(src,      s).toFixed(8);
      const v2 = +math.evaluate(rational, s).toFixed(8);
      steps.push(_stepRaw(T('Проверка при x = 3','Check at x = 3','Probe bei x = 3'),
        `${v1} \\; vs \\; ${v2} \\;${Math.abs(v1-v2)<1e-6 ? '\\checkmark' : '\\times'}`));
    } catch {}

    steps.push(_step(T('Канонический вид','Canonical form','Kanonische Form'), rational));
    steps[steps.length - 1].isFinal = true;
    return steps;
  }

  // ── processMatrix — делегирует в MatrixAnalyzer ───────────────────────

  function processMatrix(str) {
    return MatrixAnalyzer.process(str);
  }

  // ── processCalculus ───────────────────────────────────────────────────

  function processCalculus(str) {
    _requireMath();
    const src = str.trim();
    if (!src) throw new Error(T('Введите выражение.','Enter an expression.','Geben Sie einen Ausdruck ein.'));

    // Переадресуем интегралы в processIntegral для расширенных шагов
    if (/^(?:integrate|int)\s*\(/i.test(src)) {
      return processIntegral(src);
    }

    // derivative(expr, var)
    const dm = src.match(/^derivative\s*\(\s*(.+?)\s*,\s*([a-zA-Z])\s*\)$/i);
    if (dm) {
      const [, ep, vn] = dm;
      const steps = [];
      steps.push(_stepRaw(T(`Производная по ${vn}`,`Derivative with respect to ${vn}`,`Ableitung nach ${vn}`),
        `\\frac{d}{d${vn}}\\left(${_toLaTeX(ep)}\\right)`));
      steps.push(_stepRaw(T('Правило','Rule','Regel'), `\\text{${_derivativeRuleName(ep)}}`));

      // Подробные шаги для произведений / частных
      _extraDerivativeSteps(ep, steps);

      let d;
      try { d = math.derivative(ep, vn).toString(); }
      catch (e) { throw new Error(T('Не удалось взять производную: ','Could not compute derivative: ','Ableitung konnte nicht berechnet werden: ') + e.message); }
      steps.push(_step(T('Производная','Derivative','Ableitung'), d));
      let s = d;
      try { s = math.simplify(d).toString(); } catch {}
      if (s !== d) steps.push(_step(T('Упрощаем','Simplify','Vereinfachen'), s));
      try {
        const scope = { [vn]: 1 };
        steps.push(_stepRaw(T(`Проверка при ${vn}=1`,`Check at ${vn}=1`,`Probe bei ${vn}=1`),
          `f(1)=${+math.evaluate(ep,scope).toFixed(6)},\\; f'(1)=${+math.evaluate(s,scope).toFixed(6)}`));
      } catch {}
      steps.push(_stepRaw(T('Ответ','Answer','Antwort'),
        `\\frac{d}{d${vn}}\\left(${_toLaTeX(ep)}\\right) = ${_toLaTeX(s)}`, true));
      return steps;
    }

    // log(x) / log(x, base)
    const lm = src.match(/^log\s*\(\s*(.+?)\s*(?:,\s*(.+?))?\s*\)$/i);
    if (lm) {
      const [, argS, baseS] = lm;
      const base  = baseS ? baseS.trim() : 'e';
      const isNat = !baseS || base === 'e';
      const bl    = isNat ? 'e \\approx 2.71828' : base;
      const steps = [];
      steps.push(_stepRaw(T('Логарифм','Logarithm','Logarithmus'), `\\log_{${bl}}\\left(${_toLaTeX(argS)}\\right)`));
      steps.push(_stepRaw(
        isNat ? T('Натуральный логарифм','Natural logarithm','Natürlicher Logarithmus') : T('Замена основания','Change of base','Basiswechsel'),
        isNat ? `\\ln x = \\log_e x` : `\\log_b x = \\frac{\\ln x}{\\ln b}`
      ));
      let av;
      try { av = math.evaluate(argS); } catch (e) { throw new Error(T('Ошибка аргумента: ','Argument error: ','Argumentfehler: ') + e.message); }
      if (typeof av === 'number') {
        if (av <= 0) throw new Error(T('Аргумент должен быть > 0.','Argument must be > 0.','Argument muss > 0 sein.'));
        let res;
        if (isNat) {
          res = Math.log(av);
          steps.push(_stepRaw(T('Вычисляем','Evaluate','Auswerten'), `\\ln(${av}) = ${+res.toFixed(10)}`));
        } else {
          let bv;
          try { bv = math.evaluate(base); } catch { throw new Error(T('Ошибка основания.','Base error.','Basisfehler.')); }
          if (bv <= 0 || bv === 1) throw new Error(T('Основание должно быть > 0 и ≠ 1.','Base must be > 0 and ≠ 1.','Basis muss > 0 und ≠ 1 sein.'));
          res = Math.log(av) / Math.log(bv);
          steps.push(_stepRaw(T('Подставляем','Substitute','Einsetzen'),
            `\\frac{\\ln ${av}}{\\ln ${bv}} = \\frac{${+Math.log(av).toFixed(6)}}{${+Math.log(bv).toFixed(6)}}`));
        }
        try {
          const bv2 = isNat ? Math.E : math.evaluate(base);
          const chk = Math.pow(bv2, res);
          steps.push(_stepRaw(T('Проверка','Verification','Probe'),
            `${isNat ? 'e' : base}^{${+res.toFixed(6)}} = ${+chk.toFixed(6)} ${Math.abs(chk-av)<1e-6 ? '\\checkmark' : '\\approx '+av}`));
        } catch {}
        steps.push(_stepRaw(T('Ответ','Answer','Antwort'), `\\log_{${bl}}(${av}) = ${+res.toFixed(10)}`, true));
      } else {
        try {
          const simp = math.simplify(baseS ? `log(${argS},${base})` : `log(${argS})`).toString();
          steps.push(_step(T('Упрощаем','Simplify','Vereinfachen'), simp));
          steps[steps.length-1].isFinal = true;
        } catch {
          steps.push(_stepRaw(T('Результат','Result','Ergebnis'), `\\log_{${bl}}\\left(${_toLaTeX(argS)}\\right)`, true));
        }
      }
      return steps;
    }

    // simplify(expr)
    const sm = src.match(/^simplify\s*\(\s*(.+)\s*\)$/i);
    if (sm) return simplify(sm[1]);

    // Fallback
    const steps = [];
    steps.push(_step(T('Исходное выражение','Original expression','Ausgangsausdruck'), src));
    try {
      const res = math.evaluate(src);
      if (typeof res === 'number' || typeof res === 'boolean') {
        const r = typeof res === 'number' ? +res.toFixed(10).replace(/\.?0+$/, '') : res;
        steps.push(_stepRaw(T('Вычисляем','Evaluate','Auswerten'), `= ${r}`, true));
      } else if (res && typeof res.toArray === 'function') {
        const rows = res.toArray().map(r => r.map(v => String(+Number(v).toFixed(6))).join(' & ')).join(' \\\\ ');
        steps.push(_stepRaw(T('Результат (матрица)','Result (matrix)','Ergebnis (Matrix)'), `\\begin{pmatrix}${rows}\\end{pmatrix}`, true));
      } else {
        steps.push(_step(T('Результат','Result','Ergebnis'), String(res)));
        steps[steps.length-1].isFinal = true;
      }
    } catch (e) {
      try {
        steps.push(_step(T('Упрощённый вид','Simplified form','Vereinfachte Form'), math.simplify(src).toString()));
        steps[steps.length-1].isFinal = true;
      } catch {
        throw new Error(T('Не удалось вычислить: ','Could not evaluate: ','Auswertung fehlgeschlagen: ') + e.message);
      }
    }
    return steps;
  }

  // ── Эвристический интегратор мономов ────────────────────────────────

  function _integrateNode(node, v) {
    const t = node.type;
    if (t === 'ConstantNode')
      return node.value === 0 ? '0' : `${node.value}*${v}`;
    if (t === 'SymbolNode')
      return node.name === v ? `(${v}^2)/2` : `${node.name}*${v}`;
    if (t === 'OperatorNode' && (node.op === '+' || node.op === '-')) {
      const l = _integrateNode(node.args[0], v);
      const r = _integrateNode(node.args[1], v);
      return (l && r) ? `(${l})${node.op}(${r})` : null;
    }
    if (t === 'OperatorNode' && node.op === '*') {
      const [a, b] = node.args;
      if (a.type === 'ConstantNode') { const i = _integrateNode(b, v); return i ? `${a.value}*(${i})` : null; }
      if (b.type === 'ConstantNode') { const i = _integrateNode(a, v); return i ? `${b.value}*(${i})` : null; }
    }
    if (t === 'OperatorNode' && node.op === '/') {
      const [num, den] = node.args;
      if (num.type==='ConstantNode' && num.value===1 && den.type==='SymbolNode' && den.name===v)
        return `log(abs(${v}))`;
    }
    if (t === 'OperatorNode' && node.op === '^') {
      const [base, exp] = node.args;
      if (base.type==='SymbolNode' && base.name===v && exp.type==='ConstantNode') {
        const n = exp.value;
        return n===-1 ? `log(abs(${v}))` : `(${v}^${n+1})/${n+1}`;
      }
      // Экспонента e^x
      if (base.type==='SymbolNode' && base.name==='e' && exp.type==='SymbolNode' && exp.name===v)
        return `exp(${v})`;
    }
    if (t === 'FunctionNode' && node.args.length===1
      && node.args[0].type==='SymbolNode' && node.args[0].name===v) {
      const fn = node.name;
      if (fn==='sin')  return `-cos(${v})`;
      if (fn==='cos')  return `sin(${v})`;
      if (fn==='exp')  return `exp(${v})`;
      if (fn==='log')  return `${v}*log(${v})-${v}`;
      if (fn==='sqrt') return `(2/3)*${v}^(3/2)`;
      if (fn==='tan')  return `-log(abs(cos(${v})))`;
    }
    return null;
  }

  // ── Public API ────────────────────────────────────────────────────────

  return {
    getDerivative,
    simplify,
    factorize,
    processMatrix,
    processCalculus,
    processIntegral,
  };
})();

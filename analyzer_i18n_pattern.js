/**
 * analyzer_i18n_pattern.js — Reckoner Elite
 * ──────────────────────────────────────────────────────────────────────────
 * ОБРАЗЕЦ рефакторинга analyzer.js под ключевой API T(key, params?).
 *
 * Показывает:
 *   1. Обновлённые _step / _stepRaw / _stepT (новый хелпер).
 *   2. Пример замены T(ru, en, de) → T('key') в MatrixAnalyzer._det2x2.
 *   3. Пример замены в Analyzer.getDerivative.
 *   4. Пример замены для параметризованных строк (_det3x3, _inv2x2).
 *
 * КАК ПРИМЕНЯТЬ:
 *   Откройте analyzer.js и замените каждый вызов T('Строка', '...', '...')
 *   на T('соответствующий_ключ', { параметры? }).
 *   Все ключи перечислены в translations.js.
 * ──────────────────────────────────────────────────────────────────────────
 */


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 1 — Обновлённые хелперы внутри Analyzer (замените существующие)
// ═══════════════════════════════════════════════════════════════════════════

// Внутри IIFE Analyzer (и MatrixAnalyzer) добавьте _stepT:

/**
 * Создаёт шаг, где описание берётся из TRANSLATIONS по ключу.
 * formula передаётся через _toLaTeX (как в _step).
 *
 * @param {string} key     Ключ из TRANSLATIONS
 * @param {string} formulaStr  Строка-формула (будет прогнана через _toLaTeX)
 * @param {Object} [params]    Параметры подстановки для T()
 * @param {boolean} [isFinal]
 */
function _stepT(key, formulaStr, params, isFinal = false) {
  return {
    description: T(key, params),
    formula:     _toLaTeX(formulaStr),
    isFinal,
  };
}

/**
 * Создаёт шаг с сырым LaTeX (как в _stepRaw), но описание — из TRANSLATIONS.
 */
function _stepRawT(key, latexStr, params, isFinal = false) {
  return {
    description: T(key, params),
    formula:     latexStr,
    isFinal,
  };
}


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 2 — MatrixAnalyzer._det2x2 (до и после)
// ═══════════════════════════════════════════════════════════════════════════

// ── ДО (встроенные строки) ─────────────────────────────────────────────────

function _det2x2_BEFORE(arr) {
  const [[a, b], [c, d]] = arr;
  const det = a * d - b * c;
  const steps = [];

  steps.push({
    description: T('Формула определителя матрицы 2×2','2×2 matrix determinant formula','Formel für die 2×2-Determinante'),
    formula: `\\det(A) = a \\cdot d - b \\cdot c`,
    isFinal: false,
  });

  steps.push({
    description: T('Подставляем элементы','Substitute elements','Elemente einsetzen'),
    formula: `\\det(A) = (${_fmtN(a)}) \\cdot (${_fmtN(d)}) - (${_fmtN(b)}) \\cdot (${_fmtN(c)})`,
    isFinal: false,
  });

  // ... (остальные шаги аналогично)
  return { steps, det };
}

// ── ПОСЛЕ (ключи из TRANSLATIONS) ──────────────────────────────────────────

function _det2x2(arr) {
  const [[a, b], [c, d]] = arr;
  const ad  = a * d;
  const bc  = b * c;
  const det = ad - bc;
  const steps = [];

  // Ключ: 'det_formula_2x2' — нет параметров
  steps.push(_stepRawT('det_formula_2x2',
    `\\det(A) = a \\cdot d - b \\cdot c`
  ));

  // Ключ: 'det_substitute_elements' — нет параметров
  steps.push(_stepRawT('det_substitute_elements',
    `\\det(A) = (${_fmtN(a)}) \\cdot (${_fmtN(d)}) - (${_fmtN(b)}) \\cdot (${_fmtN(c)})`
  ));

  if (!Number.isInteger(ad) || !Number.isInteger(bc)) {
    // Ключ: 'det_compute_products'
    steps.push(_stepRawT('det_compute_products',
      `= ${_fmtN(ad)} - (${_fmtN(bc)})`
    ));
  }

  // Ключ: 'result'
  steps.push(_stepRawT('result',
    `\\det(A) = ${_fmtN(det)}`,
    undefined, /* params */
    true       /* isFinal */
  ));

  return { steps, det };
}


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 3 — MatrixAnalyzer._det3x3 (параметризованные ключи)
// ═══════════════════════════════════════════════════════════════════════════

function _det3x3_EXAMPLE_STEPS(arr) {
  const steps = [];

  // Параметров нет
  steps.push(_stepRawT('det_original_3x3', `A = ${_matLatex(arr)}`));
  steps.push(_stepRawT('det_laplace_expansion',
    `\\det(A) = a_{11}\\cdot M_{11} - a_{12}\\cdot M_{12} + a_{13}\\cdot M_{13}`
  ));
  steps.push(_stepRawT('det_cofactor_signs',
    `\\text{${T('det_cofactor_signs')}}`  // текст знаков берём из TRANSLATIONS
  ));

  // Параметризованный ключ — { col: 1|2|3 }
  [0, 1, 2].forEach((ci) => {
    steps.push(_stepRawT(
      'det_minor_step',
      `M_{1${ci+1}} = \\cdots`,
      { col: ci + 1 }   // ← параметр подстановки
    ));
  });

  steps.push(_stepRawT('det_substitute_minors', `\\det(A) = \\cdots`));
  steps.push(_stepRawT('det_sum_terms', `\\det(A) = \\cdots`, undefined, true));

  return steps;
}


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 4 — MatrixAnalyzer._inv2x2 (параметризованный ключ inv_invertible)
// ═══════════════════════════════════════════════════════════════════════════

function _inv2x2_EXAMPLE(arr) {
  const [[a, b], [c, d]] = arr;
  const det = a * d - b * c;
  const steps = [];

  // Шаги определителя встраиваем как раньше...
  const { steps: dSteps } = _det2x2(arr);
  dSteps.forEach(s => { s.isFinal = false; });
  steps.push(...dSteps);

  if (Math.abs(det) < 1e-12) {
    steps.push(_stepRawT(
      'inv_singular_no_inv',
      `\\det(A) = 0 \\Rightarrow A^{-1} \\text{ ${T('inv_singular_no_inv')}}`,
      undefined, true
    ));
    return steps;
  }

  // Параметризованный ключ: { det: _fmtN(det) }
  steps.push(_stepRawT(
    'inv_invertible',
    `A^{-1} = \\frac{1}{\\det A} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}`,
    { det: _fmtN(det) }
  ));

  steps.push(_stepRawT('inv_swap_diagonal',
    `A^{-1} = \\frac{1}{${_fmtN(det)}} \\begin{pmatrix} ${_fmtN(d)} & ${_fmtN(-b)} \\\\ ${_fmtN(-c)} & ${_fmtN(a)} \\end{pmatrix}`
  ));

  const invArr = [[d / det, -b / det], [-c / det, a / det]];
  steps.push(_stepRawT('inv_divide_by_det', `A^{-1} = ${_matLatex(invArr)}`));
  steps.push(_stepRawT('inv_verify_i2',
    `A \\cdot A^{-1} \\approx I_2 \\checkmark`,
    undefined, true
  ));

  return steps;
}


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 5 — Analyzer.getDerivative (до и после)
// ═══════════════════════════════════════════════════════════════════════════

// ── ПОСЛЕ ────────────────────────────────────────────────────────────────

function getDerivative_AFTER(expr) {
  _requireMath();
  const src = expr.trim();
  if (!src) throw new Error(T('derivative_enter'));
  const steps = [];

  // Описания берём из TRANSLATIONS
  steps.push(_stepT('derivative_original_fn', src));
  steps.push(_stepRawT('derivative_find',
    `f'(x) = \\frac{d}{dx}\\left(${_toLaTeX(src)}\\right)`
  ));
  steps.push(_stepRawT('derivative_determine_rule',
    `\\text{${_derivativeRuleName(src)}}`
  ));

  _extraDerivativeSteps(src, steps);

  let derivStr;
  try { derivStr = math.derivative(src, 'x').toString(); }
  catch (e) { throw new Error(T('derivative_could_not') + e.message); }

  steps.push(_stepT('derivative_apply_rule', derivStr));

  let simpStr = derivStr;
  try { simpStr = math.simplify(derivStr).toString(); } catch {}
  if (simpStr !== derivStr) steps.push(_stepT('derivative_collect_terms', simpStr));

  try {
    const s = { x: 1 };
    steps.push(_stepRawT('derivative_control_point',
      `f(1)=${+math.evaluate(src, s).toFixed(6)},\\; f'(1)=${+math.evaluate(simpStr, s).toFixed(6)}`
    ));
  } catch {}

  // Параметризованный ключ: { v: 'x' }
  steps.push(_stepT('derivative_answer', simpStr, { v: 'x' }));
  steps[steps.length - 1].isFinal = true;
  return steps;
}


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 6 — _extraDerivativeSteps (до и после)
// ═══════════════════════════════════════════════════════════════════════════

function _extraDerivativeSteps_AFTER(expr, steps) {
  try {
    const node = math.parse(expr);
    if (node.type !== 'OperatorNode') return;

    if (node.op === '*') {
      const [u, v] = node.args;
      const uStr = u.toString(), vStr = v.toString();
      let du, dv;
      try { du = math.derivative(uStr, 'x').toString(); } catch { return; }
      try { dv = math.derivative(vStr, 'x').toString(); } catch { return; }

      steps.push(_stepRawT('deriv_uv_denote',
        `u=${_toLaTeX(uStr)},\\; v=${_toLaTeX(vStr)},\\; u'=${_toLaTeX(du)},\\; v'=${_toLaTeX(dv)}`
      ));
      steps.push(_stepRawT('rule_product',
        `(u\\cdot v)'=(${_toLaTeX(du)})\\cdot(${_toLaTeX(vStr)})+(${_toLaTeX(uStr)})\\cdot(${_toLaTeX(dv)})`
      ));
    }

    if (node.op === '/') {
      const [u, v] = node.args;
      const uStr = u.toString(), vStr = v.toString();
      let du, dv;
      try { du = math.derivative(uStr, 'x').toString(); } catch { return; }
      try { dv = math.derivative(vStr, 'x').toString(); } catch { return; }

      steps.push(_stepRawT('deriv_uv_denote',
        `u=${_toLaTeX(uStr)},\\; v=${_toLaTeX(vStr)},\\; u'=${_toLaTeX(du)},\\; v'=${_toLaTeX(dv)}`
      ));
      steps.push(_stepRawT('rule_quotient',
        `\\left(\\tfrac{u}{v}\\right)'=\\tfrac{(${_toLaTeX(du)})\\cdot(${_toLaTeX(vStr)})-(${_toLaTeX(uStr)})\\cdot(${_toLaTeX(dv)})}{(${_toLaTeX(vStr)})^2}`
      ));
    }
  } catch {}
}


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 7 — _integralTypeName (до и после)
// ═══════════════════════════════════════════════════════════════════════════

function _integralTypeName_AFTER(expr) {
  const e = expr.trim().toLowerCase();
  if (/^-?[\d.]+$/.test(e))                       return T('fn_type_constant');
  if (/^[a-z]$/.test(e))                           return T('fn_type_linear');
  if (/[a-z]\^[\d]+/.test(e) && !/[+\-]/.test(e)) return T('fn_type_power');
  if (e.includes('sin'))                            return T('fn_type_sin');
  if (e.includes('cos'))                            return T('fn_type_cos');
  if (e.includes('tan'))                            return T('fn_type_tan');
  if (e.includes('exp') || /e\^/.test(e))          return T('fn_type_exp');
  if (e.includes('log') || e.includes('ln'))       return T('fn_type_log');
  if (e.includes('sqrt'))                           return T('fn_type_sqrt');
  if (e.includes('+') || e.includes('-'))           return T('fn_type_sum_diff');
  if (e.includes('*'))                              return T('fn_type_product');
  if (e.includes('/'))                              return T('fn_type_quotient');
  return T('fn_type_general');
}


// ═══════════════════════════════════════════════════════════════════════════
// ЧАСТЬ 8 — Шаблон поиска-замены (для ручного рефакторинга)
// ═══════════════════════════════════════════════════════════════════════════

/*
  Быстрая замена в редакторе (regex find → replace):

  НАЙТИ:
    T\('([^']+)',\s*'([^']+)',\s*'([^']+)'\)

  ИСПОЛЬЗОВАТЬ вместо — определить ключ вручную, затем:
    T('KEY_NAME')

  Примеры соответствий (РУ-строка → ключ):
    'Результат'                       → 'result'
    'Ответ'                           → 'answer'
    'Правило'                         → 'rule'
    'Вычисляем'                       → 'evaluate'
    'Подставляем'                     → 'substitute'
    'Проверка'                        → 'verification'
    'Упрощаем'                        → 'simplify_step'
    'Исходное выражение'              → 'original_expr'
    'Формула определителя матрицы 2×2'→ 'det_formula_2x2'
    'Подставляем элементы'            → 'det_substitute_elements'
    'Вычисляем произведения'          → 'det_compute_products'
    'Исходная матрица 3×3'            → 'det_original_3x3'
    'Разложение по первой строке ...' → 'det_laplace_expansion'
    'Складываем слагаемые'            → 'det_sum_terms'
    'det(A) = 0 — матрица вырождена, обратная не существует'
                                      → 'inv_singular_no_inv'
    'Итоговая обратная матрица A⁻¹'  → 'inv_final'
    'Проверка: A · A⁻¹ = I₂'        → 'inv_verify_i2'
    'Раскрываем скалярные произведения …' → 'mat_expand_dot'
    'Результат произведения матриц'   → 'mat_mul_result'
    'Определённый интеграл'           → 'integral_definite'
    'Неопределённый интеграл'         → 'integral_indefinite'
    'Находим первообразную F(x)'      → 'integral_find_antideriv'
    'Применяем формулу Ньютона–Лейбница' → 'integral_newton_leibniz'
    'Исходная функция f(x)'           → 'derivative_original_fn'
    'Приводим подобные слагаемые'     → 'derivative_collect_terms'
    'Исходное выражение'              → 'original_expr'
    'Упрощённый результат'            → 'simplify_result'
    'Уже в простейшем виде'           → 'simplify_already_simple'
    'Канонический вид'                → 'factorize_canonical'
*/

/**
 * translations.js — Reckoner Elite
 * ──────────────────────────────────────────────────────────────────────────
 * Централизованный словарь локализации.
 * Охватывает все фразы из MatrixAnalyzer, Analyzer и вспомогательных функций.
 *
 * Структура: TRANSLATIONS[key] = { ru, en, de }
 *
 * Использование (после подключения i18n_updated.js):
 *   T('det_formula_2x2')          → строка на текущем языке
 *   T('minor_step', { n: 2 })     → с подстановкой параметров
 * ──────────────────────────────────────────────────────────────────────────
 */

const TRANSLATIONS = {

  // ════════════════════════════════════════════════════════════════════════
  // ОБЩИЕ / COMMON
  // ════════════════════════════════════════════════════════════════════════

  result: {
    ru: 'Результат',
    en: 'Result',
    de: 'Ergebnis',
  },
  answer: {
    ru: 'Ответ',
    en: 'Answer',
    de: 'Antwort',
  },
  rule: {
    ru: 'Правило',
    en: 'Rule',
    de: 'Regel',
  },
  evaluate: {
    ru: 'Вычисляем',
    en: 'Evaluate',
    de: 'Auswerten',
  },
  substitute: {
    ru: 'Подставляем',
    en: 'Substitute',
    de: 'Einsetzen',
  },
  verification: {
    ru: 'Проверка',
    en: 'Verification',
    de: 'Probe',
  },
  simplify_step: {
    ru: 'Упрощаем',
    en: 'Simplify',
    de: 'Vereinfachen',
  },
  original_expr: {
    ru: 'Исходное выражение',
    en: 'Original expression',
    de: 'Ausgangsausdruck',
  },
  mathjs_not_loaded: {
    ru: 'Библиотека math.js не загружена. Проверьте подключение CDN.',
    en: 'Library math.js is not loaded. Check CDN connection.',
    de: 'Bibliothek math.js nicht geladen. CDN-Verbindung prüfen.',
  },
  enter_expression: {
    ru: 'Введите выражение.',
    en: 'Enter an expression.',
    de: 'Geben Sie einen Ausdruck ein.',
  },


  // ════════════════════════════════════════════════════════════════════════
  // MATRIX PARSING / РАЗБОР МАТРИЦ
  // ════════════════════════════════════════════════════════════════════════

  matrix_parse_error: {
    ru: 'Ошибка разбора матрицы «{str}»: {msg}',
    en: 'Matrix parse error "{str}": {msg}',
    de: 'Matrix-Parsefehler „{str}": {msg}',
  },
  not_2d_matrix: {
    ru: '«{str}» не является двумерной матрицей [[…],[…]].',
    en: '"{str}" is not a 2D matrix [[…],[…]].',
    de: '„{str}" ist keine 2D-Matrix [[…],[…]].',
  },
  unrecognized_matrix_expr: {
    ru: 'Не удалось распознать матричное выражение. Используйте форматы: [[1,2],[3,4]], det([[…]]), inv([[…]]), [[A]]+[[B]].',
    en: 'Could not parse matrix expression. Use: [[1,2],[3,4]], det([[…]]), inv([[…]]), [[A]]+[[B]].',
    de: 'Matrixausdruck nicht erkennbar. Formate: [[1,2],[3,4]], det([[…]]), inv([[…]]), [[A]]+[[B]].',
  },


  // ════════════════════════════════════════════════════════════════════════
  // DETERMINANT 2×2 / ОПРЕДЕЛИТЕЛЬ 2×2
  // ════════════════════════════════════════════════════════════════════════

  det_formula_2x2: {
    ru: 'Формула определителя матрицы 2×2',
    en: '2×2 matrix determinant formula',
    de: 'Formel für die 2×2-Determinante',
  },
  det_substitute_elements: {
    ru: 'Подставляем элементы',
    en: 'Substitute elements',
    de: 'Elemente einsetzen',
  },
  det_compute_products: {
    ru: 'Вычисляем произведения',
    en: 'Compute the products',
    de: 'Produkte berechnen',
  },


  // ════════════════════════════════════════════════════════════════════════
  // DETERMINANT 3×3 / ОПРЕДЕЛИТЕЛЬ 3×3
  // ════════════════════════════════════════════════════════════════════════

  det_original_3x3: {
    ru: 'Исходная матрица 3×3',
    en: 'Original 3×3 matrix',
    de: 'Ursprüngliche 3×3-Matrix',
  },
  det_laplace_expansion: {
    ru: 'Разложение по первой строке (теорема Лапласа)',
    en: 'Expansion along the first row (Laplace theorem)',
    de: 'Entwicklung nach der ersten Zeile (Laplace-Satz)',
  },
  det_cofactor_signs: {
    ru: 'Знаки алгебраических дополнений первой строки: + − +',
    en: 'Signs of cofactors in the first row: + − +',
    de: 'Vorzeichen der Kofaktoren in der ersten Zeile: + − +',
  },
  // Параметры: { col: 1|2|3 }
  det_minor_step: {
    ru: 'Минор M₁{col}: вычёркиваем строку 1 и столбец {col}',
    en: 'Minor M₁{col}: cross out row 1 and column {col}',
    de: 'Minor M₁{col}: Zeile 1 und Spalte {col} streichen',
  },
  det_substitute_minors: {
    ru: 'Подставляем все три минора в формулу разложения',
    en: 'Substitute all three minors into the expansion formula',
    de: 'Alle drei Minoren in die Entwicklungsformel einsetzen',
  },
  det_sum_terms: {
    ru: 'Складываем слагаемые',
    en: 'Sum the terms',
    de: 'Summanden addieren',
  },


  // ════════════════════════════════════════════════════════════════════════
  // DETERMINANT N×N / ОПРЕДЕЛИТЕЛЬ N×N
  // ════════════════════════════════════════════════════════════════════════

  // Параметры: { n: число }
  det_lu_decomp: {
    ru: 'Матрица {n}×{n}: определитель через LU-разложение (math.js)',
    en: '{n}×{n} matrix: determinant via LU-decomposition (math.js)',
    de: '{n}×{n}-Matrix: Determinante via LU-Zerlegung (math.js)',
  },
  det_only_square: {
    ru: 'Определитель определён только для квадратных матриц.',
    en: 'Determinant is only defined for square matrices.',
    de: 'Die Determinante ist nur für quadratische Matrizen definiert.',
  },


  // ════════════════════════════════════════════════════════════════════════
  // INVERSE MATRIX / ОБРАТНАЯ МАТРИЦА
  // ════════════════════════════════════════════════════════════════════════

  inv_only_square: {
    ru: 'Обратная матрица определена только для квадратных матриц.',
    en: 'Inverse matrix is only defined for square matrices.',
    de: 'Inverse Matrix ist nur für quadratische Matrizen definiert.',
  },
  inv_singular_no_inv: {
    ru: 'det(A) = 0 — матрица вырождена, обратная не существует',
    en: 'det(A) = 0 — singular matrix, inverse does not exist',
    de: 'det(A) = 0 — singuläre Matrix, Inverse existiert nicht',
  },
  inv_singular: {
    ru: 'det(A) = 0 — матрица вырождена',
    en: 'det(A) = 0 — singular matrix',
    de: 'det(A) = 0 — singuläre Matrix',
  },
  // Параметры: { det: число }
  inv_invertible: {
    ru: 'det(A) = {det} ≠ 0 → матрица обратима',
    en: 'det(A) = {det} ≠ 0 → matrix is invertible',
    de: 'det(A) = {det} ≠ 0 → Matrix ist invertierbar',
  },
  inv_swap_diagonal: {
    ru: 'Переставляем главную диагональ, меняем знаки у побочной',
    en: 'Swap main diagonal, negate the off-diagonal elements',
    de: 'Hauptdiagonale tauschen, Nebendiagonale negieren',
  },
  inv_divide_by_det: {
    ru: 'Делим каждый элемент на det(A) — итоговая обратная матрица',
    en: 'Divide each element by det(A) — the resulting inverse matrix',
    de: 'Jeden Eintrag durch det(A) dividieren — endgültige inverse Matrix',
  },
  inv_verify_i2: {
    ru: 'Проверка: A · A⁻¹ = I₂',
    en: 'Verification: A · A⁻¹ = I₂',
    de: 'Probe: A · A⁻¹ = I₂',
  },
  inv_verify_i3: {
    ru: 'Проверка: A · A⁻¹ = I₃',
    en: 'Verification: A · A⁻¹ = I₃',
    de: 'Probe: A · A⁻¹ = I₃',
  },
  inv_build_cofactor: {
    ru: 'Строим матрицу кофакторов: C_{ij} = (−1)^{i+j} · det(M_{ij})',
    en: 'Build cofactor matrix: C_{ij} = (−1)^{i+j} · det(M_{ij})',
    de: 'Kofaktorenmatrix aufbauen: C_{ij} = (−1)^{i+j} · det(M_{ij})',
  },
  inv_cofactor_matrix_9: {
    ru: 'Матрица кофакторов: 9 определителей 2×2 со знаками',
    en: 'Cofactor matrix: nine 2×2 determinants with signs',
    de: 'Kofaktorenmatrix: neun 2×2-Determinanten mit Vorzeichen',
  },
  inv_cofactor_values: {
    ru: 'Матрица кофакторов C (числовые значения)',
    en: 'Cofactor matrix C (numerical values)',
    de: 'Kofaktorenmatrix C (numerische Werte)',
  },
  inv_adjugate: {
    ru: 'Присоединённая матрица adj(A) = Cᵀ — транспонируем матрицу кофакторов',
    en: 'Adjugate matrix adj(A) = Cᵀ — transpose the cofactor matrix',
    de: 'Adjungierte Matrix adj(A) = Cᵀ — Kofaktorenmatrix transponieren',
  },
  // Параметры: { det: число }
  inv_divide_adj: {
    ru: 'Делим adj(A) на det(A) = {det}',
    en: 'Divide adj(A) by det(A) = {det}',
    de: 'adj(A) durch det(A) = {det} dividieren',
  },
  inv_final: {
    ru: 'Итоговая обратная матрица A⁻¹',
    en: 'Final inverse matrix A⁻¹',
    de: 'Endgültige inverse Matrix A⁻¹',
  },
  // Параметры: { n: число }
  inv_gauss_jordan: {
    ru: 'Матрица {n}×{n}: метод Гаусса-Жордана (math.js)',
    en: '{n}×{n} matrix: Gauss-Jordan method (math.js)',
    de: '{n}×{n}-Matrix: Gauß-Jordan-Methode (math.js)',
  },
  // Параметры: { n: число }
  inv_result_nxn: {
    ru: 'Обратная матрица {n}×{n}',
    en: 'Inverse {n}×{n} matrix',
    de: 'Inverse {n}×{n}-Matrix',
  },
  inv_det0_no_inv: {
    ru: 'det(A) = 0 — матрица вырождена, A⁻¹ не существует',
    en: 'det(A) = 0 — singular matrix, A⁻¹ does not exist',
    de: 'det(A) = 0 — singuläre Matrix, A⁻¹ existiert nicht',
  },


  // ════════════════════════════════════════════════════════════════════════
  // MATRIX ARITHMETIC / МАТРИЧНАЯ АРИФМЕТИКА
  // ════════════════════════════════════════════════════════════════════════

  // Параметры: { r, c, op }
  mat_check_compat: {
    ru: 'Проверяем совместимость: A({r}×{c}) {op} B({r}×{c}) — допустимо',
    en: 'Check compatibility: A({r}×{c}) {op} B({r}×{c}) — valid',
    de: 'Verträglichkeit prüfen: A({r}×{c}) {op} B({r}×{c}) — gültig',
  },
  mat_elementwise_rule: {
    ru: 'Правило: операция выполняется поэлементно',
    en: 'Rule: operation is performed element-wise',
    de: 'Regel: Operation elementweise durchführen',
  },
  mat_addition: {
    ru: 'сложение',
    en: 'addition',
    de: 'Addition',
  },
  mat_subtraction: {
    ru: 'вычитание',
    en: 'subtraction',
    de: 'Subtraktion',
  },
  // Параметры: { label } — подставляется mat_addition / mat_subtraction
  mat_intermediate: {
    ru: 'Промежуточный вид ({label} поэлементно)',
    en: 'Intermediate form (element-wise {label})',
    de: 'Zwischenansicht (elementweise {label})',
  },
  // Параметры: { rA, cA, rB, cB }
  mat_add_impossible: {
    ru: 'Сложение/вычитание невозможно: A({rA}×{cA}) и B({rB}×{cB}) — размеры не совпадают.',
    en: 'Addition/subtraction impossible: A({rA}×{cA}) and B({rB}×{cB}) — dimensions mismatch.',
    de: 'Addition/Subtraktion unmöglich: A({rA}×{cA}) und B({rB}×{cB}) — Dimensionen stimmen nicht überein.',
  },
  // Параметры: { cA, rB }
  mat_mul_impossible: {
    ru: 'Умножение невозможно: столбцов A = {cA}, строк B = {rB}.',
    en: 'Multiplication impossible: columns of A = {cA}, rows of B = {rB}. Required: columns A = rows B.',
    de: 'Multiplikation unmöglich: Spalten A = {cA}, Zeilen B = {rB}. Erforderlich: Spalten A = Zeilen B.',
  },
  // Параметры: { rA, cA, cB }
  mat_mul_header: {
    ru: 'Умножение матриц: A({rA}×{cA}) · B({cA}×{cB}) → C({rA}×{cB})',
    en: 'Matrix multiplication: A({rA}×{cA}) · B({cA}×{cB}) → C({rA}×{cB})',
    de: 'Matrixmultiplikation: A({rA}×{cA}) · B({cA}×{cB}) → C({rA}×{cB})',
  },
  mat_expand_dot: {
    ru: 'Раскрываем скалярные произведения строк на столбцы',
    en: 'Expand dot products of rows and columns',
    de: 'Skalarprodukte von Zeilen und Spalten aufklappen',
  },
  mat_mul_result: {
    ru: 'Результат произведения матриц',
    en: 'Result of matrix multiplication',
    de: 'Ergebnis der Matrixmultiplikation',
  },


  // ════════════════════════════════════════════════════════════════════════
  // TRANSPOSE / ТРАНСПОНИРОВАНИЕ
  // ════════════════════════════════════════════════════════════════════════

  // Параметры: { r, c }
  mat_transpose_header: {
    ru: 'Транспонирование матрицы {r}×{c}: строки ↔ столбцы',
    en: 'Transposing {r}×{c} matrix: rows ↔ columns',
    de: '{r}×{c}-Matrix transponieren: Zeilen ↔ Spalten',
  },
  // Параметры: { c, r }
  mat_transpose_result: {
    ru: 'Результат — матрица {c}×{r}',
    en: 'Result — {c}×{r} matrix',
    de: 'Ergebnis — {c}×{r}-Matrix',
  },


  // ════════════════════════════════════════════════════════════════════════
  // MATRIX INFO / ИНФОРМАЦИЯ О МАТРИЦЕ
  // ════════════════════════════════════════════════════════════════════════

  // Параметры: { n, m }
  mat_info_header: {
    ru: 'Матрица {n}×{m}',
    en: '{n}×{m} matrix',
    de: '{n}×{m}-Matrix',
  },
  // Параметры: { n }
  mat_info_square: {
    ru: 'Квадратная матрица {n}×{n} — вычислим det и, при возможности, A⁻¹',
    en: 'Square {n}×{n} matrix — compute det and, if possible, A⁻¹',
    de: 'Quadratische {n}×{n}-Matrix — det und wenn möglich A⁻¹ berechnen',
  },
  // Параметры: { n, m }
  mat_info_rect: {
    ru: 'Прямоугольная матрица {n}×{m} — определитель не определён',
    en: 'Rectangular {n}×{m} matrix — determinant not defined',
    de: 'Rechteckige {n}×{m}-Matrix — Determinante nicht definiert',
  },
  // Параметры: { det }
  mat_info_det_to_inv: {
    ru: 'det(A) = {det} ≠ 0 → ищем обратную матрицу',
    en: 'det(A) = {det} ≠ 0 → find the inverse matrix',
    de: 'det(A) = {det} ≠ 0 → inverse Matrix suchen',
  },


  // ════════════════════════════════════════════════════════════════════════
  // DERIVATIVE / ПРОИЗВОДНАЯ
  // ════════════════════════════════════════════════════════════════════════

  derivative_original_fn: {
    ru: 'Исходная функция f(x)',
    en: 'Original function f(x)',
    de: 'Ausgangsfunktion f(x)',
  },
  derivative_find: {
    ru: "Нужно найти производную f'(x) по переменной x",
    en: "Find the derivative f'(x) with respect to x",
    de: "Ableitung f'(x) nach x berechnen",
  },
  derivative_determine_rule: {
    ru: 'Определяем правило',
    en: 'Determine the rule',
    de: 'Regel bestimmen',
  },
  derivative_apply_rule: {
    ru: 'Применяем правило, получаем',
    en: 'Apply the rule, we get',
    de: 'Regel anwenden, wir erhalten',
  },
  derivative_collect_terms: {
    ru: 'Приводим подобные слагаемые',
    en: 'Simplify like terms',
    de: 'Gleiche Terme zusammenfassen',
  },
  derivative_control_point: {
    ru: 'Контрольная точка x = 1',
    en: 'Control point x = 1',
    de: 'Kontrollpunkt x = 1',
  },
  // Параметры: { v } — имя переменной
  derivative_answer: {
    ru: "Ответ: f'({v}) =",
    en: "Answer: f'({v}) =",
    de: "Antwort: f'({v}) =",
  },
  derivative_could_not: {
    ru: 'Не удалось взять производную: ',
    en: 'Could not compute derivative: ',
    de: 'Ableitung konnte nicht berechnet werden: ',
  },
  derivative_enter: {
    ru: 'Введите выражение для дифференцирования.',
    en: 'Enter an expression to differentiate.',
    de: 'Geben Sie einen Ausdruck zum Ableiten ein.',
  },
  // Параметры: { v }
  derivative_of: {
    ru: 'Производная по {v}',
    en: 'Derivative with respect to {v}',
    de: 'Ableitung nach {v}',
  },
  // Параметры: { v }
  check_at_v1: {
    ru: 'Проверка при {v}=1',
    en: 'Check at {v}=1',
    de: 'Probe bei {v}=1',
  },
  derivative_result: {
    ru: 'Производная',
    en: 'Derivative',
    de: 'Ableitung',
  },


  // ── Правила дифференцирования (rule names) ──────────────────────────────

  rule_constant: {
    ru: "(Производная константы: (C)' = 0",
    en: "(Derivative of a constant: (C)' = 0",
    de: "(Ableitung einer Konstante: (C)' = 0",
  },
  rule_variable: {
    ru: "(Производная переменной: (x)' = 1",
    en: "(Derivative of a variable: (x)' = 1",
    de: "(Ableitung einer Variable: (x)' = 1",
  },
  rule_sum_diff: {
    ru: "(Правило суммы/разности: (f ± g)' = f' ± g'",
    en: "(Sum/difference rule: (f ± g)' = f' ± g'",
    de: "(Summen-/Differenzregel: (f ± g)' = f' ± g'",
  },
  rule_product: {
    ru: "(Правило произведения: (u·v)' = u'·v + u·v'",
    en: "(Product rule: (u·v)' = u'·v + u·v'",
    de: "(Produktregel: (u·v)' = u'·v + u·v'",
  },
  rule_quotient: {
    ru: "(Правило частного: (u/v)' = (u'·v − u·v') / v²",
    en: "(Quotient rule: (u/v)' = (u'·v − u·v') / v²",
    de: "(Quotientenregel: (u/v)' = (u'·v − u·v') / v²",
  },
  rule_power: {
    ru: "(Правило степени: (x^n)' = n·x^{n-1}",
    en: "(Power rule: (x^n)' = n·x^{n-1}",
    de: "(Potenzregel: (x^n)' = n·x^{n-1}",
  },
  rule_power_var_exp: {
    ru: "(Правило степени с переменным показателем: (u^v)' = e^{v·ln u}·(v'·ln u + v·u'/u)",
    en: "(Power rule with variable exponent: (u^v)' = e^{v·ln u}·(v'·ln u + v·u'/u)",
    de: "(Potenzregel mit variablem Exponenten: (u^v)' = e^{v·ln u}·(v'·ln u + v·u'/u)",
  },
  rule_differentiation: {
    ru: 'Применяем правила дифференцирования',
    en: 'Applying differentiation rules',
    de: 'Ableitungsregeln anwenden',
  },
  // Параметры: { fn }
  rule_chain: {
    ru: 'Цепное правило с функцией {fn}(x)',
    en: 'Chain rule with function {fn}(x)',
    de: 'Kettenregel mit Funktion {fn}(x)',
  },
  // Параметры: { formula } — LaTeX-строка
  rule_table: {
    ru: 'Табличная формула: {formula}',
    en: 'Standard formula: {formula}',
    de: 'Standardformel: {formula}',
  },
  deriv_uv_denote: {
    ru: "Обозначаем u и v, находим u' и v'",
    en: "Denote u and v, find u' and v'",
    de: "u und v bezeichnen, u' und v' bestimmen",
  },


  // ════════════════════════════════════════════════════════════════════════
  // SIMPLIFY / УПРОЩЕНИЕ
  // ════════════════════════════════════════════════════════════════════════

  simplify_enter: {
    ru: 'Введите выражение для упрощения.',
    en: 'Enter an expression to simplify.',
    de: 'Geben Sie einen Ausdruck zum Vereinfachen ein.',
  },
  simplify_eval_direct: {
    ru: 'Вычисляем напрямую',
    en: 'Evaluate directly',
    de: 'Direkt auswerten',
  },
  simplify_variables: {
    ru: 'Переменные',
    en: 'Variables',
    de: 'Variablen',
  },
  simplify_expand: {
    ru: 'Раскрываем скобки и приводим подобные члены',
    en: 'Expand brackets and collect like terms',
    de: 'Klammern auflösen und gleiche Terme sammeln',
  },
  simplify_reduce_fractions: {
    ru: 'Сокращаем дроби',
    en: 'Reduce fractions',
    de: 'Brüche kürzen',
  },
  simplify_trivial_factors: {
    ru: 'Убираем тривиальные множители',
    en: 'Remove trivial factors',
    de: 'Triviale Faktoren entfernen',
  },
  simplify_already_simple: {
    ru: 'Уже в простейшем виде',
    en: 'Already in simplest form',
    de: 'Bereits in einfachster Form',
  },
  simplify_result: {
    ru: 'Упрощённый результат',
    en: 'Simplified result',
    de: 'Vereinfachtes Ergebnis',
  },
  simplified_form: {
    ru: 'Упрощённый вид',
    en: 'Simplified form',
    de: 'Vereinfachte Form',
  },


  // ════════════════════════════════════════════════════════════════════════
  // FACTORIZE / РАЗЛОЖЕНИЕ
  // ════════════════════════════════════════════════════════════════════════

  factorize_enter: {
    ru: 'Введите выражение для разложения.',
    en: 'Enter an expression to factorize.',
    de: 'Geben Sie einen Ausdruck zur Faktorisierung ein.',
  },
  factorize_collect: {
    ru: 'Приводим подобные члены',
    en: 'Collect like terms',
    de: 'Gleiche Terme sammeln',
  },
  factorize_rationalize: {
    ru: 'Приводим к форме P(x) через math.rationalize()',
    en: 'Bring to polynomial form P(x) via math.rationalize()',
    de: 'Polynomform P(x) über math.rationalize() berechnen',
  },
  factorize_could_not: {
    ru: 'Не удалось разложить: ',
    en: 'Could not factorize: ',
    de: 'Faktorisierung fehlgeschlagen: ',
  },
  // Параметры: { deg }
  factorize_degree: {
    ru: 'Степень {deg}, коэффициенты',
    en: 'Degree {deg}, coefficients',
    de: 'Grad {deg}, Koeffizienten',
  },
  // Параметры: { g }
  factorize_gcd: {
    ru: 'НОД = {g} — выносим за скобку',
    en: 'GCD = {g} — factor out',
    de: 'GGT = {g} — ausklammern',
  },
  factorize_check_x3: {
    ru: 'Проверка при x = 3',
    en: 'Check at x = 3',
    de: 'Probe bei x = 3',
  },
  factorize_canonical: {
    ru: 'Канонический вид',
    en: 'Canonical form',
    de: 'Kanonische Form',
  },


  // ════════════════════════════════════════════════════════════════════════
  // CALCULUS — INTEGRAL / ИНТЕГРАЛ
  // ════════════════════════════════════════════════════════════════════════

  integral_definite: {
    ru: 'Определённый интеграл',
    en: 'Definite integral',
    de: 'Bestimmtes Integral',
  },
  integral_indefinite: {
    ru: 'Неопределённый интеграл',
    en: 'Indefinite integral',
    de: 'Unbestimmtes Integral',
  },
  // Параметры: { typeName }
  integral_integrand_type: {
    ru: 'Тип подынтегральной функции: {typeName}',
    en: 'Type of integrand: {typeName}',
    de: 'Typ des Integranden: {typeName}',
  },
  // Параметры: { typeName }
  integral_fn_type: {
    ru: 'Тип функции: {typeName}',
    en: 'Function type: {typeName}',
    de: 'Funktionstyp: {typeName}',
  },
  integral_find_antideriv: {
    ru: 'Находим первообразную F(x)',
    en: 'Find the antiderivative F(x)',
    de: 'Stammfunktion F(x) bestimmen',
  },
  integral_newton_leibniz: {
    ru: 'Применяем формулу Ньютона–Лейбница',
    en: 'Apply the Newton–Leibniz formula',
    de: 'Newton-Leibniz-Formel anwenden',
  },
  integral_substitute_limits: {
    ru: 'Подставляем пределы',
    en: 'Substitute the limits',
    de: 'Grenzen einsetzen',
  },
  integral_no_analytic: {
    ru: 'Аналитическая первообразная не найдена → используем метод Симпсона (1/3)',
    en: 'Analytical antiderivative not found → using Simpson rule (1/3)',
    de: 'Analytische Stammfunktion nicht gefunden → Simpson-Methode (1/3) verwenden',
  },
  integral_compile_error: {
    ru: 'Ошибка компиляции: ',
    en: 'Compilation error: ',
    de: 'Kompilierungsfehler: ',
  },
  integral_eval_error: {
    ru: 'Ошибка вычисления: ',
    en: 'Evaluation error: ',
    de: 'Auswertungsfehler: ',
  },
  integral_control_points: {
    ru: 'Контрольные точки',
    en: 'Control points',
    de: 'Kontrollpunkte',
  },
  integral_result_numeric: {
    ru: 'Результат (численный)',
    en: 'Result (numerical)',
    de: 'Ergebnis (numerisch)',
  },
  integral_table_formula: {
    ru: 'Применяем табличную формулу интегрирования',
    en: 'Apply the standard integration formula',
    de: 'Standard-Integrationsformel anwenden',
  },
  integral_compute_antideriv: {
    ru: 'Вычисляем первообразную',
    en: 'Compute the antiderivative',
    de: 'Stammfunktion berechnen',
  },
  integral_check_derivative: {
    ru: "Проверка: F'(x) = f(x)?",
    en: "Check: F'(x) = f(x)?",
    de: "Probe: F'(x) = f(x)?",
  },
  integral_no_analytic_found: {
    ru: 'Аналитическая первообразная не найдена для данного выражения',
    en: 'Analytical antiderivative not found for this expression',
    de: 'Analytische Stammfunktion für diesen Ausdruck nicht gefunden',
  },
  integral_format_error: {
    ru: 'Формат: integrate(выражение, переменная) или integrate(выражение, переменная, a, b)',
    en: 'Format: integrate(expression, variable) or integrate(expression, variable, a, b)',
    de: 'Format: integrate(Ausdruck, Variable) oder integrate(Ausdruck, Variable, a, b)',
  },


  // ── Типы функций (для _integralTypeName) ────────────────────────────────

  fn_type_constant:   { ru: 'Константа',                  en: 'Constant',                    de: 'Konstante' },
  fn_type_linear:     { ru: 'Линейная (x¹)',               en: 'Linear (x¹)',                  de: 'Linear (x¹)' },
  fn_type_power:      { ru: 'Степенная функция xⁿ',        en: 'Power function xⁿ',            de: 'Potenzfunktion xⁿ' },
  fn_type_sin:        { ru: 'Тригонометрическая (sin)',     en: 'Trigonometric (sin)',           de: 'Trigonometrisch (sin)' },
  fn_type_cos:        { ru: 'Тригонометрическая (cos)',     en: 'Trigonometric (cos)',           de: 'Trigonometrisch (cos)' },
  fn_type_tan:        { ru: 'Тригонометрическая (tan)',     en: 'Trigonometric (tan)',           de: 'Trigonometrisch (tan)' },
  fn_type_exp:        { ru: 'Показательная (eˣ)',           en: 'Exponential (eˣ)',              de: 'Exponentialfunktion (eˣ)' },
  fn_type_log:        { ru: 'Логарифмическая',             en: 'Logarithmic',                  de: 'Logarithmisch' },
  fn_type_sqrt:       { ru: 'Степенная (√x = x^½)',        en: 'Power (√x = x^½)',             de: 'Potenz (√x = x^½)' },
  fn_type_sum_diff:   { ru: 'Сумма / разность функций',    en: 'Sum / difference of functions', de: 'Summe / Differenz von Funktionen' },
  fn_type_product:    { ru: 'Произведение функций',         en: 'Product of functions',          de: 'Produkt von Funktionen' },
  fn_type_quotient:   { ru: 'Частное функций',             en: 'Quotient of functions',         de: 'Quotient von Funktionen' },
  fn_type_general:    { ru: 'Общий вид',                   en: 'General form',                  de: 'Allgemeine Form' },


  // ════════════════════════════════════════════════════════════════════════
  // CALCULUS — LOGARITHM / ЛОГАРИФМ
  // ════════════════════════════════════════════════════════════════════════

  log_title: {
    ru: 'Логарифм',
    en: 'Logarithm',
    de: 'Logarithmus',
  },
  log_natural: {
    ru: 'Натуральный логарифм',
    en: 'Natural logarithm',
    de: 'Natürlicher Logarithmus',
  },
  log_change_of_base: {
    ru: 'Замена основания',
    en: 'Change of base',
    de: 'Basiswechsel',
  },
  log_evaluate: {
    ru: 'Вычисляем',
    en: 'Evaluate',
    de: 'Auswerten',
  },
  log_arg_error: {
    ru: 'Ошибка аргумента: ',
    en: 'Argument error: ',
    de: 'Argumentfehler: ',
  },
  log_arg_positive: {
    ru: 'Аргумент должен быть > 0.',
    en: 'Argument must be > 0.',
    de: 'Argument muss > 0 sein.',
  },
  log_base_error: {
    ru: 'Ошибка основания.',
    en: 'Base error.',
    de: 'Basisfehler.',
  },
  log_base_valid: {
    ru: 'Основание должно быть > 0 и ≠ 1.',
    en: 'Base must be > 0 and ≠ 1.',
    de: 'Basis muss > 0 und ≠ 1 sein.',
  },


  // ════════════════════════════════════════════════════════════════════════
  // FALLBACK / ОБЩИЕ ВЫЧИСЛЕНИЯ
  // ════════════════════════════════════════════════════════════════════════

  result_matrix: {
    ru: 'Результат (матрица)',
    en: 'Result (matrix)',
    de: 'Ergebnis (Matrix)',
  },
  could_not_evaluate: {
    ru: 'Не удалось вычислить: ',
    en: 'Could not evaluate: ',
    de: 'Auswertung fehlgeschlagen: ',
  },

  // ════════════════════════════════════════════════════════════════════════
  // SIMPLIFIER ERRORS / ОШИБКИ УПРОЩЕНИЯ
  // ════════════════════════════════════════════════════════════════════════

  err_empty_ast: {
    ru: 'Пустой узел AST',
    en: 'Empty AST node',
    de: 'Leerer AST-Knoten',
  },
  // Параметры: { name }
  err_func_not_polynomial: {
    ru: 'Функция {name}() с переменным аргументом не является полиномом',
    en: 'Function {name}() with variable argument is not a polynomial',
    de: 'Funktion {name}() mit variablem Argument ist kein Polynom',
  },
  // Параметры: { name }
  err_var_use_x: {
    ru: 'Переменная «{name}»: используйте x для полинома, «;» для систем',
    en: 'Variable "{name}": use x for polynomials, ";" for systems',
    de: 'Variable „{name}": x für Polynome verwenden, „;" für Systeme',
  },
  err_sqrt_negative: {
    ru: '√ от отрицательного числа',
    en: 'Square root of a negative number',
    de: 'Quadratwurzel aus negativer Zahl',
  },
  err_var_in_denominator: {
    ru: 'Переменная в знаменателе не поддерживается',
    en: 'Variable in denominator is not supported',
    de: 'Variable im Nenner wird nicht unterstützt',
  },
  err_division_by_zero: {
    ru: 'Деление на ноль',
    en: 'Division by zero',
    de: 'Division durch Null',
  },
  err_var_in_exponent: {
    ru: 'Переменная в показателе степени не поддерживается',
    en: 'Variable in exponent is not supported',
    de: 'Variable im Exponenten wird nicht unterstützt',
  },
  err_exponent_nonneg_int: {
    ru: 'Показатель степени должен быть неотрицательным целым числом',
    en: 'Exponent must be a non-negative integer',
    de: 'Exponent muss eine nicht negative ganze Zahl sein',
  },
  err_not_polynomial: {
    ru: 'Не удалось распознать выражение как полином',
    en: 'Could not recognize expression as polynomial',
    de: 'Ausdruck konnte nicht als Polynom erkannt werden',
  },
  // Параметры: { name }
  err_unknown_var_system: {
    ru: 'Неизвестная переменная «{name}» в системе',
    en: 'Unknown variable "{name}" in system',
    de: 'Unbekannte Variable „{name}" im System',
  },
  // Параметры: { name }
  err_func_not_supported_system: {
    ru: 'Функция {name}() с переменным аргументом не поддерживается в системе',
    en: 'Function {name}() with variable argument is not supported in system',
    de: 'Funktion {name}() mit variablem Argument wird im System nicht unterstützt',
  },
  err_nonlinear_in_system: {
    ru: 'Нелинейные члены не поддерживаются в системе уравнений',
    en: 'Nonlinear terms are not supported in a system of equations',
    de: 'Nichtlineare Terme werden im Gleichungssystem nicht unterstützt',
  },
  err_var_in_denom_system: {
    ru: 'Переменная в знаменателе не поддерживается в системе',
    en: 'Variable in denominator is not supported in system',
    de: 'Variable im Nenner wird im System nicht unterstützt',
  },
  err_parse_system_eq: {
    ru: 'Не удалось разобрать уравнение системы',
    en: 'Could not parse system equation',
    de: 'Systemgleichung konnte nicht verarbeitet werden',
  },
  err_abs_with_variable: {
    ru: 'Уравнение с abs() решается методом разбора случаев',
    en: 'Equation with abs() is solved by case analysis',
    de: 'Gleichung mit abs() wird durch Fallunterscheidung gelöst',
  },
};


// GLOBAL EXPORT
(function() {
  const g = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  g.TRANSLATIONS = TRANSLATIONS;
})();

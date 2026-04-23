/**
 * systemAnalyzer.js — ReckonerV2
 *
 * Анализирует строку с системой уравнений (разделённых «;») и возвращает
 * объект-маршрутизатор, который говорит, КАК решать систему.
 *
 * Использование:
 *   const info = analyzeSystem('x^2+y^2=10; x*y=3');
 *   // → { route: 'numerical', systemType: 'nonlinear', ... }
 *
 *   if (info.route === 'cramer')    solver.solveSystem(info.equations[0], info.equations[1]);
 *   if (info.route === 'numerical') solveNumerical(info);   // следующий этап
 *   if (info.route === 'error')     showError(info.errorMessage);
 */

// ─── Публичный API ─────────────────────────────────────────────────────────

/**
 * Основная функция-роутер.
 *
 * @param  {string} raw  Сырой ввод пользователя, например «x^2+y^2=10; x*y=3»
 * @returns {SystemInfo}
 *
 * @typedef {Object} SystemInfo
 * @property {string[]}  equations     Массив уравнений после разбивки по «;»
 * @property {number}    equationCount Количество уравнений
 * @property {string[]}  variables     Обнаруженные переменные, например ['x','y']
 * @property {number}    variableCount Количество переменных
 * @property {string}    systemType    'linear' | 'nonlinear'
 * @property {string[]}  nonlinearReasons  Причины нелинейности (пусто если линейна)
 * @property {string}    route         'cramer' | 'numerical' | 'error'
 * @property {string|null} errorMessage  Сообщение об ошибке (только если route='error')
 */
function analyzeSystem(raw) {
  // ── 1. Разбиваем на уравнения ────────────────────────────────────────────
  const equations = raw
    .split(';')
    .map(s => s.trim())
    .filter(Boolean);

  const equationCount = equations.length;

  // ── 2. Базовые проверки ──────────────────────────────────────────────────
  if (equationCount === 0) {
    return _error(equations, [], 'Введите хотя бы одно уравнение / Enter at least one equation');
  }

  if (equationCount === 1) {
    // Одно уравнение — это не система; пусть обычный solver разберётся
    return _error(equations, [], 'Не удалось разобрать уравнение системы / Could not parse the system equation');
  }

  if (equationCount > 3) {
    return _error(
      equations,
      [],
      `Системы из более чем 3 уравнений не поддерживаются / Systems with more than 3 equations are not supported (got ${equationCount})`
    );
  }

  // ── 3. Обнаруживаем переменные ───────────────────────────────────────────
  const variables = _detectVariables(equations);
  const variableCount = variables.length;

  // Переменных не обнаружено или их слишком много
  if (variableCount === 0) {
    return _error(equations, variables, 'Переменные не обнаружены / No variables detected');
  }
  if (variableCount > 3) {
    return _error(
      equations,
      variables,
      `Слишком много переменных (${variables.join(', ')}) / Too many variables`
    );
  }

  // Несоответствие уравнений и переменных
  if (equationCount !== variableCount) {
    return _error(
      equations,
      variables,
      `Количество уравнений (${equationCount}) не совпадает с количеством переменных (${variableCount}) / Equation count must equal variable count`
    );
  }

  // ── 4. Анализируем нелинейность ──────────────────────────────────────────
  const nonlinearReasons = _detectNonlinearity(equations, variables);
  const isNonlinear = nonlinearReasons.length > 0;
  const systemType = isNonlinear ? 'nonlinear' : 'linear';

  // ── 5. Маршрутизируем ─────────────────────────────────────────────────────
  //   cramer    → ровно 2 уравнения, 2 переменных, линейная
  //   numerical → нелинейная (2×2 или 3×3)
  let route;
  if (!isNonlinear && equationCount === 2 && variableCount === 2) {
    route = 'cramer';
  } else {
    route = 'numerical';
  }

  return {
    equations,
    equationCount,
    variables,
    variableCount,
    systemType,
    nonlinearReasons,
    route,
    errorMessage: null,
  };
}

// ─── Вспомогательные функции ───────────────────────────────────────────────

/**
 * Формирует объект-ошибку для route='error'.
 */
function _error(equations, variables, errorMessage) {
  return {
    equations,
    equationCount: equations.length,
    variables,
    variableCount: variables.length,
    systemType: 'unknown',
    nonlinearReasons: [],
    route: 'error',
    errorMessage,
  };
}

/**
 * Возвращает отсортированный массив переменных (из набора x, y, z),
 * встречающихся хотя бы в одном уравнении.
 *
 * Намеренно ограничен x/y/z, чтобы не путать с именами функций
 * (sin, cos, exp, ln…) и константами (e, pi).
 */
function _detectVariables(equations) {
  const combined = equations.join(' ');
  const found = [];

  // Порядок важен: x → y → z (стандартная математическая нотация)
  for (const v of ['x', 'y', 'z']) {
    // Переменная засчитывается, если стоит не внутри слова (e.g. «exp»)
    // Допустимые соседи: начало/конец строки, пробел, оператор, скобка, цифра
    const re = new RegExp(`(?<![a-wA-W])${v}(?![a-zA-Z])`, 'i');
    if (re.test(combined)) found.push(v);
  }

  return found;
}

/**
 * Возвращает массив строк-причин нелинейности.
 * Пустой массив → система линейна.
 *
 * Проверяемые случаи:
 *   1. Переменная в степени > 1:          x^2, y^3, z^0.5 …
 *   2. Переменная в показателе степени:   e^x, 2^y …
 *   3. Произведение переменных:           x*y, y*z, x*z …
 *   4. Деление на переменную:             1/x, k/y …
 *   5. Тригонометрические функции:        sin(…), cos(…), tan(…), …
 *   6. Трансцендентные функции:           ln(…), log(…), sqrt(…), abs(…) *с переменной*
 *   7. Переменная с неявным умножением:   2xy, xy, xyz (буквы стоят рядом)
 */
function _detectNonlinearity(equations, variables) {
  const reasons = new Set();
  const combined = equations.join(';');
  const varPattern = variables.join('|');       // e.g. 'x|y'

  // ── 1. Явная степень переменной: x^2, y^3, x^-1 …
  //   (степень 1 и 0 не делают уравнение нелинейным)
  const powerOfVar = new RegExp(`(?:${varPattern})\\^([^\\s+\\-*/();,]+)`, 'gi');
  for (const m of combined.matchAll(powerOfVar)) {
    const exp = m[1];
    // Степень 1 — линейно; степень 0 — константа; остальное — нелинейно
    if (exp !== '1' && exp !== '(1)') {
      reasons.add('variable_power');
      break;
    }
  }

  // ── 2. Переменная в показателе степени: e^x, 2^y, 10^(x+1) …
  //   Паттерн: <число или 'e'> ^ <что-то содержащее переменную>
  const baseExpVar = new RegExp(`(?:e|\\d+(?:\\.\\d+)?)\\^(?:\\([^)]*(?:${varPattern})[^)]*\\)|(?:${varPattern}))`, 'i');
  if (baseExpVar.test(combined)) {
    reasons.add('variable_in_exponent');
  }

  // ── 3. Произведение переменных: x*y, y*z, x*z (явное)
  const varsList = variables;
  for (let i = 0; i < varsList.length; i++) {
    for (let j = i + 1; j < varsList.length; j++) {
      // x*y или y*x
      const re1 = new RegExp(`${varsList[i]}\\s*\\*\\s*${varsList[j]}`, 'i');
      const re2 = new RegExp(`${varsList[j]}\\s*\\*\\s*${varsList[i]}`, 'i');
      if (re1.test(combined) || re2.test(combined)) {
        reasons.add('product_of_variables');
        break;
      }
    }
    if (reasons.has('product_of_variables')) break;
  }

  // ── 4. Деление на переменную: /x, /y, /(x+1) …
  const divByVar = new RegExp(`\\/\\s*(?:${varPattern})(?![a-zA-Z])`, 'i');
  if (divByVar.test(combined)) {
    reasons.add('division_by_variable');
  }

  // ── 5. Тригонометрические функции (всегда нелинейны, аргумент не важен)
  const trigFuncs = /\b(sin|cos|tan|cot|sec|csc|asin|acos|atan|atan2)\s*\(/i;
  if (trigFuncs.test(combined)) {
    reasons.add('trig_function');
  }

  // ── 6. Трансцендентные функции с переменным аргументом: ln(x), log(y), sqrt(x) …
  //   abs(x) — технически нелинейна из-за излома
  const transcFuncs = /\b(ln|log|exp|sqrt|cbrt|abs)\s*\(/i;
  if (transcFuncs.test(combined)) {
    // Проверяем, что внутри есть переменная, а не просто число
    const transcWithVar = new RegExp(`\\b(?:ln|log|exp|sqrt|cbrt|abs)\\s*\\([^)]*(?:${varPattern})[^)]*\\)`, 'i');
    if (transcWithVar.test(combined)) {
      reasons.add('transcendental_function');
    }
  }

  // ── 7. Неявное произведение переменных: xy, yx, xyz …
  //   Два и более символов переменных стоят рядом без оператора
  if (variables.length >= 2) {
    // Строим все двухбуквенные пары из набора переменных
    for (let i = 0; i < varsList.length; i++) {
      for (let j = 0; j < varsList.length; j++) {
        if (i === j) continue;
        // Убеждаемся, что это не часть слова (например «syntax»)
        const re = new RegExp(`(?<![a-zA-Z])${varsList[i]}${varsList[j]}(?![a-zA-Z])`, 'i');
        if (re.test(combined)) {
          reasons.add('implicit_product_of_variables');
          break;
        }
      }
      if (reasons.has('implicit_product_of_variables')) break;
    }
  }

  return [...reasons];
}

// ─── Экспорт в глобальную область (как остальные модули проекта) ───────────
(function _exportAnalyzer() {
  const g =
    typeof window !== 'undefined'      ? window      :
    typeof globalThis !== 'undefined'  ? globalThis  :
    this;

  g.analyzeSystem = analyzeSystem;
})();

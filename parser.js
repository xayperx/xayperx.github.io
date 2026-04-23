/**
 * modules/parser.js — Reckoner
 * ─────────────────────────────────────────────────────────────────────────────
 * Universal lexer + recursive-descent parser that produces an AST.
 *
 * Key design goals
 *   • Any identifier immediately followed by '(' is treated as a function call
 *     automatically — sin(, log(, myFn(, etc. No registry required.
 *   • Functions may take one or more comma-separated arguments:
 *       single-arg  → { type:'Func', name:'sqrt', args:[node] }
 *       multi-arg   → { type:'Func', name:'log',  args:[node, node] }
 *   • Implicit multiplication is inserted in a post-tokenise pass:
 *       2x  →  2 * x
 *       3(x+1)  →  3 * (x+1)
 *       2sqrt(4)  →  2 * sqrt(4)
 *   • evalNode() dispatches known functions (sqrt, abs, sin, cos, tan, log,
 *     ln, exp, ceil, floor, round, sign, max, min, pow) and throws a descriptive
 *     error for anything unrecognised — making it easy to extend.
 *
 * Exported API
 *   tokenize(src)             → Token[]
 *   parse(tokens)             → AstNode
 *   evalNode(node, vars?)     → number
 *   astToLatex(node)          → string  (LaTeX)
 *   fmtNum(n)                 → string  (LaTeX-safe number, e.g. \frac{1}{3})
 *   fmtSqrt(D)                → string  (LaTeX for √D, simplified if perfect sq)
 *   gcd(a, b)                 → number
 *   lcm(a, b)                 → number
 *   toFrac(x)                 → [num, den] | null
 *   TT                        → token-type constants
 *   INEQ_TYPES, INEQ_LATEX, INEQ_FLIP
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ═══════════════════════════════════════════════════════════════════════════
// TOKEN TYPES
// ═══════════════════════════════════════════════════════════════════════════

const TT = Object.freeze({
  NUM    : 'NUM',
  VAR    : 'VAR',
  FUNC   : 'FUNC',
  PLUS   : 'PLUS',
  MINUS  : 'MINUS',
  MUL    : 'MUL',
  DIV    : 'DIV',
  POW    : 'POW',
  LPAREN : 'LPAREN',
  RPAREN : 'RPAREN',
  COMMA  : 'COMMA',
  EQ     : 'EQ',
  GT     : 'GT',
  LT     : 'LT',
  GTE    : 'GTE',
  LTE    : 'LTE',
  EOF    : 'EOF',
});

const INEQ_TYPES = new Set(['GT', 'LT', 'GTE', 'LTE']);

const INEQ_LATEX = Object.freeze({
  GT: '>',  LT: '<',  GTE: '\\ge',  LTE: '\\le',
});

const INEQ_FLIP = Object.freeze({
  GT: 'LT', LT: 'GT', GTE: 'LTE', LTE: 'GTE',
});

// ═══════════════════════════════════════════════════════════════════════════
// LEXER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Converts a raw math string into a flat array of tokens.
 *
 * Auto-detection rule:
 *   An identifier (letters/digits/underscore starting with a letter) that is
 *   immediately followed by '(' (after optional spaces) becomes a FUNC token.
 *   All other identifiers become VAR tokens.
 *
 * This means any text-named function — sin, cos, tan, log, ln, sqrt, abs,
 *   myCustomFunc, etc. — is recognised without a whitelist.
 *
 * @param  {string} src  Raw input string
 * @returns {Token[]}
 */
function tokenize(src) {
  const tokens = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    // ── Whitespace ─────────────────────────────────────────────────────────
    if (/\s/.test(ch)) { i++; continue; }

    // ── Numbers (integer or decimal) ───────────────────────────────────────
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      let num = '';
      while (i < src.length && /[0-9.]/.test(src[i])) num += src[i++];
      tokens.push({ type: TT.NUM, value: parseFloat(num) });
      continue;
    }

    // ── Identifiers → VAR or FUNC (auto-detected) ─────────────────────────
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];

      // Peek past optional spaces to check for '('
      let j = i;
      while (j < src.length && src[j] === ' ') j++;
      if (src[j] === '(') {
        // Any identifier followed by '(' is a function — no whitelist needed
        tokens.push({ type: TT.FUNC, value: id.toLowerCase() });
      } else {
        tokens.push({ type: TT.VAR, value: id });
      }
      continue;
    }

    // ── Two-character operators (must be checked before single-char) ───────
    const two = src.slice(i, i + 2);
    if (two === '>=') { tokens.push({ type: TT.GTE }); i += 2; continue; }
    if (two === '<=') { tokens.push({ type: TT.LTE }); i += 2; continue; }
    if (two === '**') { tokens.push({ type: TT.POW }); i += 2; continue; }

    // ── Unicode inequality characters (from virtual keyboard) ─────────────
    if (ch === '≥') { tokens.push({ type: TT.GTE }); i++; continue; }
    if (ch === '≤') { tokens.push({ type: TT.LTE }); i++; continue; }

    // ── Unicode minus / multiplication variants ────────────────────────────
    if (ch === '−' || ch === '–') { tokens.push({ type: TT.MINUS }); i++; continue; }
    if (ch === '×' || ch === '·') { tokens.push({ type: TT.MUL });   i++; continue; }
    if (ch === '÷')               { tokens.push({ type: TT.DIV });   i++; continue; }

    // ── Single-character tokens ────────────────────────────────────────────
    const SINGLE = {
      '+': TT.PLUS,  '-': TT.MINUS, '*': TT.MUL,    '/': TT.DIV,
      '^': TT.POW,   '(': TT.LPAREN, ')': TT.RPAREN, '=': TT.EQ,
      '>': TT.GT,    '<': TT.LT,    ',': TT.COMMA,
    };
    if (SINGLE[ch] !== undefined) {
      tokens.push({ type: SINGLE[ch] });
      i++;
      continue;
    }

    throw new Error(`Неизвестный символ: "${ch}" (позиция ${i})`);
  }

  tokens.push({ type: TT.EOF });
  return tokens;
}

// ═══════════════════════════════════════════════════════════════════════════
// IMPLICIT MULTIPLICATION PASS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Inserts MUL tokens to handle implicit multiplication:
 *   2x, 3(x+1), 2sqrt(4), x(y+1), (a+b)(c+d)
 *
 * Rules: insert MUL between `cur` and `nxt` when
 *   cur ∈ { NUM, VAR, RPAREN }  and  nxt ∈ { VAR, FUNC, LPAREN }
 *   (excluding NUM→VAR case already handled, and VAR→LPAREN which is fine)
 */
function insertImplicitMul(tokens) {
  const out = [];
  for (let k = 0; k < tokens.length - 1; k++) {
    out.push(tokens[k]);
    const cur = tokens[k];
    const nxt = tokens[k + 1];

    const curIsValue = [TT.NUM, TT.VAR, TT.RPAREN].includes(cur.type);
    const nxtIsOpen  = [TT.VAR, TT.FUNC, TT.LPAREN].includes(nxt.type);

    // Never insert MUL before a sign that belongs to a unary context
    // (handled by the parser's unary rule, not here)
    if (curIsValue && nxtIsOpen) {
      // Avoid inserting between VAR and LPAREN if they form a function call
      // (VAR followed by LPAREN is just grouping like x(y+1), which IS implicit mul)
      out.push({ type: TT.MUL });
    }
  }
  out.push(tokens[tokens.length - 1]); // push EOF
  return out;
}

// ═══════════════════════════════════════════════════════════════════════════
// PARSER  (recursive descent)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Parses a token array produced by tokenize() into an AST.
 *
 * Grammar (simplified):
 *   equation   → additive ( ('=' | '>' | '<' | '>=' | '<=') additive )?
 *   additive   → multiplicative ( ('+' | '-') multiplicative )*
 *   multiplicative → unary ( ('*' | '/') unary )*
 *   unary      → '-' power  |  power
 *   power      → primary ('^' unary)?          // right-associative
 *   primary    → NUM | VAR | FUNC '(' argList ')' | '(' equation ')'
 *   argList    → equation (',' equation)*
 *
 * AST node shapes:
 *   { type:'Num',   value: number }
 *   { type:'Var',   name: string }
 *   { type:'Func',  name: string, args: AstNode[] }
 *   { type:'Unary', op: '-',      arg: AstNode }
 *   { type:'BinOp', op: string,   left: AstNode, right: AstNode }
 *   { type:'Eq',    left: AstNode, right: AstNode }
 *   { type:'Ineq',  rel: string,  left: AstNode, right: AstNode }
 *
 * @param  {Token[]} rawTokens  Output of tokenize()
 * @returns {AstNode}
 */
function parse(rawTokens) {
  // Run the implicit-multiplication pass first
  const tokens = insertImplicitMul(rawTokens);
  let pos = 0;

  const peek   = ()  => tokens[pos];
  const eatAny = ()  => tokens[pos++];
  const eat    = (t) => {
    if (peek().type !== t) {
      throw new Error(`Ожидался токен "${t}", получен "${peek().type}"`);
    }
    return tokens[pos++];
  };

  // equation → additive [ relop additive ]
  function equation() {
    const left = additive();

    if (peek().type === TT.EQ) {
      eatAny();
      return { type: 'Eq', left, right: additive() };
    }
    if (INEQ_TYPES.has(peek().type)) {
      const rel = eatAny().type;
      return { type: 'Ineq', rel, left, right: additive() };
    }
    return left;
  }

  // additive → multiplicative ( ('+' | '-') multiplicative )*
  function additive() {
    let node = multiplicative();
    while (peek().type === TT.PLUS || peek().type === TT.MINUS) {
      const op = eatAny().type === TT.PLUS ? '+' : '-';
      node = { type: 'BinOp', op, left: node, right: multiplicative() };
    }
    return node;
  }

  // multiplicative → unary ( ('*' | '/') unary )*
  function multiplicative() {
    let node = unary();
    while (peek().type === TT.MUL || peek().type === TT.DIV) {
      const op = eatAny().type === TT.MUL ? '*' : '/';
      node = { type: 'BinOp', op, left: node, right: unary() };
    }
    return node;
  }

  // unary → '-' power | power
  function unary() {
    if (peek().type === TT.MINUS) {
      eatAny();
      return { type: 'Unary', op: '-', arg: power() };
    }
    return power();
  }

  // power → primary ('^' unary)?  — right-associative via recursion
  function power() {
    const base = primary();
    if (peek().type === TT.POW) {
      eatAny();
      return { type: 'BinOp', op: '^', left: base, right: unary() };
    }
    return base;
  }

  // primary → NUM | VAR | FUNC '(' argList ')' | '(' equation ')'
  function primary() {
    const t = peek();

    if (t.type === TT.NUM) {
      eatAny();
      return { type: 'Num', value: t.value };
    }

    if (t.type === TT.VAR) {
      eatAny();
      return { type: 'Var', name: t.value };
    }

    // Function call: name followed by parenthesised argument list
    if (t.type === TT.FUNC) {
      eatAny();
      eat(TT.LPAREN);
      const args = argList();
      eat(TT.RPAREN);
      return { type: 'Func', name: t.value, args };
    }

    if (t.type === TT.LPAREN) {
      eatAny();
      const inner = equation();
      eat(TT.RPAREN);
      return inner;
    }

    throw new Error(`Неожиданный токен: "${t.type}" (значение: ${t.value ?? '—'})`);
  }

  // argList → equation (',' equation)*
  function argList() {
    const args = [equation()];
    while (peek().type === TT.COMMA) {
      eatAny();
      args.push(equation());
    }
    return args;
  }

  const ast = equation();
  if (peek().type !== TT.EOF) {
    throw new Error('Лишние символы в выражении');
  }
  return ast;
}

// ═══════════════════════════════════════════════════════════════════════════
// EVALUATOR
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Numerically evaluates an AST node.
 * Dispatches built-in functions; throws descriptive errors for unknowns.
 *
 * Built-in single-arg functions:
 *   sqrt, abs, sin, cos, tan, asin, acos, atan, log (log₁₀), ln, exp,
 *   ceil, floor, round, sign
 *
 * Built-in multi-arg functions:
 *   log(x, base)  →  logₐₛₑ(x)
 *   pow(base, exp)
 *   max(...args), min(...args)
 *   atan2(y, x)
 *
 * @param  {AstNode}        node
 * @param  {Record<string,number>} [vars]  Variable bindings, e.g. {x:2, y:3}
 * @returns {number}
 */
function evalNode(node, vars = {}) {
  switch (node.type) {
    case 'Num':
      return node.value;

    case 'Var':
      if (node.name in vars) return vars[node.name];
      // Well-known constants
      if (node.name === 'pi' || node.name === 'π') return Math.PI;
      if (node.name === 'e')  return Math.E;
      throw new Error(`Неизвестная переменная: "${node.name}"`);

    case 'Unary':
      return -evalNode(node.arg ?? node.args[0], vars);

    case 'Func': {
      const argVals = (node.args ?? [node.arg]).map(a => evalNode(a, vars));
      return _evalFunc(node.name, argVals);
    }

    case 'BinOp': {
      const l = evalNode(node.left, vars);
      const r = evalNode(node.right, vars);
      switch (node.op) {
        case '+': return l + r;
        case '-': return l - r;
        case '*': return l * r;
        case '/':
          if (Math.abs(r) < 1e-12) throw new Error('Деление на ноль');
          return l / r;
        case '^': return Math.pow(l, r);
      }
      break;
    }

    case 'Eq':
    case 'Ineq':
      throw new Error('Нельзя вычислить уравнение/неравенство как число');
  }
  throw new Error(`Неизвестный тип узла AST: "${node.type}"`);
}

/** Internal: dispatch a named function on evaluated numeric arguments. */
function _evalFunc(name, args) {
  const [a, b] = args;
  switch (name) {
    // ── Single-arg ───────────────────────────────────────────────────────
    case 'sqrt':
      if (a < 0) throw new Error('√ от отрицательного числа не определена в ℝ');
      return Math.sqrt(a);
    case 'abs':   return Math.abs(a);
    case 'sin':   return Math.sin(a);
    case 'cos':   return Math.cos(a);
    case 'tan':   return Math.tan(a);
    case 'asin':  return Math.asin(a);
    case 'acos':  return Math.acos(a);
    case 'atan':  return Math.atan(a);
    case 'ln':    return Math.log(a);
    case 'log':
      // log(x) = log₁₀(x) or log(x, base)
      if (args.length === 1) return Math.log10(a);
      if (args.length === 2) return Math.log(a) / Math.log(b);
      throw new Error('log() принимает 1 или 2 аргумента');
    case 'exp':   return Math.exp(a);
    case 'ceil':  return Math.ceil(a);
    case 'floor': return Math.floor(a);
    case 'round': return Math.round(a);
    case 'sign':  return Math.sign(a);
    // ── Multi-arg ────────────────────────────────────────────────────────
    case 'pow':
      if (args.length !== 2) throw new Error('pow() требует 2 аргумента');
      return Math.pow(a, b);
    case 'max':   return Math.max(...args);
    case 'min':   return Math.min(...args);
    case 'atan2':
      if (args.length !== 2) throw new Error('atan2() требует 2 аргумента');
      return Math.atan2(a, b);
    default:
      throw new Error(`Функция "${name}()" не поддерживается`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// AST → LaTeX RENDERER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Converts an AST node back to a LaTeX string.
 * Handles all standard operators, known function pretty-printing,
 * and falls back to \operatorname{name}(...) for unknown functions.
 *
 * @param  {AstNode} node
 * @returns {string}
 */
function astToLatex(node) {
  if (!node) return '?';

  switch (node.type) {
    case 'Num':
      return fmtNum(node.value);

    case 'Var': {
      // Render well-known constant names in LaTeX
      const CONST_TEX = { pi: '\\pi', e: 'e' };
      return CONST_TEX[node.name] ?? node.name;
    }

    case 'Unary': {
      const s = astToLatex(node.arg ?? node.args?.[0]);
      const needsParen = (node.arg ?? node.args?.[0]).type === 'BinOp';
      return needsParen ? `-(${s})` : `-${s}`;
    }

    case 'Func': {
      const args = node.args ?? [node.arg];
      const argLatex = args.map(astToLatex);
      return _funcToLatex(node.name, argLatex);
    }

    case 'BinOp':
      return _binopToLatex(node);

    case 'Eq':
      return `${astToLatex(node.left)} = ${astToLatex(node.right)}`;

    case 'Ineq':
      return `${astToLatex(node.left)} ${INEQ_LATEX[node.rel] ?? node.rel} ${astToLatex(node.right)}`;
  }
  return '?';
}

/** Render a function call to LaTeX with special cases for common functions. */
function _funcToLatex(name, argLatex) {
  switch (name) {
    case 'sqrt':
      return `\\sqrt{${argLatex[0]}}`;
    case 'abs':
      return `\\left|${argLatex[0]}\\right|`;
    case 'log':
      if (argLatex.length === 2) return `\\log_{${argLatex[1]}}{${argLatex[0]}}`;
      return `\\log{${argLatex[0]}}`;
    case 'ln':   return `\\ln{${argLatex[0]}}`;
    case 'sin':  return `\\sin{${argLatex[0]}}`;
    case 'cos':  return `\\cos{${argLatex[0]}}`;
    case 'tan':  return `\\tan{${argLatex[0]}}`;
    case 'asin': return `\\arcsin{${argLatex[0]}}`;
    case 'acos': return `\\arccos{${argLatex[0]}}`;
    case 'atan': return `\\arctan{${argLatex[0]}}`;
    case 'exp':  return `e^{${argLatex[0]}}`;
    case 'floor': return `\\lfloor ${argLatex[0]} \\rfloor`;
    case 'ceil':  return `\\lceil ${argLatex[0]} \\rceil`;
    case 'max':  return `\\max\\left(${argLatex.join(', ')}\\right)`;
    case 'min':  return `\\min\\left(${argLatex.join(', ')}\\right)`;
    // Unknown function → generic \operatorname
    default:
      return `\\operatorname{${name}}\\left(${argLatex.join(', ')}\\right)`;
  }
}

/** Render a BinOp node to LaTeX, handling operator precedence and parens. */
function _binopToLatex(node) {
  const op = node.op;

  if (op === '/') {
    return `\\frac{${astToLatex(node.left)}}{${astToLatex(node.right)}}`;
  }

  if (op === '^') {
    const base = astToLatex(node.left);
    const exp  = astToLatex(node.right);
    // Wrap base in braces if it's a compound expression
    const needsParens = node.left.type === 'BinOp' || node.left.type === 'Unary';
    return `${needsParens ? `(${base})` : `{${base}}`}^{${exp}}`;
  }

  const l = astToLatex(node.left);
  const r = astToLatex(node.right);

  if (op === '*') {
    // Coefficient × variable: suppress the × symbol (2x not 2 \cdot x)
    if (node.left.type === 'Num' && node.right.type === 'Var') {
      return `${fmtNum(node.left.value)}${node.right.name}`;
    }
    const lp = node.left.type  === 'BinOp' && ['+', '-'].includes(node.left.op);
    const rp = node.right.type === 'BinOp' && ['+', '-'].includes(node.right.op);
    return `${lp ? `\\left(${l}\\right)` : l} \\cdot ${rp ? `\\left(${r}\\right)` : r}`;
  }

  if (op === '+') {
    // Absorb "a + -b" → "a - b"
    if (node.right.type === 'Num'   && node.right.value < 0) return `${l} - ${fmtNum(-node.right.value)}`;
    if (node.right.type === 'Unary' && node.right.op === '-') return `${l} - ${astToLatex(node.right.arg ?? node.right.args?.[0])}`;
    return `${l} + ${r}`;
  }

  if (op === '-') {
    const needsParen = (node.right.type === 'BinOp' && ['+', '-'].includes(node.right.op))
                    || node.right.type === 'Unary';
    return `${l} - ${needsParen ? `\\left(${r}\\right)` : r}`;
  }

  return `${l} ${op} ${r}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// NUMBER FORMATTING UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Formats a number as a LaTeX-safe string.
 *   Integers → "42"
 *   Simple fractions (denominator ≤ 1000) → "\frac{1}{3}"
 *   Otherwise → rounded decimal
 *
 * @param  {number} n
 * @returns {string}
 */
function fmtNum(n) {
  if (Math.abs(n) < 1e-10) return '0';
  const r = Math.round(n * 1e10) / 1e10;
  if (Number.isInteger(r)) return String(r);
  const f = toFrac(r);
  if (f) {
    const [num, den] = f;
    if (num < 0) return `-\\frac{${-num}}{${den}}`;
    return `\\frac{${num}}{${den}}`;
  }
  return r.toFixed(4).replace(/\.?0+$/, '');
}

/**
 * Formats √D as LaTeX, simplifying if D is a perfect square.
 * @param  {number} D
 * @returns {string}
 */
function fmtSqrt(D) {
  if (Math.abs(D) < 1e-10) return '0';
  const sq  = Math.sqrt(D);
  const rnd = Math.round(sq);
  if (Math.abs(rnd * rnd - D) < 1e-9) return String(rnd);
  const Di = Math.round(D * 1e9) / 1e9;
  return Number.isInteger(Di) ? `\\sqrt{${Di}}` : `\\sqrt{${fmtNum(D)}}`;
}

/**
 * Attempts to express x as a simple fraction p/q (|q| ≤ 1000).
 * @param  {number}             x
 * @returns {[number,number]|null}
 */
function toFrac(x) {
  for (let d = 1; d <= 1000; d++) {
    const n = Math.round(x * d);
    if (Math.abs(n / d - x) < 1e-8 && d !== 1) return [n, d];
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════
// ARITHMETIC HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/** Greatest common divisor (always positive). */
function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
  return a || 1;
}

/** Least common multiple. */
function lcm(a, b) {
  if (!a || !b) return 0;
  return Math.abs((a / gcd(a, b)) * b);
}

// ═══════════════════════════════════════════════════════════════════════════
// GLOBAL EXPORTS — ensure all public APIs land on window in every environment
// (Android WebView, sandboxed iframes, VS Code Live Preview, etc.)
// ═══════════════════════════════════════════════════════════════════════════
(function _exportParserGlobals() {
  const g = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  g.tokenize    = tokenize;
  g.parse       = parse;
  g.evalNode    = evalNode;
  g.astToLatex  = astToLatex;
  g.fmtNum      = fmtNum;
  g.fmtSqrt     = fmtSqrt;
  g.gcd         = gcd;
  g.lcm         = lcm;
  g.toFrac      = toFrac;
  g.TT          = TT;
  g.INEQ_TYPES  = INEQ_TYPES;
  g.INEQ_LATEX  = INEQ_LATEX;
  g.INEQ_FLIP   = INEQ_FLIP;
})();

/**
 * modules/simplifier.js — Reckoner
 * ─────────────────────────────────────────────────────────────────────────────
 * Expression simplification: bracket expansion, constant folding, like-term
 * collection, and polynomial normalisation — all with step-by-step tracing.
 *
 * Exported API
 *   class Simplifier
 *     simplify(ast)                → AstNode  (simplified AST, no steps)
 *     simplifyWithSteps(ast)       → Step[]   (full step trace)
 *     toPolynomial(ast)            → PolyMap  ({ degree: coeff, … })
 *     toBilinear(ast)              → { x, y, c }  (for 2-var linear exprs)
 *     polyToLatex(polyMap)         → string   (LaTeX of polynomial)
 *     bilinearToLatex(a, b, c)     → string   (LaTeX of ax + by = c)
 *
 *   Step shape: { description: string, formula: string, ast?: AstNode }
 *
 * Design notes
 *   • The Simplifier class is self-contained: it only imports utilities from
 *     parser.js and carries no global mutable state — each instance is
 *     independent and reentrant.
 *   • simplify() is a pure function over AST nodes; it never mutates in place.
 *   • The step tracer works by running simplify() at each logical stage and
 *     comparing the result to the previous state; a step is only emitted when
 *     the expression actually changed.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ═══════════════════════════════════════════════════════════════════════════
// HELPER: shallow AST equality (by LaTeX serialisation — simple but reliable)
// ═══════════════════════════════════════════════════════════════════════════

function astEqual(a, b) {
  try { return astToLatex(a) === astToLatex(b); } catch { return false; }
}

// ═══════════════════════════════════════════════════════════════════════════
// POLYNOMIAL ARITHMETIC (internal)
// ═══════════════════════════════════════════════════════════════════════════

/** Multiply two polynomial maps: { degree → coefficient }. */
function polyMul(p1, p2) {
  const result = {};
  for (const [d1, c1] of Object.entries(p1)) {
    for (const [d2, c2] of Object.entries(p2)) {
      const deg = Number(d1) + Number(d2);
      result[deg] = (result[deg] ?? 0) + c1 * c2;
    }
  }
  return result;
}

/** Returns the highest degree with a non-zero coefficient. */
function polyMaxDegree(p) {
  let m = 0;
  for (const [d, c] of Object.entries(p)) {
    if (Math.abs(c) > 1e-10) m = Math.max(m, Number(d));
  }
  return m;
}

// ═══════════════════════════════════════════════════════════════════════════
// SIMPLIFIER CLASS
// ═══════════════════════════════════════════════════════════════════════════

class Simplifier {

  // ─── Public: pure simplification ────────────────────────────────────────

  /**
   * Fully simplifies an AST node in one pass.
   * Applies, in recursive order:
   *   1. Constant folding          (2 + 3  →  5)
   *   2. Known-value functions     (sqrt(25) → 5, abs(-3) → 3)
   *   3. Distributive expansion    (2*(x+1) → 2*x + 2)
   *   4. Bracket subtraction       (a-(b+c) → a-b-c)
   *   5. Double-negation           (--x → x)
   *   6. Identity elimination      (x*1, x+0, x^1, x^0 → …)
   *
   * @param  {AstNode} node
   * @returns {AstNode}  New simplified node (input is never mutated)
   */
  simplify(node) {
    if (!node) throw new Error(T('err_empty_ast'));
    return this._simplify(node);
  }

  /**
   * Simplifies an expression and returns an array of human-readable steps.
   * Each step records what transformation was applied and the resulting formula.
   *
   * @param  {AstNode} ast   Root AST node (expression, equation, or inequality)
   * @returns {Step[]}
   */
  simplifyWithSteps(ast) {
    const steps = [];
    const push = (description, node) =>
      steps.push({ description, formula: astToLatex(node), ast: node });
    const pushTex = (description, formula, node = null) =>
      steps.push({ description, formula, ...(node ? { ast: node } : {}) });

    // ── Step 0: original expression ─────────────────────────────────────
    push(T('Исходное выражение','Original expression','Ausgangsausdruck'), ast);

    // ── Step 1: evaluate any pure numeric sub-expressions ───────────────
    const afterConst = this._foldConstants(ast);
    if (!astEqual(afterConst, ast)) {
      push(T('Вычисляем числовые подвыражения','Evaluate numeric sub-expressions','Numerische Teilausdrücke auswerten'), afterConst);
    }

    // ── Step 2: expand brackets (distributive law) ──────────────────────
    const afterExpand = this._expandBrackets(afterConst);
    if (!astEqual(afterExpand, afterConst)) {
      push(T('Раскрываем скобки','Expand brackets','Klammern auflösen'), afterExpand);
    }

    // ── Step 3: fold constants again after expansion ─────────────────────
    const afterFold2 = this._foldConstants(afterExpand);
    if (!astEqual(afterFold2, afterExpand)) {
      push(T('Вычисляем числовые части','Evaluate numeric parts','Numerische Teile auswerten'), afterFold2);
    }

    // ── Step 4: simplify identities (×1, +0, ^0, ^1, etc.) ─────────────
    const afterIdentity = this._simplifyIdentities(afterFold2);
    if (!astEqual(afterIdentity, afterFold2)) {
      push(T('Упрощаем тождественные выражения','Simplify identities','Identitäten vereinfachen'), afterIdentity);
    }

    // ── Step 5: collect like terms ───────────────────────────────────────
    // Try to extract polynomial and show combining step with breakdown
    try {
      const poly = this._extractPolynomial(afterIdentity);
      const degrees = Object.keys(poly).map(Number).filter(d => Math.abs(poly[d]) > 1e-12).sort((a, b) => b - a);

      // Build a "show the grouped sums" formula: e.g. (2+42-2)x
      const grouped = this._buildGroupedLatex(afterIdentity, poly, degrees);
      const collected = this.polyToLatex(poly);

      if (grouped && grouped !== astToLatex(afterIdentity) && grouped !== collected) {
        pushTex(T('Группируем подобные слагаемые','Group like terms','Gleiche Terme gruppieren'), grouped);
      }
      if (collected !== astToLatex(afterIdentity)) {
        pushTex(T('Складываем коэффициенты подобных слагаемых','Combine like-term coefficients','Koeffizienten gleicher Terme zusammenfassen'), collected);
      }
    } catch { /* не полином — пропускаем */ }

    // ── Step 6: full recursive pass ──────────────────────────────────────
    const final = this._simplify(afterIdentity);
    if (!astEqual(final, afterIdentity)) {
      // Only show if not already shown by like-terms step
      const finalTex = astToLatex(final);
      const lastTex  = steps[steps.length - 1]?.formula;
      if (finalTex !== lastTex) {
        push(T('Окончательное упрощение','Final simplification','Abschließende Vereinfachung'), final);
      }
    }

    // ── Mark last step as final ──────────────────────────────────────────
    if (steps.length > 0) {
      steps[steps.length - 1].isFinal = true;
    }

    return steps;
  }

  /**
   * Builds a LaTeX string that shows like-term grouping, e.g. (2 + 42 - 2)x.
   * Collects coefficient contributions per degree from the AST flat term list.
   */
  _buildGroupedLatex(node, poly, degrees) {
    // Collect flat list of terms: [{coef, deg}]
    const terms = [];
    const _flatten = (n, sign = 1) => {
      if (n.type === 'BinOp' && (n.op === '+' || n.op === '-')) {
        _flatten(n.left, sign);
        _flatten(n.right, n.op === '-' ? -sign : sign);
        return;
      }
      // Leaf: try to extract its polynomial
      try {
        const p = this._extractPolynomial(n);
        for (const [d, c] of Object.entries(p)) {
          if (Math.abs(c) > 1e-12) terms.push({ deg: Number(d), coef: c * sign });
        }
      } catch {}
    };
    _flatten(node);

    // Group by degree
    const byDeg = {};
    for (const { deg, coef } of terms) {
      (byDeg[deg] = byDeg[deg] || []).push(coef);
    }

    // Only useful if some degree has ≥2 terms
    const hasMerge = Object.values(byDeg).some(arr => arr.length > 1);
    if (!hasMerge) return null;

    // Build LaTeX: (c1 + c2 + ...)x^n for each degree
    const parts = [];
    for (const deg of degrees) {
      const arr = byDeg[deg] || [poly[deg]];
      if (arr.length === 1) {
        // Single term — render normally
        parts.push(this._termToLatex(arr[0], deg, 'x', parts.length === 0));
      } else {
        // Multiple terms — show sum in parens
        const inner = arr.map((c, i) => {
          const sign = i === 0 ? (c < 0 ? '-' : '') : (c < 0 ? ' - ' : ' + ');
          return sign + fmtNum(Math.abs(c));
        }).join('');
        const varPart = deg === 0 ? '' : deg === 1 ? 'x' : `x^{${deg}}`;
        const sign = parts.length > 0 && poly[deg] >= 0 ? ' + ' : parts.length > 0 ? ' - ' : '';
        if (deg === 0) {
          parts.push(`${sign}(${inner})`);
        } else {
          parts.push(`${sign}(${inner})${varPart}`);
        }
      }
    }
    return parts.join('');
  }

  // ─── Public: polynomial extraction ──────────────────────────────────────

  /**
   * Extracts a single-variable polynomial in x from an AST.
   * Returns a map of { degree: coefficient }, e.g. 3x²-2x+1 → {2:3, 1:-2, 0:1}.
   *
   * Supports: constants, x, arithmetic operators, integer powers, sqrt/abs of
   *   constants.  Throws if a non-polynomial expression is detected.
   *
   * @param  {AstNode} node
   * @returns {PolyMap}
   */
  toPolynomial(node) {
    return this._extractPolynomial(node);
  }

  /**
   * Extracts a bilinear expression in {x, y} from an AST.
   * Returns { x: coefX, y: coefY, c: constant }  (i.e. x·coefX + y·coefY + c).
   *
   * @param  {AstNode} node
   * @returns {{ x: number, y: number, c: number }}
   */
  toBilinear(node) {
    return this._extractBilinear(node);
  }

  // ─── Public: LaTeX formatters for polynomial output ──────────────────────

  /**
   * Renders a polynomial map as a LaTeX string.
   * @param  {PolyMap} poly
   * @param  {string}  [varName='x']
   * @returns {string}
   */
  polyToLatex(poly, varName = 'x') {
    const degrees = Object.keys(poly)
      .map(Number)
      .filter(d => Math.abs(poly[d]) > 1e-10)
      .sort((a, b) => b - a);

    if (degrees.length === 0) return '0';

    const parts = [];
    for (const d of degrees) {
      const c = poly[d];
      parts.push(this._termToLatex(c, d, varName, parts.length === 0));
    }
    return parts.join(' ');
  }

  /**
   * Renders ax + by = c as LaTeX.
   * @param  {number} a  Coefficient of x
   * @param  {number} b  Coefficient of y
   * @param  {number} c  Right-hand side constant
   * @returns {string}
   */
  bilinearToLatex(a, b, c) {
    const parts = [];
    if (Math.abs(a) > 1e-10) {
      if      (a ===  1) parts.push('x');
      else if (a === -1) parts.push('-x');
      else               parts.push(`${fmtNum(a)}x`);
    }
    if (Math.abs(b) > 1e-10) {
      if (parts.length === 0) {
        if      (b ===  1) parts.push('y');
        else if (b === -1) parts.push('-y');
        else               parts.push(`${fmtNum(b)}y`);
      } else {
        if      (b ===  1) parts.push('+ y');
        else if (b === -1) parts.push('- y');
        else if (b > 0)    parts.push(`+ ${fmtNum(b)}y`);
        else               parts.push(`- ${fmtNum(Math.abs(b))}y`);
      }
    }
    return `${parts.join(' ') || '0'} = ${fmtNum(c)}`;
  }

  // ─── Private: recursive simplification passes ────────────────────────────

  /** Full recursive simplification (all rules in one pass). */
  _simplify(node) {
    if (!node) throw new Error('Пустой узел');
    if (node.type === 'Num' || node.type === 'Var') return node;

    // Recurse into Eq / Ineq
    if (node.type === 'Eq')   return { type: 'Eq',   left: this._simplify(node.left), right: this._simplify(node.right) };
    if (node.type === 'Ineq') return { type: 'Ineq', rel: node.rel, left: this._simplify(node.left), right: this._simplify(node.right) };

    // Functions
    if (node.type === 'Func') {
      const args = (node.args ?? [node.arg]).map(a => this._simplify(a));
      // Constant-fold known single-arg functions
      if (args.length === 1 && args[0].type === 'Num') {
        const v = args[0].value;
        if (node.name === 'sqrt') {
          if (v < 0) throw new Error('√ от отрицательного числа');
          return { type: 'Num', value: Math.sqrt(v) };
        }
        if (node.name === 'abs') return { type: 'Num', value: Math.abs(v) };
      }
      return { type: 'Func', name: node.name, args };
    }

    // Unary minus
    if (node.type === 'Unary') {
      const arg = this._simplify(node.arg ?? node.args?.[0]);
      // --x → x
      if (arg.type === 'Unary' && arg.op === '-') return this._simplify(arg.arg ?? arg.args?.[0]);
      // -(a+b) → -a + -b  (distribute)
      if (arg.type === 'BinOp' && arg.op === '+')
        return this._simplify({ type: 'BinOp', op: '-',
          left: { type: 'Unary', op: '-', arg: arg.left },
          right: arg.right });
      // -(a-b) → -a + b
      if (arg.type === 'BinOp' && arg.op === '-')
        return this._simplify({ type: 'BinOp', op: '+',
          left: { type: 'Unary', op: '-', arg: arg.left },
          right: arg.right });
      if (arg.type === 'Num') return { type: 'Num', value: -arg.value };
      return { type: 'Unary', op: '-', arg };
    }

    // BinOp
    if (node.type === 'BinOp') {
      return this._simplifyBinOp(node.op, node.left, node.right);
    }

    throw new Error(`Неизвестный тип узла: "${node.type}"`);
  }

  /** Simplify a BinOp node after recursing into children. */
  _simplifyBinOp(op, rawLeft, rawRight) {
    const left  = this._simplify(rawLeft);
    const right = this._simplify(rawRight);
    const lNum  = left.type  === 'Num';
    const rNum  = right.type === 'Num';
    const lV    = lNum ? left.value  : null;
    const rV    = rNum ? right.value : null;

    // ── Constant folding ────────────────────────────────────────────────
    if (lNum && rNum) {
      switch (op) {
        case '+': return num(lV + rV);
        case '-': return num(lV - rV);
        case '*': return num(lV * rV);
        case '/':
          if (Math.abs(rV) < 1e-12) throw new Error('Деление на ноль');
          return num(lV / rV);
        case '^': return num(Math.pow(lV, rV));
      }
    }

    // ── Multiplication rules ─────────────────────────────────────────────
    if (op === '*') {
      if (lNum && Math.abs(lV) < 1e-12) return num(0); // 0 * x = 0
      if (rNum && Math.abs(rV) < 1e-12) return num(0); // x * 0 = 0
      if (lNum && lV === 1) return right;               // 1 * x = x
      if (rNum && rV === 1) return left;                // x * 1 = x
      if (lNum && lV === -1) return this._simplify({ type: 'Unary', op: '-', arg: right }); // -1*x = -x
      if (rNum && rV === -1) return this._simplify({ type: 'Unary', op: '-', arg: left  });

      // Distribute: a*(b+c) → a*b + a*c  and  (a+b)*c → a*c + b*c
      if (lNum && right.type === 'BinOp' && ['+', '-'].includes(right.op))
        return this._simplify({ type: 'BinOp', op: right.op,
          left:  { type: 'BinOp', op: '*', left, right: right.left  },
          right: { type: 'BinOp', op: '*', left, right: right.right } });
      if (rNum && left.type === 'BinOp' && ['+', '-'].includes(left.op))
        return this._simplify({ type: 'BinOp', op: left.op,
          left:  { type: 'BinOp', op: '*', left: left.left,  right },
          right: { type: 'BinOp', op: '*', left: left.right, right } });
    }

    // ── Addition / subtraction identities ───────────────────────────────
    if (op === '+') {
      if (lNum && Math.abs(lV) < 1e-12) return right; // 0+x = x
      if (rNum && Math.abs(rV) < 1e-12) return left;  // x+0 = x
      // x + (-y) → x - y
      if (right.type === 'Unary' && right.op === '-')
        return this._simplifyBinOp('-', left, right.arg ?? right.args?.[0]);
    }
    if (op === '-') {
      if (rNum && Math.abs(rV) < 1e-12) return left;  // x-0 = x
      if (lNum && Math.abs(lV) < 1e-12)               // 0-x = -x
        return this._simplify({ type: 'Unary', op: '-', arg: right });
      // a-(b+c) → a-b-c
      if (right.type === 'BinOp' && right.op === '+')
        return this._simplify({ type: 'BinOp', op: '-',
          left: { type: 'BinOp', op: '-', left, right: right.left },
          right: right.right });
      // a-(b-c) → a-b+c
      if (right.type === 'BinOp' && right.op === '-')
        return this._simplify({ type: 'BinOp', op: '+',
          left: { type: 'BinOp', op: '-', left, right: right.left },
          right: right.right });
      // x - (-y) → x + y
      if (right.type === 'Unary' && right.op === '-')
        return this._simplifyBinOp('+', left, right.arg ?? right.args?.[0]);
    }

    // ── Power identities ─────────────────────────────────────────────────
    if (op === '^') {
      if (rNum && rV === 0) return num(1);  // x^0 = 1
      if (rNum && rV === 1) return left;    // x^1 = x
      if (lNum && Math.abs(lV - 1) < 1e-12) return num(1);   // 1^n = 1
      if (lNum && Math.abs(lV) < 1e-12 && rV > 0) return num(0); // 0^n = 0
    }

    return { type: 'BinOp', op, left, right };
  }

  // ─── Private: targeted single-pass transformations ───────────────────────

  /** Pass 1: fold only constant sub-expressions (no bracket expansion). */
  _foldConstants(node) {
    if (!node) return node;
    if (node.type === 'Num' || node.type === 'Var') return node;

    if (node.type === 'Eq')   return { type: 'Eq',   left: this._foldConstants(node.left), right: this._foldConstants(node.right) };
    if (node.type === 'Ineq') return { type: 'Ineq', rel: node.rel, left: this._foldConstants(node.left), right: this._foldConstants(node.right) };

    if (node.type === 'Unary') {
      const arg = this._foldConstants(node.arg ?? node.args?.[0]);
      if (arg.type === 'Num') return num(-arg.value);
      return { type: 'Unary', op: '-', arg };
    }

    if (node.type === 'Func') {
      const args = (node.args ?? [node.arg]).map(a => this._foldConstants(a));
      if (args.every(a => a.type === 'Num')) {
        const vals = args.map(a => a.value);
        try {
          const result = _evalFuncDirect(node.name, vals);
          return num(result);
        } catch { /* not foldable — return as-is */ }
      }
      return { type: 'Func', name: node.name, args };
    }

    if (node.type === 'BinOp') {
      const left  = this._foldConstants(node.left);
      const right = this._foldConstants(node.right);
      if (left.type === 'Num' && right.type === 'Num') {
        const l = left.value, r = right.value;
        switch (node.op) {
          case '+': return num(l + r);
          case '-': return num(l - r);
          case '*': return num(l * r);
          case '/':
            if (Math.abs(r) < 1e-12) throw new Error('Деление на ноль');
            return num(l / r);
          case '^': return num(Math.pow(l, r));
        }
      }
      return { type: 'BinOp', op: node.op, left, right };
    }
    return node;
  }

  /** Pass 2: expand brackets only (no constant folding). */
  _expandBrackets(node) {
    if (!node) return node;
    if (node.type === 'Num' || node.type === 'Var') return node;

    if (node.type === 'Eq')   return { type: 'Eq',   left: this._expandBrackets(node.left), right: this._expandBrackets(node.right) };
    if (node.type === 'Ineq') return { type: 'Ineq', rel: node.rel, left: this._expandBrackets(node.left), right: this._expandBrackets(node.right) };

    if (node.type === 'Unary') {
      const arg = this._expandBrackets(node.arg ?? node.args?.[0]);
      return { type: 'Unary', op: '-', arg };
    }

    if (node.type === 'Func') {
      const args = (node.args ?? [node.arg]).map(a => this._expandBrackets(a));
      return { type: 'Func', name: node.name, args };
    }

    if (node.type === 'BinOp') {
      const left  = this._expandBrackets(node.left);
      const right = this._expandBrackets(node.right);

      if (node.op === '*') {
        // a*(b±c) → a*b ± a*c
        if (right.type === 'BinOp' && ['+', '-'].includes(right.op))
          return this._expandBrackets({ type: 'BinOp', op: right.op,
            left:  { type: 'BinOp', op: '*', left, right: right.left  },
            right: { type: 'BinOp', op: '*', left, right: right.right } });
        // (a±b)*c → a*c ± b*c
        if (left.type === 'BinOp' && ['+', '-'].includes(left.op))
          return this._expandBrackets({ type: 'BinOp', op: left.op,
            left:  { type: 'BinOp', op: '*', left: left.left,  right },
            right: { type: 'BinOp', op: '*', left: left.right, right } });
        // (a±b)*(c±d) — both sides are sums: distribute left into right
        if (left.type === 'BinOp'  && ['+', '-'].includes(left.op) &&
            right.type === 'BinOp' && ['+', '-'].includes(right.op))
          return this._expandBrackets({ type: 'BinOp', op: left.op,
            left:  { type: 'BinOp', op: '*', left: left.left,  right },
            right: { type: 'BinOp', op: '*', left: left.right, right } });
      }

      // a-(b+c) → a-b-c  ;  a-(b-c) → a-b+c
      if (node.op === '-' && right.type === 'BinOp') {
        if (right.op === '+')
          return this._expandBrackets({ type: 'BinOp', op: '-',
            left: { type: 'BinOp', op: '-', left, right: right.left },
            right: right.right });
        if (right.op === '-')
          return this._expandBrackets({ type: 'BinOp', op: '+',
            left: { type: 'BinOp', op: '-', left, right: right.left },
            right: right.right });
      }

      return { type: 'BinOp', op: node.op, left, right };
    }

    return node;
  }

  /** Pass 3: eliminate multiplicative/additive identities without expansion. */
  _simplifyIdentities(node) {
    if (!node) return node;
    if (node.type === 'Num' || node.type === 'Var') return node;

    if (node.type === 'Eq')   return { type: 'Eq',   left: this._simplifyIdentities(node.left), right: this._simplifyIdentities(node.right) };
    if (node.type === 'Ineq') return { type: 'Ineq', rel: node.rel, left: this._simplifyIdentities(node.left), right: this._simplifyIdentities(node.right) };

    if (node.type === 'Unary') {
      const arg = this._simplifyIdentities(node.arg ?? node.args?.[0]);
      if (arg.type === 'Unary' && arg.op === '-') return this._simplifyIdentities(arg.arg ?? arg.args?.[0]);
      return { type: 'Unary', op: '-', arg };
    }

    if (node.type === 'Func') {
      const args = (node.args ?? [node.arg]).map(a => this._simplifyIdentities(a));
      return { type: 'Func', name: node.name, args };
    }

    if (node.type === 'BinOp') {
      const op    = node.op;
      const left  = this._simplifyIdentities(node.left);
      const right = this._simplifyIdentities(node.right);
      const lNum  = left.type  === 'Num', lV = lNum ? left.value  : null;
      const rNum  = right.type === 'Num', rV = rNum ? right.value : null;

      if (op === '*') {
        if (lNum && lV === 1)  return right;
        if (rNum && rV === 1)  return left;
        if (lNum && lV === 0)  return num(0);
        if (rNum && rV === 0)  return num(0);
        if (lNum && lV === -1) return { type: 'Unary', op: '-', arg: right };
        if (rNum && rV === -1) return { type: 'Unary', op: '-', arg: left  };
      }
      if (op === '+') {
        if (lNum && Math.abs(lV) < 1e-12) return right;
        if (rNum && Math.abs(rV) < 1e-12) return left;
      }
      if (op === '-') {
        if (rNum && Math.abs(rV) < 1e-12) return left;
        if (lNum && Math.abs(lV) < 1e-12) return { type: 'Unary', op: '-', arg: right };
      }
      if (op === '^') {
        if (rNum && rV === 1) return left;
        if (rNum && rV === 0) return num(1);
        if (lNum && Math.abs(lV - 1) < 1e-12) return num(1);
      }
      return { type: 'BinOp', op, left, right };
    }

    return node;
  }

  // ─── Private: polynomial and bilinear extraction ─────────────────────────

  /**
   * Extracts a univariate polynomial in x from an AST.
   * Returns { degree: coefficient } map.
   */
  _extractPolynomial(node) {
    if (node.type === 'Num') return { 0: node.value };

    if (node.type === 'Func') {
      const args = node.args ?? [node.arg];
      const argPoly = this._extractPolynomial(args[0]);
      const nz = Object.entries(argPoly).filter(([, c]) => Math.abs(c) > 1e-12);
      // Constant argument only
      if (nz.length === 1 && Number(nz[0][0]) === 0) {
        const v = nz[0][1];
        if (node.name === 'sqrt') {
          if (v < 0) throw new Error(T('err_sqrt_negative'));
          return { 0: Math.sqrt(v) };
        }
        if (node.name === 'abs') return { 0: Math.abs(v) };
      }
      throw new Error(T('err_func_not_polynomial', { name: node.name }));
    }

    if (node.type === 'Var') {
      if (node.name === 'x') return { 1: 1 };
      throw new Error(T('err_var_use_x', { name: node.name }));
    }

    if (node.type === 'Unary') {
      const p = this._extractPolynomial(node.arg ?? node.args?.[0]);
      return Object.fromEntries(Object.entries(p).map(([d, c]) => [d, -c]));
    }

    if (node.type === 'BinOp') {
      const op = node.op;
      if (op === '+' || op === '-') {
        const l = this._extractPolynomial(node.left);
        const r = this._extractPolynomial(node.right);
        const res = { ...l };
        for (const [d, c] of Object.entries(r)) {
          const deg = Number(d);
          res[deg] = (res[deg] ?? 0) + (op === '+' ? c : -c);
        }
        return res;
      }
      if (op === '*') return polyMul(this._extractPolynomial(node.left), this._extractPolynomial(node.right));
      if (op === '/') {
        const l = this._extractPolynomial(node.left);
        const r = this._extractPolynomial(node.right);
        const rNz = Object.entries(r).filter(([, c]) => Math.abs(c) > 1e-12);
        if (rNz.length !== 1 || Number(rNz[0][0]) !== 0)
          throw new Error(T('err_var_in_denominator'));
        const div = rNz[0][1];
        if (Math.abs(div) < 1e-12) throw new Error(T('err_division_by_zero'));
        return Object.fromEntries(Object.entries(l).map(([d, c]) => [d, c / div]));
      }
      if (op === '^') {
        const l = this._extractPolynomial(node.left);
        const r = this._extractPolynomial(node.right);
        const rNz = Object.entries(r).filter(([, c]) => Math.abs(c) > 1e-12);
        if (rNz.length !== 1 || Number(rNz[0][0]) !== 0)
          throw new Error(T('err_var_in_exponent'));
        const exp = rNz[0][1];
        if (!Number.isInteger(exp) || exp < 0)
          throw new Error(T('err_exponent_nonneg_int'));
        let res = { 0: 1 };
        for (let k = 0; k < exp; k++) res = polyMul(res, l);
        return res;
      }
    }

    throw new Error(T('err_not_polynomial'));
  }

  /**
   * Extracts a bilinear expression ax + by + c from an AST.
   * Returns { x: a, y: b, c }.
   */
  _extractBilinear(node) {
    if (node.type === 'Num') return { x: 0, y: 0, c: node.value };
    if (node.type === 'Var') {
      if (node.name === 'x') return { x: 1, y: 0, c: 0 };
      if (node.name === 'y') return { x: 0, y: 1, c: 0 };
      throw new Error(T('err_unknown_var_system', { name: node.name }));
    }
    if (node.type === 'Func') {
      const args = node.args ?? [node.arg];
      const inner = this._extractBilinear(args[0]);
      if (Math.abs(inner.x) < 1e-12 && Math.abs(inner.y) < 1e-12) {
        const v = inner.c;
        if (node.name === 'sqrt') { if (v < 0) throw new Error(T('err_sqrt_negative')); return { x: 0, y: 0, c: Math.sqrt(v) }; }
        if (node.name === 'abs')  return { x: 0, y: 0, c: Math.abs(v) };
      }
      throw new Error(T('err_func_not_supported_system', { name: node.name }));
    }
    if (node.type === 'Unary') {
      const p = this._extractBilinear(node.arg ?? node.args?.[0]);
      return { x: -p.x, y: -p.y, c: -p.c };
    }
    if (node.type === 'BinOp') {
      const op = node.op;
      if (op === '+' || op === '-') {
        const l = this._extractBilinear(node.left);
        const r = this._extractBilinear(node.right);
        const s = op === '+' ? 1 : -1;
        return { x: l.x + s * r.x, y: l.y + s * r.y, c: l.c + s * r.c };
      }
      if (op === '*') {
        const l = this._extractBilinear(node.left);
        const r = this._extractBilinear(node.right);
        const lConst = Math.abs(l.x) < 1e-12 && Math.abs(l.y) < 1e-12;
        const rConst = Math.abs(r.x) < 1e-12 && Math.abs(r.y) < 1e-12;
        if (lConst) return { x: l.c * r.x, y: l.c * r.y, c: l.c * r.c };
        if (rConst) return { x: r.c * l.x, y: r.c * l.y, c: r.c * l.c };
        throw new Error(T('err_nonlinear_in_system'));
      }
      if (op === '/') {
        const l = this._extractBilinear(node.left);
        const r = this._extractBilinear(node.right);
        if (Math.abs(r.x) > 1e-12 || Math.abs(r.y) > 1e-12)
          throw new Error(T('err_var_in_denom_system'));
        const d = r.c;
        if (Math.abs(d) < 1e-12) throw new Error(T('err_division_by_zero'));
        return { x: l.x / d, y: l.y / d, c: l.c / d };
      }
    }
    throw new Error(T('err_parse_system_eq'));
  }

  // ─── Private: LaTeX term formatter ───────────────────────────────────────

  /** Renders one polynomial term (coefficient × variable^degree) as LaTeX. */
  _termToLatex(coeff, degree, varName, isFirst) {
    const absC = Math.abs(coeff);
    const sign = coeff < 0 ? (isFirst ? '-' : '- ') : (isFirst ? '' : '+ ');

    let varPart;
    if (degree === 0) {
      varPart = fmtNum(absC);
    } else if (degree === 1) {
      varPart = absC === 1 ? varName : `${fmtNum(absC)}${varName}`;
    } else {
      varPart = absC === 1 ? `${varName}^{${degree}}` : `${fmtNum(absC)}${varName}^{${degree}}`;
    }

    return `${sign}${varPart}`;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// SMALL HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/** Shorthand: creates a Num node. */
function num(v) { return { type: 'Num', value: v }; }

/** Evaluate a named function on pre-computed numeric args (mirrors evalNode logic). */
function _evalFuncDirect(name, args) {
  const [a, b] = args;
  switch (name) {
    case 'sqrt': if (a < 0) throw new Error('Domain'); return Math.sqrt(a);
    case 'abs':  return Math.abs(a);
    case 'sin':  return Math.sin(a);
    case 'cos':  return Math.cos(a);
    case 'tan':  return Math.tan(a);
    case 'ln':   return Math.log(a);
    case 'log':  return args.length === 2 ? Math.log(a) / Math.log(b) : Math.log10(a);
    case 'exp':  return Math.exp(a);
    case 'ceil': return Math.ceil(a);
    case 'floor': return Math.floor(a);
    case 'round': return Math.round(a);
    case 'sign': return Math.sign(a);
    case 'pow':  return Math.pow(a, b);
    case 'max':  return Math.max(...args);
    case 'min':  return Math.min(...args);
    default:     throw new Error(`Unknown: ${name}`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// RE-EXPORT FORMATTING HELPERS  (convenience for other modules)
// ═══════════════════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════════════════
// GLOBAL EXPORTS
// ═══════════════════════════════════════════════════════════════════════════
(function _exportSimplifierGlobals() {
  const g = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  g.Simplifier = Simplifier;
})();

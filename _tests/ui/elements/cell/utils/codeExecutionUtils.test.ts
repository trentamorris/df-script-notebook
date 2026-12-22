declare const process: any;

import assert from "node:assert/strict";
import { executeJs, runCellCode } from "../../../../../src/ui/elements/cell/utils/codeExecutionUtils.ts";

async function runTests() {
  let passed = 0;

  // 1. Namespace import (`import * as aq from "arquero"`) with null-prototype ESM module
  {
    const scope: Record<string, any> = {};
    const esmModule = Object.assign(Object.create(null), {
      table: (rows: any[]) => ({ count: rows.length }),
    });
    const modules = { arquero: esmModule };
    const result = await executeJs(
      `import * as aq from "arquero";
const t = aq.table([1, 2, 3]);
t.count`,
      scope,
      modules
    );
    assert.equal(result, 3);
    assert.ok(scope.aq);
    assert.equal(String(scope.aq), "[object Object]");
    assert.deepEqual(scope.t, { count: 3 });
    passed++;
  }

  // 2. Default import (ESM object with `default`, falsy defaults, and direct non-object export)
  {
    const scope: Record<string, any> = {};
    const modules = {
      esmPkg: { default: (x: number) => x * 2, extra: 1 },
      directPkg: (x: number) => x + 10,
      falsyZero: { default: 0 },
      falsyFalse: { default: false },
    };
    const result = await executeJs(
      `import dbl from "esmPkg";
import addTen from "directPkg";
import zero from "falsyZero";
    import flag from "falsyFalse";
    [dbl(5) + addTen(5), zero, flag]`,
      scope,
      modules
    );
    assert.deepEqual(result, [25, 0, false]);
    assert.equal(scope.zero, 0);
    assert.equal(scope.flag, false);
    passed++;
  }

  // 3. Named and aliased imports (`import { a, b as c } from "pkg"`)
  {
    const scope: Record<string, any> = {};
    const modules = { mathPkg: { add: (a: number, b: number) => a + b, mul: (a: number, b: number) => a * b } };
    const result = await executeJs(
      `import { add, mul as multiply } from "mathPkg";
    multiply(add(2, 3), 4)`,
      scope,
      modules
    );
    assert.equal(result, 20);
    assert.equal(typeof scope.add, "function");
    assert.equal(typeof scope.multiply, "function");
    passed++;
  }

  // 4. Combined default + named import (`import def, { a, b as c } from "pkg"`)
  {
    const scope: Record<string, any> = {};
    const modules = { combo: { default: 100, bonus: 7, mult: 2 } };
    const result = await executeJs(
      `import base, { bonus, mult as m } from "combo";
    (base + bonus) * m`,
      scope,
      modules
    );
    assert.equal(result, 214);
    assert.equal(scope.base, 100);
    assert.equal(scope.bonus, 7);
    assert.equal(scope.m, 2);
    passed++;
  }

  // 5. Combined default + namespace import (`import def, * as ns from "pkg"`)
  {
    const scope: Record<string, any> = {};
    const modules = { dual: Object.assign(Object.create(null), { default: 10, helper: (x: number) => x + 1 }) };
    const result = await executeJs(
      `import def, * as ns from "dual";
    ns.helper(def)`,
      scope,
      modules
    );
    assert.equal(result, 11);
    assert.equal(String(scope.ns), "[object Object]");
    passed++;
  }

  // 6. Side-effect import (`import "pkg"`)
  {
    const scope: Record<string, any> = {};
    const modules = { sideEffect: { loaded: true } };
    const result = await executeJs(`import "sideEffect"; \n42`, scope, modules);
    assert.equal(result, 42);
    passed++;
  }

  // 7. Imported bindings persist into subsequent cells
  {
    const scope: Record<string, any> = {};
    const modules = { stats: { sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0) } };
    await executeJs(`import { sum } from "stats"; `, scope, modules);
    const res = await executeJs(`sum([1, 2, 3, 4])`, scope, modules);
    assert.equal(res, 10);
    passed++;
  }

  // 8. Top-level variable persistence & re-declaration across cells
  {
    const scope: Record<string, any> = {};
    await executeJs(`const x = 10; \nlet y = 20; \nvar z = 30; `, scope);
    assert.equal(scope.x, 10);
    assert.equal(scope.y, 20);
    assert.equal(scope.z, 30);

    // Re-declaring `const x` in a later cell should overwrite cleanly without SyntaxError
    const res = await executeJs(`const x = 100; \nx + y + z`, scope);
    assert.equal(res, 150);
    assert.equal(scope.x, 100);
    passed++;
  }

  // 9. Block-scoped const/let inside if/for/functions do not leak to scope
  {
    const scope: Record<string, any> = {};
    const res = await executeJs(
      `let total = 0;
    for (let i = 0; i < 4; i++) {
      const step = i * 2;
      total += step;
    }
    if (total > 0) {
      const hidden = "secret";
    }
    total`,
      scope
    );
    assert.equal(res, 12);
    assert.equal(scope.total, 12);
    assert.equal(scope.i, undefined);
    assert.equal(scope.step, undefined);
    assert.equal(scope.hidden, undefined);
    passed++;
  }

  // 10. Top-level object & array destructuring declarations persist in scope
  {
    const scope: Record<string, any> = {};
    await executeJs(
      `const { a, b: renamed } = { a: 1, b: 2 };
    const [first, second] = [10, 20]; `,
      scope
    );
    assert.equal(scope.a, 1);
    assert.equal(scope.renamed, 2);
    assert.equal(scope.first, 10);
    assert.equal(scope.second, 20);
    const res = await executeJs(`a + renamed + first + second`, scope);
    assert.equal(res, 33);
    passed++;
  }

  // 11. Multiple declarators in a single statement (`const a = 1, b = 2`)
  {
    const scope: Record<string, any> = {};
    await executeJs(`const a = 3, b = 4; `, scope);
    assert.equal(scope.a, 3);
    assert.equal(scope.b, 4);
    passed++;
  }

  // 12. Function declaration hoisting (sync, async, and recursive)
  {
    const scope: Record<string, any> = {};
    await executeJs(
      `function fact(n) { return n <= 1 ? 1 : n * fact(n - 1); }
    async function fetchDouble(n) { return (await Promise.resolve(n)) * 2; } `,
      scope
    );
    assert.equal(typeof scope.fact, "function");
    assert.equal(typeof scope.fetchDouble, "function");
    const res = await executeJs(`await fetchDouble(fact(5))`, scope);
    assert.equal(res, 240);
    passed++;
  }

  // 13. Class declaration hoisting across cells
  {
    const scope: Record<string, any> = {};
    await executeJs(
      `class Counter {
      constructor(v) { this.v = v; }
      inc() { return ++this.v; }
    } `,
      scope
    );
    assert.equal(typeof scope.Counter, "function");
    const res = await executeJs(`const c = new Counter(5); c.inc()`, scope);
    assert.equal(res, 6);
    passed++;
  }

  // 14. Auto-return of multi-line chained expression with trailing semicolon & comments
  {
    const scope: Record<string, any> = {};
    const res = await executeJs(
      `[1, 2, 3, 4]
      .filter((n) => n % 2 === 0)
      .map((n) => n * 10);
// trailing line comment
/* trailing block comment */`,
      scope
    );
    assert.deepEqual(res, [20, 40]);
    passed++;
  }

  // 15. Auto-return of parenthesized object literal and assignment expression
  {
    const scope: Record<string, any> = {};
    const obj = await executeJs(`({ key: "value", num: 7 })`, scope);
    assert.deepEqual(obj, { key: "value", num: 7 });

    const assigned = await executeJs(`x = 42`, scope);
    assert.equal(assigned, 42);
    assert.equal(scope.x, 42);
    passed++;
  }

  // 16. Explicit `return ` statement inside a cell
  {
    const scope: Record<string, any> = { threshold: 5 };
    const res = await executeJs(`if (threshold > 3) return "high"; \n"low"`, scope);
    assert.equal(res, "high");
    passed++;
  }

  // 17. Empty, whitespace-only, and comment-only cells return undefined
  {
    const scope: Record<string, any> = {};
    assert.equal(await executeJs("", scope), undefined);
    assert.equal(await executeJs("   \n\t  ", scope), undefined);
    assert.equal(await executeJs("// just a comment\n/* block */", scope), undefined);
    passed++;
  }

  // 18. Strings and template literals containing `import ` / `const` / `; ` are untouched
  {
    const scope: Record<string, any> = {};
    const res = await executeJs(
      `const snippet = \`import * as x from "fake";
const y = 1;\`;
snippet`,
      scope
    );
    assert.equal(res, `import * as x from "fake";\nconst y = 1;`);
    passed++;
  }

  // 19. Top-level await support
  {
    const scope: Record<string, any> = {};
    const res = await executeJs(`const val = await Promise.resolve(123);\nval + 1`, scope);
    assert.equal(res, 124);
    assert.equal(scope.val, 123);
    passed++;
  }

  // 20. Built-in globals (`Math`, `JSON`, `Array`, `Date`, `Intl`) are accessible
  {
    const scope: Record<string, any> = {};
    const res = await executeJs(`JSON.stringify({ max: Math.max(1, 5, 3) })`, scope);
    assert.equal(res, '{"max":5}');
    passed++;
  }

  // 21. Missing module throws clear error
  {
    const scope: Record<string, any> = {};
    await assert.rejects(
      () => executeJs(`import foo from "nonexistent";`, scope, {}),
      /Module "nonexistent" is not installed\./
    );
    passed++;
  }

  // 22. runCellCode captures logs (log/warn/error/info, objects, null, undefined, circular)
  {
    const scope: Record<string, any> = {};
    const modules = { util: { greet: (name: string) => `Hello, ${name}!` } };
    const result = await runCellCode(
      `import { greet } from "util";
const msg = greet("DFScript");
const circ = {}; circ.self = circ;
console.log("logged:", msg, null, undefined, { ok: true }, circ);
msg`,
      scope,
      modules
    );
    assert.equal(result.error, null);
    assert.equal(result.output, "Hello, DFScript!");
    assert.equal(result.logs.length, 1);
    assert.ok(result.logs[0].includes("logged: Hello, DFScript! null undefined"));
    assert.ok(result.logs[0].includes('{"ok":true}'));
    assert.equal(result.newScopeVariables.msg, "Hello, DFScript!");
    passed++;
  }

  // 23. runCellCode catches syntax and runtime errors and restores console methods
  {
    const scope: Record<string, any> = {};
    const origLog = console.log;

    const syntaxRes = await runCellCode(`const = ;`, scope);
    assert.ok(syntaxRes.error);
    assert.equal(console.log, origLog);

    const runtimeRes = await runCellCode(`throw new Error("boom");`, scope);
    assert.equal(runtimeRes.error, "boom");
    assert.equal(console.log, origLog);
    passed++;
  }

  // 24. runCellCode preserves exact variable declaration order even when re-running with existing scope keys
  {
    const existingScope: Record<string, any> = {
      quotesDf: "old",
      salesDf: "old",
      users: "old",
    };
    const res = await runCellCode(
      `const users = [1];
const sales = [2];
const quotes = [3];
const trades = [4];
const usersDf = { a: 1 };
const salesDf = { b: 2 };
const tradesDf = { c: 3 };
const quotesDf = { d: 4 };
salesDf`,
      existingScope
    );
    assert.equal(res.error, null);
    assert.deepEqual(Object.keys(res.newScopeVariables), [
      "users",
      "sales",
      "quotes",
      "trades",
      "usersDf",
      "salesDf",
      "tradesDf",
      "quotesDf",
    ]);
    assert.equal(res.output, res.newScopeVariables.salesDf);
    passed++;
  }

  // 25. runCellCode persists namespace import bindings into newScopeVariables for reuse in subsequent cells
  {
    const scope: Record<string, any> = {};
    const modules = {
      arquero: {
        from: (arr: any[]) => arr.length,
        op: { sum: (col: string) => `sum(${col})` },
      },
    };
    const res1 = await runCellCode(
      `import * as aq from "arquero";
const count = aq.from([1, 2, 3]);
count`,
      scope,
      modules
    );
    assert.equal(res1.error, null);
    assert.equal(res1.output, 3);
    assert.ok(res1.newScopeVariables.aq);
    assert.equal(res1.newScopeVariables.count, 3);

    const nextScope = { ...scope, ...res1.newScopeVariables };
    const res2 = await runCellCode(`aq.op.sum("total")`, nextScope, modules);
    assert.equal(res2.error, null);
    assert.equal(res2.output, "sum(total)");
    passed++;
  }

  // 26. runCellCode persists default, named, and aliased imports across subsequent cells
  {
    const scope: Record<string, any> = {};
    const modules = {
      combo: { default: 10, double: (n: number) => n * 2, triple: (n: number) => n * 3 },
    };
    const res1 = await runCellCode(
      `import base, { double, triple as timesThree } from "combo";`,
      scope,
      modules
    );
    assert.equal(res1.error, null);
    assert.equal(res1.newScopeVariables.base, 10);
    assert.equal(typeof res1.newScopeVariables.double, "function");
    assert.equal(typeof res1.newScopeVariables.timesThree, "function");

    const nextScope = { ...scope, ...res1.newScopeVariables };
    const res2 = await runCellCode(`timesThree(double(base))`, nextScope, modules);
    assert.equal(res2.error, null);
    assert.equal(res2.output, 60);
    passed++;
  }

  // 27. runCellCode allows re-importing the same binding in a later cell
  {
    const scope: Record<string, any> = {};
    const modules = {
      v1: { version: 1 },
      v2: { version: 2 },
    };
    const res1 = await runCellCode(`import * as lib from "v1";\nlib.version`, scope, modules);
    assert.equal(res1.error, null);
    assert.equal(res1.output, 1);

    const scopeAfter1 = { ...scope, ...res1.newScopeVariables };
    const res2 = await runCellCode(`import * as lib from "v2";\nlib.version`, scopeAfter1, modules);
    assert.equal(res2.error, null);
    assert.equal(res2.output, 2);
    assert.equal(res2.newScopeVariables.lib.version, 2);
    passed++;
  }

  console.log(`All ${passed} codeExecutionUtils tests passed!`);
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});

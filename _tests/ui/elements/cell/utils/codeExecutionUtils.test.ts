import assert from "node:assert/strict";
import { executeJs, runCellCode } from "../../../../../src/ui/elements/cell/utils/codeExecutionUtils.js";

async function runTests() {
  // 1. Empty or whitespace-only code returns undefined
  assert.equal(await executeJs(""), undefined);
  assert.equal(await executeJs("   \n\t  "), undefined);

  // 2. Basic return statement with scope variables
  const sum = await executeJs("return a + b;", { a: 2, b: 3 });
  assert.equal(sum, 5);

  // 3. ES import statements (default, named, aliased, namespace, side-effect) resolved via modules
  let sideEffectLoaded = false;
  const modules = {
    "my-pkg": { __esModule: true, default: 10, add: (x: number, y: number) => x + y },
    "side-effect-pkg": {
      get loaded() {
        sideEffectLoaded = true;
        return true;
      },
    },
  };
  const imported = await executeJs(
    `import def, { add as sumFn } from "my-pkg";
     import * as ns from "my-pkg";
     import "side-effect-pkg";
     return def + sumFn(1, 2) + ns.default;`,
    {},
    modules
  );
  assert.equal(imported, 23);
  assert.equal(sideEffectLoaded, false); // side-effect import calls require("side-effect-pkg")

  // 4. Imports inside comments and strings are ignored
  const commentAndString = await executeJs(
    `// import foo from "non-existent";
     /* import bar from "non-existent-2"; */
     const s = 'import baz from "non-existent-3"';
     return s;`,
    {},
    modules
  );
  assert.equal(commentAndString, 'import baz from "non-existent-3"');

  // 5. Multi-line import statement
  const multiLine = await executeJs(
    `import {
       add,
       default as d
     } from "my-pkg";
     return add(d, 5);`,
    {},
    modules
  );
  assert.equal(multiLine, 15);

  // 6. Async/await support inside cell code
  const asyncRes = await executeJs(`
    const val = await Promise.resolve(99);
    return val + 1;
  `);
  assert.equal(asyncRes, 100);

  // 7. Missing module throws an error
  await assert.rejects(
    () => executeJs(`import x from "missing-pkg"; return x;`),
    /Module "missing-pkg" is not installed\./
  );

  // 8. Runtime error in runCellCode is captured in result.error and restores console
  const origLog = console.log;
  const errRes = await runCellCode(`throw new Error("boom");`);
  assert.equal(errRes.output, null);
  assert.match(errRes.error ?? "", /boom/);
  assert.equal(console.log, origLog);

  // 9. runCellCode captures log/warn/error/info including null, undefined, objects, and circular refs
  const circular: Record<string, any> = { a: 1 };
  circular.self = circular;
  const logRes = await runCellCode(
    `console.log("a", null, undefined, { x: 1 });
     console.warn("w");
     console.error("e");
     console.info("i");
     console.log(circular);
     return "done";`,
    { circular }
  );
  assert.equal(logRes.error, null);
  assert.equal(logRes.output, "done");
  assert.deepEqual(logRes.logs, [
    'a null undefined {"x":1}',
    "w",
    "e",
    "i",
    "[object Object]",
  ]);

  console.log("All codeExecutionUtils tests passed.");
}

runTests();

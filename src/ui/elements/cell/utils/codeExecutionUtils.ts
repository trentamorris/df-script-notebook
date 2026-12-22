/**
 * Result of running a code cell.
 */
export interface CellExecutionResult {
  output: any;
  error: string | null;
  logs: string[];
  elapsedMs: number;
  timeTaken: string;
  runTimestamp: string;
  newScopeVariables: Record<string, any>;
}

import { parse as parseAst } from "acorn";

function _rewriteImportDeclaration(node: any): string {
  const src = JSON.stringify(node.source.value);
  const specifiers: any[] = node.specifiers ?? [];
  if (specifiers.length === 0) {
    return `require(${src});`;
  }

  const statements: string[] = [];
  const namedParts: string[] = [];

  for (let i = 0; i < specifiers.length; i++) {
    const spec = specifiers[i];
    if (spec.type === "ImportNamespaceSpecifier") {
      statements.push(`${spec.local.name} = Object.assign({}, require(${src}));`);
    } else if (spec.type === "ImportDefaultSpecifier") {
      statements.push(
        `${spec.local.name} = ((_m) => (_m && typeof _m === "object" && "default" in _m ? _m.default : _m))(require(${src}));`
      );
    } else if (spec.type === "ImportSpecifier") {
      const imported = spec.imported.name ?? spec.imported.value;
      const local = spec.local.name;
      namedParts.push(imported === local ? local : `${imported}: ${local}`);
    }
  }

  if (namedParts.length > 0) {
    statements.push(`({ ${namedParts.join(", ")} } = require(${src}));`);
  }

  return statements.join(" ");
}

function _prepareNotebookCode(code: string): string {
  const ast = parseAst(code, {
    ecmaVersion: "latest",
    sourceType: "module",
    allowReturnOutsideFunction: true,
    allowAwaitOutsideFunction: true,
  });

  const edits: Array<{ start: number; end: number; text: string }> = [];
  const body = ast.body;

  for (let i = 0; i < body.length; i++) {
    const node = body[i] as any;
    if (node.type === "ImportDeclaration") {
      edits.push({ start: node.start, end: node.end, text: _rewriteImportDeclaration(node) });
    } else if (node.type === "VariableDeclaration" && node.declarations.length > 0) {
      // Strip `const`/`let`/`var` at top level so assignments persist in `scope`
      const firstId = node.declarations[0].id;
      if (firstId?.type === "ObjectPattern") {
        // Wrap object destructuring in parens so `{ a } = obj` isn't parsed as a block
        const hasSemi = code[node.end - 1] === ";";
        const declEnd = hasSemi ? node.end - 1 : node.end;
        edits.push({ start: node.start, end: node.declarations[0].start, text: "(" });
        edits.push({ start: declEnd, end: declEnd, text: ")" });
      } else {
        edits.push({ start: node.start, end: node.declarations[0].start, text: "" });
      }
    } else if (
      (node.type === "FunctionDeclaration" || node.type === "ClassDeclaration") &&
      node.id?.name
    ) {
      edits.push({ start: node.start, end: node.start, text: `${node.id.name} = ` });
    }
  }

  const last = body[body.length - 1] as any;
  if (last && last.type === "ExpressionStatement") {
    const hasTrailingSemicolon = code[last.end - 1] === ";";
    const exprEnd = hasTrailingSemicolon ? last.end - 1 : last.end;
    edits.push({ start: last.start, end: last.start, text: "return (" });
    edits.push({ start: exprEnd, end: exprEnd, text: ")" });
  }

  if (edits.length === 0) return code;

  edits.sort((a, b) => a.start - b.start || a.end - b.end);
  let result = "";
  let cursor = 0;
  for (const edit of edits) {
    result += code.slice(cursor, edit.start) + edit.text;
    cursor = edit.end;
  }
  result += code.slice(cursor);
  return result;
}

/**
 * Executes JavaScript code asynchronously within a shared notebook `scope`.
 * Uses `acorn` AST to rewrite ES `import` -> `require()`, hoist top-level
 * declarations into `scope`, and return the final expression.
 */
export async function executeJs(
  code: string,
  scope: Record<string, any> = {},
  modules?: Record<string, any>
): Promise<any> {
  const trimmed = code.trim();
  if (!trimmed) return undefined;

  const requireFn = (specifier: string) => {
    if (modules && specifier in modules) return modules[specifier];
    throw new Error(`Module "${specifier}" is not installed.`);
  };

  const proxy = new Proxy(scope, {
    has(_t, p) {
      if (p === Symbol.unscopables) return false;
      return true;
    },
    get(t, p) {
      if (p === "require") return requireFn;
      if (typeof p === "string" && p in t) return t[p];
      if (typeof p === "string" && p in globalThis) return (globalThis as any)[p];
      return undefined;
    },
    set(t, p, v) {
      if (typeof p === "string") {
        t[p] = v;
      }
      return true;
    },
  });

  const prepared = _prepareNotebookCode(trimmed);
  const AsyncFunction = Object.getPrototypeOf(async function () { }).constructor;
  const fn = new AsyncFunction("scope", `with (scope) {\n${prepared}\n}`);
  return await fn(proxy);
}

/**
 * Executes a cell's code while capturing console logs, execution time, and newly declared variables.
 *
 * @param code The code string to execute.
 * @param scope The execution scope/environment.
 * @returns Detailed execution result including output, logs, errors, and timing.
 */
export async function runCellCode(
  code: string,
  scope: Record<string, any> = {},
  modules?: Record<string, any>
): Promise<CellExecutionResult> {
  const t0 = performance.now();
  const cellLogs: string[] = [];
  const originalLog = console.log;
  const originalWarn = console.warn;
  const originalError = console.error;
  const originalInfo = console.info;

  const collectLog = (...args: any[]) => {
    originalLog(...args);
    const msg = args
      .map((arg) => {
        if (arg === null) return "null";
        if (arg === undefined) return "undefined";
        if (typeof arg === "object") {
          try {
            return JSON.stringify(arg);
          } catch {
            return String(arg);
          }
        }
        return String(arg);
      })
      .join(" ");
    cellLogs.push(msg);
  };

  console.log = collectLog;
  console.warn = collectLog;
  console.error = collectLog;
  console.info = collectLog;

  const nextScope: Record<string, any> = { ...scope };
  const assignedOrder: string[] = [];
  const assignedSet = new Set<string>();
  const trackedScope = new Proxy(nextScope, {
    set(target, prop, value) {
      if (typeof prop === "string" && !assignedSet.has(prop)) {
        assignedSet.add(prop);
        assignedOrder.push(prop);
      }
      target[prop as string] = value;
      return true;
    },
  });

  try {
    const returnValue = await executeJs(code, trackedScope, modules);
    const elapsed = performance.now() - t0;
    const runTimestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const cellVariables: Record<string, any> = {};
    for (let i = 0; i < assignedOrder.length; i++) {
      const key = assignedOrder[i];
      if (key in nextScope) {
        cellVariables[key] = nextScope[key];
      }
    }
    for (const key of Object.keys(nextScope)) {
      if (!(key in cellVariables) && (!(key in scope) || nextScope[key] !== scope[key])) {
        cellVariables[key] = nextScope[key];
      }
    }

    return {
      output: returnValue,
      error: null,
      logs: cellLogs,
      elapsedMs: elapsed,
      timeTaken: `${elapsed.toFixed(2)}ms`,
      runTimestamp,
      newScopeVariables: cellVariables,
    };
  } catch (err: any) {
    const elapsed = performance.now() - t0;
    const runTimestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    return {
      output: null,
      error: err?.message || String(err),
      logs: cellLogs,
      elapsedMs: elapsed,
      timeTaken: `${elapsed.toFixed(2)}ms`,
      runTimestamp,
      newScopeVariables: {},
    };
  } finally {
    console.log = originalLog;
    console.warn = originalWarn;
    console.error = originalError;
    console.info = originalInfo;
  }
}

import assert from "node:assert/strict";
import { getDefaultVariableIndex, getVariableDisplayItems } from "../../../../../../../../src/ui/elements/cell/components/code-cell/components/code-cell-output/utils";
import { CellState } from "../../../../../../../../src/types";

declare const process: any;

function makeCell(overrides: Partial<CellState> = {}): CellState {
  return {
    id: "cell-1",
    type: "code",
    code: "",
    output: null,
    error: null,
    logs: [],
    variables: {},
    isCodeCollapsed: false,
    isOutputCollapsed: false,
    ...overrides,
  } as CellState;
}

export function runCodeCellOutputUtilsTests() {
  // 1. Selects the variable matching cell.output (e.g. salesDf) even when earlier variables/imports exist
  {
    const aqMock = { from: () => {} };
    const salesDf = { rows: [1, 2, 3] };
    const cell = makeCell({
      variables: { aq: aqMock, users: [], salesDf },
      output: salesDf,
    });
    const items = getVariableDisplayItems(cell);
    const idx = getDefaultVariableIndex(items, cell.output);
    assert.equal(items[idx].name, "salesDf");
  }

  // 2. Selects cell.output when console logs are also present
  {
    const salesDf = { rows: [1, 2] };
    const cell = makeCell({
      logs: ["loaded"],
      variables: { aq: {}, salesDf },
      output: salesDf,
    });
    const items = getVariableDisplayItems(cell);
    const idx = getDefaultVariableIndex(items, cell.output);
    assert.equal(items[idx].name, "salesDf");
  }

  // 3. Selects standalone expression result when cell.output is not in variables
  {
    const cell = makeCell({
      variables: { aq: {} },
      output: 42,
    });
    const items = getVariableDisplayItems(cell);
    const idx = getDefaultVariableIndex(items, cell.output);
    assert.equal(items[idx].name, "result");
    assert.equal(items[idx].value, 42);
  }

  // 4. Falls back to first non-console variable when output is null/undefined
  {
    const cell = makeCell({
      logs: ["hi"],
      variables: { x: 10 },
      output: null,
    });
    const items = getVariableDisplayItems(cell);
    const idx = getDefaultVariableIndex(items, cell.output);
    assert.equal(items[idx].name, "x");
  }

  // 5. Returns 0 when items is empty
  {
    assert.equal(getDefaultVariableIndex([], null), 0);
  }

  console.log("  ✓ CodeCellOutput utils tests passed");
}

if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("utils.test.ts")) {
  runCodeCellOutputUtilsTests();
}

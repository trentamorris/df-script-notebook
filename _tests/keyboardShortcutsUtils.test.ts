import assert from "node:assert/strict";
import { registerNotebookKeyboardShortcuts } from "../src/keyboardShortcutsUtils";

declare const process: any;

type KeyListener = (e: any) => void;

function createMockWindow() {
  const listeners = new Set<KeyListener>();
  const mockWin = {
    addEventListener(type: string, fn: KeyListener) {
      if (type === "keydown") listeners.add(fn);
    },
    removeEventListener(type: string, fn: KeyListener) {
      if (type === "keydown") listeners.delete(fn);
    },
    dispatchKey(opts: {
      key: string;
      ctrlKey?: boolean;
      shiftKey?: boolean;
      altKey?: boolean;
      metaKey?: boolean;
      target?: any;
    }) {
      let prevented = false;
      const event = {
        key: opts.key,
        ctrlKey: Boolean(opts.ctrlKey),
        shiftKey: Boolean(opts.shiftKey),
        altKey: Boolean(opts.altKey),
        metaKey: Boolean(opts.metaKey),
        target: opts.target ?? { tagName: "DIV", isContentEditable: false, closest: () => null },
        preventDefault() {
          prevented = true;
        },
        stopPropagation() {},
      };
      for (const fn of listeners) fn(event);
      return { prevented };
    },
    listenerCount: () => listeners.size,
  };
  return mockWin;
}

export function runKeyboardShortcutsTests() {
  const origWindow = (globalThis as any).window;
  const origInput = (globalThis as any).HTMLInputElement;
  const origTextArea = (globalThis as any).HTMLTextAreaElement;
  const origElement = (globalThis as any).HTMLElement;

  class MockHTMLElement {}
  class MockHTMLInputElement extends MockHTMLElement {}
  class MockHTMLTextAreaElement extends MockHTMLElement {}

  (globalThis as any).HTMLElement = MockHTMLElement;
  (globalThis as any).HTMLInputElement = MockHTMLInputElement;
  (globalThis as any).HTMLTextAreaElement = MockHTMLTextAreaElement;

  const mockWin = createMockWindow();
  (globalThis as any).window = mockWin;

  try {
    const called: string[] = [];
    const spy = (name: string) => () => called.push(name);

    const unregister = registerNotebookKeyboardShortcuts({
      onSaveNotebook: spy("saveNotebook"),
      onRunAllCells: spy("runAllCells"),
      onClearOutputs: spy("clearOutputs"),
      onAddCellAbove: spy("addCellAbove"),
      onAddCellBelow: spy("addCellBelow"),
      onDeleteActiveCell: spy("deleteActiveCell"),
      onRunActiveCell: spy("runActiveCell"),
      onRunAndAdvanceCell: spy("runAndAdvanceCell"),
      onSelectNextCell: spy("selectNextCell"),
      onSelectPreviousCell: spy("selectPreviousCell"),
      onChangeCellToCode: spy("changeCellToCode"),
      onChangeCellToMarkdown: spy("changeCellToMarkdown"),
      onMoveCellUp: spy("moveCellUp"),
      onMoveCellDown: spy("moveCellDown"),
      onCutActiveCell: spy("cutActiveCell"),
      onCopyActiveCell: spy("copyActiveCell"),
      onPasteCellBelow: spy("pasteCellBelow"),
      onPasteCellAbove: spy("pasteCellAbove"),
      onUndoCellAction: spy("undoCellAction"),
      onRedoCellAction: spy("redoCellAction"),
      onMergeWithCellBelow: spy("mergeWithCellBelow"),
      onEnterEditMode: spy("enterEditMode"),
      onToggleActiveCellOutput: spy("toggleActiveCellOutput"),
    });

    // 1. Global shortcuts
    mockWin.dispatchKey({ key: "s", ctrlKey: true });
    assert.equal(called.pop(), "saveNotebook");

    mockWin.dispatchKey({ key: "Enter", ctrlKey: true, shiftKey: true });
    assert.equal(called.pop(), "runAllCells");

    mockWin.dispatchKey({ key: "c", altKey: true, shiftKey: true });
    assert.equal(called.pop(), "clearOutputs");

    // 2. Cell navigation & creation
    mockWin.dispatchKey({ key: "j" });
    assert.equal(called.pop(), "selectNextCell");

    mockWin.dispatchKey({ key: "k" });
    assert.equal(called.pop(), "selectPreviousCell");

    mockWin.dispatchKey({ key: "a" });
    assert.equal(called.pop(), "addCellAbove");

    mockWin.dispatchKey({ key: "b" });
    assert.equal(called.pop(), "addCellBelow");

    // 3. Cell type & movement
    mockWin.dispatchKey({ key: "y" });
    assert.equal(called.pop(), "changeCellToCode");

    mockWin.dispatchKey({ key: "m" });
    assert.equal(called.pop(), "changeCellToMarkdown");

    mockWin.dispatchKey({ key: "ArrowUp", altKey: true });
    assert.equal(called.pop(), "moveCellUp");

    mockWin.dispatchKey({ key: "ArrowDown", altKey: true });
    assert.equal(called.pop(), "moveCellDown");

    // 4. Clipboard, history, merge, edit, output, run
    mockWin.dispatchKey({ key: "x" });
    assert.equal(called.pop(), "cutActiveCell");

    mockWin.dispatchKey({ key: "c" });
    assert.equal(called.pop(), "copyActiveCell");

    mockWin.dispatchKey({ key: "v" });
    assert.equal(called.pop(), "pasteCellBelow");

    mockWin.dispatchKey({ key: "v", shiftKey: true });
    assert.equal(called.pop(), "pasteCellAbove");

    mockWin.dispatchKey({ key: "z", ctrlKey: true });
    assert.equal(called.pop(), "undoCellAction");

    mockWin.dispatchKey({ key: "z", ctrlKey: true, shiftKey: true });
    assert.equal(called.pop(), "redoCellAction");

    mockWin.dispatchKey({ key: "y", ctrlKey: true });
    assert.equal(called.pop(), "redoCellAction");

    mockWin.dispatchKey({ key: "m", shiftKey: true });
    assert.equal(called.pop(), "mergeWithCellBelow");

    mockWin.dispatchKey({ key: "Enter" });
    assert.equal(called.pop(), "enterEditMode");

    mockWin.dispatchKey({ key: "o" });
    assert.equal(called.pop(), "toggleActiveCellOutput");

    mockWin.dispatchKey({ key: "Enter", ctrlKey: true });
    assert.equal(called.pop(), "runActiveCell");

    mockWin.dispatchKey({ key: "Enter", shiftKey: true });
    assert.equal(called.pop(), "runAndAdvanceCell");

    // 5. Command-mode shortcuts are ignored when typing inside an <input> or <textarea>
    called.length = 0;
    const mockInput = Object.assign(new MockHTMLInputElement(), {
      tagName: "INPUT",
      isContentEditable: false,
      closest: () => null,
    });
    const mockTextarea = Object.assign(new MockHTMLTextAreaElement(), {
      tagName: "TEXTAREA",
      isContentEditable: false,
      closest: () => null,
    });
    mockWin.dispatchKey({ key: "j", target: mockInput });
    mockWin.dispatchKey({ key: "a", target: mockTextarea });
    assert.equal(called.length, 0);

    // 6. Unregister removes keydown listener
    assert.equal(mockWin.listenerCount(), 1);
    unregister();
    assert.equal(mockWin.listenerCount(), 0);

    // 7. Custom keybinding override works
    const unregisterCustom = registerNotebookKeyboardShortcuts({
      keybindings: { "notebook.global.saveNotebook": "Ctrl + Shift + S" },
      onSaveNotebook: spy("customSave"),
    });
    mockWin.dispatchKey({ key: "s", ctrlKey: true });
    assert.equal(called.length, 0);
    mockWin.dispatchKey({ key: "s", ctrlKey: true, shiftKey: true });
    assert.equal(called.pop(), "customSave");
    unregisterCustom();

    console.log("  ✓ All keyboardShortcutsUtils command tests passed!");
  } finally {
    (globalThis as any).window = origWindow;
    (globalThis as any).HTMLInputElement = origInput;
    (globalThis as any).HTMLTextAreaElement = origTextArea;
    (globalThis as any).HTMLElement = origElement;
  }
}

if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("keyboardShortcutsUtils.test.ts")) {
  runKeyboardShortcutsTests();
}

import { syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { Tree } from "@lezer/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import { editorExtensions } from "../create-editor";

// Table↔paragraph boundary protection: block deletion of the newline in the blank line (separator) after a table
// to prevent the GFM trap where a paragraph is absorbed into a table row. (ADR-0005 regression layer — verified with the production extension set)

let view: EditorView | null = null;

function makeView(doc: string): EditorView {
  const parent = document.createElement("div");
  document.body.appendChild(parent);
  view = new EditorView({
    state: EditorState.create({ doc, extensions: editorExtensions() }),
    parent,
  });
  return view;
}

async function until(cond: () => boolean, timeout = 5000): Promise<void> {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeout) throw new Error("until(): timeout");
    await new Promise((r) => setTimeout(r, 25));
  }
}

afterEach(() => {
  view?.destroy();
  view = null;
});

// 1=header, 2=delimiter row, 3=row, 4=blank line, 5=paragraph
const DOC = ["| a | b |", "| --- | --- |", "| 1 | 2 |", "", "문단입니다"].join("\n");

async function viewWithParsedTable(): Promise<EditorView> {
  const v = makeView(DOC);
  await until(() => v.dom.querySelector(".cm-table-widget") !== null);
  return v;
}

describe("tableBoundaryGuard", () => {
  it("blocks deleting the newline between the blank line ↔ paragraph (Backspace at paragraph start)", async () => {
    const v = await viewWithParsedTable();
    const para = v.state.doc.line(5);
    v.dispatch({ changes: { from: para.from - 1, to: para.from } }); // attempt to delete the newline before the paragraph
    expect(v.state.doc.toString()).toBe(DOC); // blocked → no change
  });

  it("blocks deleting the newline between the table ↔ blank line (Backspace at blank line start)", async () => {
    const v = await viewWithParsedTable();
    const blank = v.state.doc.line(4);
    v.dispatch({ changes: { from: blank.from - 1, to: blank.from } }); // attempt to delete the newline after the table
    expect(v.state.doc.toString()).toBe(DOC); // blocked
  });

  it("allows edits unrelated to the boundary as-is", async () => {
    const v = await viewWithParsedTable();
    const para = v.state.doc.line(5);
    v.dispatch({ changes: { from: para.to, insert: "!" } }); // type at the end of the paragraph
    expect(v.state.doc.toString()).toBe(DOC + "!");
  });

  // Even if it includes the table boundary newline, a large deletion that removes the whole table has no absorption risk.
  // In the past, select-all delete was blocked merely because it crossed the boundary (regression).
  it("does not block select-all deletion (a large deletion that includes the whole table)", async () => {
    const v = await viewWithParsedTable();
    v.dispatch({ changes: { from: 0, to: v.state.doc.length } }); // Cmd+A → Backspace
    expect(v.state.doc.toString()).toBe("");
  });

  it("does not block typing a character after select-all (replacement) either", async () => {
    const v = await viewWithParsedTable();
    v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: "x" } }); // Cmd+A → 'x'
    expect(v.state.doc.toString()).toBe("x");
  });

  // Pure insertion (fromA === toA for every change) can never delete a boundary newline,
  // so the guard must return early without walking the syntax tree.
  it("does not block a pure-insertion transaction in a doc with a table+blank-line boundary", async () => {
    const v = await viewWithParsedTable();
    const para = v.state.doc.line(5);
    // Insert a character at the end of the paragraph — no deletion, can't touch the boundary.
    v.dispatch({ changes: { from: para.to, to: para.to, insert: "x" } });
    expect(v.state.doc.toString()).toBe(DOC + "x");
  });

  it("does not block a pure-insertion transaction at the start of the paragraph line", async () => {
    const v = await viewWithParsedTable();
    const para = v.state.doc.line(5);
    // Insert at the start of the paragraph — still a pure insertion, still must pass through.
    v.dispatch({ changes: { from: para.from, to: para.from, insert: ">" } });
    expect(v.state.doc.toString()).toBe(
      ["| a | b |", "| --- | --- |", "| 1 | 2 |", "", ">문단입니다"].join("\n"),
    );
  });
  // The guard reads the table ranges `tableField` already holds instead of re-walking the whole
  // unpruned syntax tree on every deletion (root cause of the perf issue #1254).
  it("does not walk the pre-transaction syntax tree to find tables on a deletion", async () => {
    const v = await viewWithParsedTable();
    const startTree = syntaxTree(v.state);
    const iterate = vi.spyOn(Tree.prototype, "iterate");
    try {
      const para = v.state.doc.line(5);
      v.dispatch({ changes: { from: para.to - 1, to: para.to } }); // delete the paragraph's last char
      expect(v.state.doc.toString()).toBe(DOC.slice(0, -1));
      // Compare as a boolean: a failing assertion must not try to pretty-print a whole syntax tree.
      expect(iterate.mock.contexts.some((ctx) => ctx === startTree)).toBe(false);
    } finally {
      iterate.mockRestore();
    }
  });

  it("still protects the boundary after a prior edit moved the table", async () => {
    const v = await viewWithParsedTable();
    v.dispatch({ changes: { from: 0, insert: "intro\n\n" } });
    const blank = v.state.doc.line(6);
    const before = v.state.doc.toString();
    v.dispatch({ changes: { from: blank.from - 1, to: blank.from } });
    expect(v.state.doc.toString()).toBe(before); // blocked
  });
});

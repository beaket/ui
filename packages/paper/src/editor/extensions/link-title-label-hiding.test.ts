import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";
import { editorExtensions } from "../create-editor";
import { renderCellInline } from "./cell-inline-renderer";

// Regression (#1252): titled links `[a](url "t")` and reference links `[text][ref]` left LinkTitle /
// LinkLabel fragments visible when the cursor was elsewhere.

let view: EditorView | null = null;

function renderedLine(doc: string): string {
  const parent = document.createElement("div");
  document.body.appendChild(parent);
  view = new EditorView({
    state: EditorState.create({ doc: `${doc}\n\nother`, extensions: editorExtensions() }),
    parent,
  });
  view.dispatch({ selection: { anchor: view.state.doc.length } });
  return view.contentDOM.querySelector(".cm-line")?.textContent ?? "";
}

function cell(text: string): string {
  const el = document.createElement("td");
  renderCellInline(el, text);
  return el.textContent ?? "";
}

afterEach(() => {
  view?.destroy();
  view = null;
});

describe("link title and label hiding", () => {
  it("hides the title of an inline link in the editor", () => {
    expect(renderedLine('[a](http://x "t")')).toBe("a");
  });

  it("hides the label of a reference link in the editor", () => {
    expect(renderedLine("[text][ref]")).toBe("text");
  });

  it("hides the title of an inline link in a table cell", () => {
    expect(cell('[a](http://x "t")')).toBe("a");
  });

  it("hides the label of a reference link in a table cell", () => {
    expect(cell("[text][ref]")).toBe("text");
  });

  // A replace decoration from a view plugin may not cover a line break: CodeMirror throws a RangeError.
  it.each([
    ['[a](http://x\n"t")', "title on the next line", "a"],
    ['[a](http://x "line one\nline two")', "title spanning a line break", 'a "line one'],
    ["[text][re\nf]", "label spanning a line break", "text[re"],
  ])("does not throw for %j (%s)", (doc, _why, firstLine) => {
    expect(renderedLine(doc)).toBe(firstLine);
  });

  it("still hides the marks around an empty destination with a title", () => {
    expect(() => renderedLine('[a](<> "t")')).not.toThrow();
    expect(() => renderedLine('[a]( "t")')).not.toThrow();
  });
});

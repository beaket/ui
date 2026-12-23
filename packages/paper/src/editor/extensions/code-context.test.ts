import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { editorExtensions } from "../create-editor";
import { isInsideCode } from "./code-context";

// Slash and trigger menus must not open inside code: token patterns inside code are literal text
// (token-render.ts), so `/usr/bin` or `@app.route` in a fence is not a menu trigger.

function stateAt(doc: string) {
  const state = EditorState.create({ doc, extensions: editorExtensions() });
  ensureSyntaxTree(state, state.doc.length, 5000);
  return state;
}

/** `|` marks the head; returns the state and the head offset. */
function at(marked: string) {
  const head = marked.indexOf("|");
  if (head === -1) throw new Error("fixture has no | head marker");
  const state = stateAt(marked.slice(0, head) + marked.slice(head + 1));
  return { state, head };
}

describe("isInsideCode", () => {
  it("is true on a content line of a fenced code block", () => {
    const { state, head } = at("```sh\n/usr/bin|\n```");
    expect(isInsideCode(state, head)).toBe(true);
  });

  it("is true in an unterminated fence", () => {
    const { state, head } = at("```py\n@app.route|");
    expect(isInsideCode(state, head)).toBe(true);
  });

  it("is true inside inline code", () => {
    const { state, head } = at("run `ls /|` now");
    expect(isInsideCode(state, head)).toBe(true);
  });

  it("is true inside an indented code block", () => {
    const { state, head } = at("para\n\n    /usr|\n");
    expect(isInsideCode(state, head)).toBe(true);
  });

  it("is false in a paragraph, before and after a fence", () => {
    const { state, head } = at("/|\n\n```\ncode\n```\n\n/");
    expect(isInsideCode(state, head)).toBe(false);
    const doc = "```\ncode\n```\n\n/";
    expect(isInsideCode(stateAt(doc), doc.length)).toBe(false);
  });
});

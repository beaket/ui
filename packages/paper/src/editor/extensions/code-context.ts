import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

const CODE_NODES = new Set(["FencedCode", "CodeBlock", "InlineCode"]);

/**
 * Whether `pos` sits inside a fenced code block, an indented code block, or inline code.
 * Menus that open on typed text (slash, `@`/`#` triggers) stay closed there: token patterns inside
 * code are literal text (token-render.ts), so `/usr/bin` or `@app.route` is not a trigger.
 */
export function isInsideCode(state: EditorState, pos: number): boolean {
  for (let n: SyntaxNode | null = syntaxTree(state).resolveInner(pos, -1); n; n = n.parent) {
    if (CODE_NODES.has(n.name)) return true;
  }
  return false;
}

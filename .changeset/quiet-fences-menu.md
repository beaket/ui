---
"@beaket/paper": patch
---

Stop the slash menu and the `triggers` menu from opening inside code. Both `evaluate()` paths matched their trigger regex on the line text without looking at the syntax tree, so a `// comment` or `/usr/bin` in a fence opened the slash menu (and Enter inserted a table into the fence), and `@app.route` on its own line fired the consumer's `onQuery`. Token rendering already treats code as literal text; both menus now close when the head is inside `FencedCode`, `CodeBlock` or `InlineCode` (shared `isInsideCode`).

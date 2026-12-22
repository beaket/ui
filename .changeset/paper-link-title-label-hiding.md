---
"@beaket/paper": patch
---

Fix titled links (`[a](url "t")`) and reference links (`[text][ref]`) leaving `"t"` and `[ref]` visible in Live Preview and in table cells. The hidden-child set for `Link` held only `LinkMark` and `URL`, but `@lezer/markdown` also emits `LinkTitle` and `LinkLabel`; both are now hidden in `inline-syntax-hiding` and `cell-inline-renderer`, and treated as hidden markers by the anchor snapping.

---
"@beaket/paper": patch
---

Speed up deleting text in documents that contain tables. The table boundary guard re-walked the entire unpruned syntax tree (every inline node of every paragraph) on each Backspace, Delete or replace, although `tableField` already holds the table ranges. It now reads them from that field, so deletion cost no longer scales with document size.

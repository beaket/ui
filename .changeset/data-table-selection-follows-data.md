---
"@beaket/ui": patch
---

Fix `DataTable` reporting stale rows through `onSelectionChange` after `data` is replaced. Selection is keyed by row index, so same-length replacement data left `rowSelection` unchanged and the effect that emits the callback did not run; `data` is now one of its dependencies. `onSelectionChange` is no longer called again when the selected rows are the same objects in the same order, so a `data` prop rebuilt on every render does not loop.

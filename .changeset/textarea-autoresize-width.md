---
"@beaket/ui": patch
---

Fix `Textarea` with `autoResize` clipping text after its width changes. The height was recomputed only on input and on `value`/`defaultValue` changes, so a narrower container or viewport reflowed the text onto more lines while the pixel height stayed put and the extra lines were hidden by `overflow-hidden`. A `ResizeObserver` now re-measures when the width changes.

---
"@beaket/ui": patch
---

Select: an unset trigger now sets its placeholder in `fg-subtle`, as Input and Textarea do, so it no longer reads as a selected value. Root cause: the trigger had no rule for Radix's `data-placeholder` attribute, so the placeholder inherited `text-fg`. A disabled, unset trigger keeps `fg-disabled`.

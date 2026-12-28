---
"@beaket/ui": patch
---

Fix `SelectContent` leaving the page behind an open Select focusable with `@radix-ui/react-select` 2.5.3. Radix now sets its `data-aria-hidden` marker after `SelectContent`'s effect has run, so the one-time scan that makes the background `inert` found nothing. `SelectContent` now watches for the marker until it unmounts.

---
"@beaket/ui": patch
---

Fix `add`, `diff`, and `theme` crashing with a `TypeError` when `beaket.ui.json` has no `components` path. `getConfig` returned whatever JSON parsed without checking its shape, so `add` fetched the registry and installed dependencies before `path.join(cwd, undefined)` threw. `getConfig` now throws `beaket.ui.json: "components" must be a path string.` before any install or fetch.

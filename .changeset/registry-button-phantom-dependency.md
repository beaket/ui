---
"@beaket/ui": patch
---

Stop `add dialog`, `add sheet` and `add data-table` from copying a `button.tsx` you did not ask for. `registry/registry.json` listed `button` as a registry dependency of all three, but none of them imports it, and `add` installs every registry dependency transitively. The entries are removed, and a registry test now checks that each component's `registryDependencies` match the `./<name>` imports in its source.

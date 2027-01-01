---
"@beaket/ui": patch
---

Export a `SkeletonProps` type from `skeleton.tsx`. The component typed its props inline as `React.ComponentProps<"div">`, so consumers wrapping it had no named type, unlike every other component (`docs/component-api-patterns.md` Part 5 step 8). Type-only; rendered output is unchanged.

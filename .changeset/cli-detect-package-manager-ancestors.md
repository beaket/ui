---
"@beaket/ui": patch
---

Fix `add` installing dependencies with npm inside pnpm, yarn, and bun workspaces. `detectPackageManager` only looked for a lockfile in the current directory and did not know `bun.lockb`, so running the CLI in a workspace package fell back to `npm install`. It now walks up from the working directory to the nearest lockfile (including `bun.lockb`) or `packageManager` field.

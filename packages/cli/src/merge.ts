import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export interface Merge {
  content: string;
  conflicts: number;
}

export function merge(base: string, local: string, upstream: string): Merge {
  const dir = mkdtempSync(path.join(tmpdir(), "beaket-merge-"));
  try {
    const files = Object.entries({ local, base, upstream }).map(([name, content]) => {
      const file = path.join(dir, name);
      writeFileSync(file, content);
      return file;
    });
    const labels = ["-L", "yours", "-L", "base", "-L", "beaket"];
    const git = spawnSync("git", ["merge-file", "-p", ...labels, ...files], { encoding: "utf8" });
    // The exit status is the number of conflicts, capped at 127; above that is an error.
    if (git.error || git.status === null || git.status > 127) {
      throw new Error(`Merging needs git: ${git.error?.message ?? git.stderr}`);
    }
    return { content: git.stdout, conflicts: git.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

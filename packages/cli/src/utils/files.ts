import { spawn } from "child_process";
import { constants, existsSync } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "path";
import prompts from "prompts";
import { mergeThreeWay, normalize, toLocalRelativePath } from "./diff.ts";
import type { ComponentFile } from "./registry.ts";

export interface WriteResult {
  written: string[];
  overwritten: string[];
  backups: string[];
  skipped: string[];
  /** Local edits kept because the recorded upstream base has not changed. */
  preserved: string[];
  /** Conflicting three-way merges are printed, never written. */
  conflicts: Array<{ path: string; hunk: string }>;
  /** Files already identical to upstream — left untouched, no prompt. */
  unchanged: string[];
  /** Ctrl+C at a prompt: the loop stopped, and the lists above hold what was done before it. */
  cancelled: boolean;
}

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

export class DependencyInstallError extends Error {
  constructor(
    readonly packageManager: PackageManager,
    readonly command: string,
    readonly dependencies: string[],
    readonly code: number | null,
    cause?: Error,
  ) {
    super(
      cause
        ? `Could not start ${packageManager}: ${cause.message}`
        : `Dependency install exited with code ${code}`,
      { cause },
    );
    this.name = "DependencyInstallError";
  }
}

export async function writeComponentFiles(
  baseDir: string,
  files: ComponentFile[],
  overwrite: boolean = false,
  baselines: Record<string, string> = {},
): Promise<WriteResult> {
  const written: string[] = [];
  const overwritten: string[] = [];
  const backups: string[] = [];
  const skipped: string[] = [];
  const preserved: string[] = [];
  const conflicts: Array<{ path: string; hunk: string }> = [];
  const unchanged: string[] = [];
  let cancelled = false;

  for (const file of files) {
    // Transform file path: components/button.tsx -> button.tsx
    const relativePath = toLocalRelativePath(file.path);
    const targetPath = path.join(baseDir, relativePath);

    // Check if file exists
    let content = file.content;
    if (existsSync(targetPath)) {
      const local = await readFile(targetPath, "utf-8");
      const differs = normalize(local) !== normalize(file.content);

      // Already the latest — nothing to do, and no reason to nag the user.
      if (!differs) {
        unchanged.push(targetPath);
        continue;
      }

      if (!overwrite) {
        // Distinguish a real content difference from a bare name clash, so the
        // user knows their copy is out of sync — not just that a file is there.
        const { confirm } = await prompts(
          {
            type: "confirm",
            name: "confirm",
            message: `${path.basename(targetPath)} differs from the registry version. Update?`,
            initial: false,
          },
          {
            // Stop here instead of exiting, so the caller can record the files already written.
            onCancel: () => {
              cancelled = true;
            },
          },
        );
        if (cancelled) break;
        if (!confirm) {
          skipped.push(targetPath);
          continue;
        }
      }
      const baseline = baselines[file.path];
      if (baseline !== undefined) {
        const merge = await mergeThreeWay(baseline, local, file.content);
        if (merge.conflicts) {
          const hunks = merge.content.match(/<<<<<<<[\s\S]*?>>>>>>>[^\n]*/g) ?? [merge.content];
          conflicts.push({ path: targetPath, hunk: hunks.join("\n") });
          continue;
        }
        content = merge.content;
        if (normalize(content) === normalize(local)) {
          preserved.push(targetPath);
          continue;
        }
      }
      backups.push(await backupFile(targetPath));
      overwritten.push(targetPath);
    }

    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, content);
    written.push(targetPath);
  }

  return { written, overwritten, backups, skipped, preserved, conflicts, unchanged, cancelled };
}

/** Never replace an earlier backup; abort the write if the backup fails. */
export async function backupFile(targetPath: string): Promise<string> {
  for (let index = 0; ; index += 1) {
    const backup = `${targetPath}.bak${index ? `.${index}` : ""}`;
    try {
      await copyFile(targetPath, backup, constants.COPYFILE_EXCL);
      return backup;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
}

export async function installDependencies(deps: string[], dev = false): Promise<void> {
  const packageManager = await detectPackageManager();
  const installCmd = packageManager === "npm" ? "install" : "add";
  const devFlag = dev ? (packageManager === "bun" ? "-d" : "-D") : undefined;
  const args = [installCmd, ...(devFlag ? [devFlag] : []), ...deps];
  const command = [packageManager, ...args].join(" ");

  return new Promise((resolve, reject) => {
    const child = spawn(packageManager, args, {
      stdio: "inherit",
    });

    child.once("error", (error) => {
      reject(new DependencyInstallError(packageManager, command, deps, null, error));
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new DependencyInstallError(packageManager, command, deps, code));
      }
    });
  });
}

const LOCKFILES: Array<[string, PackageManager]> = [
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["package-lock.json", "npm"],
];

/** Walk up from `start` to the nearest lockfile or `packageManager` field; default npm. */
export async function detectPackageManager(start = process.cwd()): Promise<PackageManager> {
  let dir = path.resolve(start);

  for (;;) {
    for (const [file, manager] of LOCKFILES) {
      if (existsSync(path.join(dir, file))) return manager;
    }

    try {
      const pkg = JSON.parse(await readFile(path.join(dir, "package.json"), "utf8"));
      const name = typeof pkg.packageManager === "string" ? pkg.packageManager.split("@")[0] : "";
      if (name === "pnpm" || name === "yarn" || name === "bun" || name === "npm") return name;
    } catch {
      // no readable package.json here; keep walking
    }

    const parent = path.dirname(dir);
    if (parent === dir) return "npm";
    dir = parent;
  }
}

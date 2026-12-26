import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import semver from "semver";
import type { Registry } from "./registry.ts";

const LOCKFILES = {
  "pnpm-lock.yaml": "pnpm",
  "yarn.lock": "yarn",
  "bun.lock": "bun",
  "package-lock.json": "npm",
};

/**
 * Install what the styles need. A package the project already has is never changed
 * for it: if that version is too old, stop before any file is written.
 */
export function ensureDependencies(root: string, registry: Registry, names: string[]): void {
  const missing: string[] = [];
  const outdated: string[] = [];
  const needed = names.flatMap((name) => Object.entries(registry.styles[name]!.dependencies ?? {}));
  for (const [name, range] of new Map(needed)) {
    const installed = installedVersion(root, name);
    if (!installed) missing.push(`${name}@${range}`);
    else if (!semver.satisfies(installed, range, { includePrerelease: true })) {
      outdated.push(`${name}@${range}`);
    }
  }
  const [command, verb] = packageManager(root);
  if (outdated.length) {
    throw new Error(
      `These styles need other versions of packages you already have. Nothing was changed.\n` +
        `Install them, then try again: ${command} ${verb} ${outdated.map((spec) => `"${spec}"`).join(" ")}`,
    );
  }
  if (!missing.length) return;
  console.log(`Installing ${missing.join(", ")}`);
  // Windows package managers are .cmd shims, which need a shell; quote for it, since ^ is special there.
  const windows = process.platform === "win32";
  const args = windows ? missing.map((spec) => `"${spec}"`) : missing;
  const result = spawnSync(command, [verb, ...args], { cwd: root, stdio: "inherit", shell: windows });
  if (result.status !== 0) {
    throw new Error("Installing dependencies failed. No styles were changed.");
  }
}

function installedVersion(root: string, name: string): string | undefined {
  // Walk up: a monorepo may hoist packages to its root.
  for (const dir of ancestors(root)) {
    const file = path.join(dir, "node_modules", name, "package.json");
    if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")).version;
  }
}

function packageManager(root: string): [command: string, verb: string] {
  for (const dir of ancestors(root)) {
    for (const [lockfile, command] of Object.entries(LOCKFILES)) {
      if (existsSync(path.join(dir, lockfile))) return [command, command === "npm" ? "install" : "add"];
    }
  }
  return ["npm", "install"];
}

function* ancestors(dir: string): Generator<string> {
  for (let current = path.resolve(dir); ; current = path.dirname(current)) {
    yield current;
    if (current === path.dirname(current)) return;
  }
}

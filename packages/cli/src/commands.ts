import { ensureDependencies } from "./dependencies.ts";
import { merge } from "./merge.ts";
import type { Project } from "./project.ts";
import type { Registry } from "./registry.ts";

/** Copy styles into the project. Never touches a file that already exists. */
export function add(project: Project, registry: Registry, names: string[]): void {
  const resolved = registry.resolve(names);
  const wanted = resolved.filter((name) => {
    const { file } = registry.styles[name]!;
    if (project.readLocal(file) === undefined) return true;
    if (project.state.styles.includes(name)) {
      console.log(`${project.localPath(file)}: already added, left as is`);
      return false;
    }
    throw new Error(`${project.localPath(file)} already exists and is not from Beaket. Nothing was changed.`);
  });
  ensureDependencies(project.root, registry, resolved);
  for (const name of wanted) copy(project, registry, name);
}

/**
 * Bring design changes into the project's own copies, keeping local edits.
 * Returns the number of files left alone because both sides changed the same lines.
 */
export function update(
  project: Project,
  registry: Registry,
  names: string[],
  options: { markConflicts?: boolean } = {},
): number {
  const { styles } = project.state;
  const untracked = names.find((name) => !styles.includes(name));
  if (untracked) throw new Error(`"${untracked}" has not been added to this project.`);

  const requested = (names.length ? names : styles).filter((name) => {
    if (Object.hasOwn(registry.styles, name)) return true;
    console.log(`${name}: no longer shipped by Beaket, your copy stays`);
    return false;
  });
  const resolved = registry.resolve(requested).filter((name) => {
    const { file } = registry.styles[name]!;
    if (project.readLocal(file) !== undefined || !styles.includes(name)) return true;
    console.log(`${project.localPath(file)}: deleted here, skipped (add ${name} to restore it)`);
    return false;
  });
  for (const name of resolved) {
    const { file } = registry.styles[name]!;
    if (!styles.includes(name) && project.readLocal(file) !== undefined) {
      throw new Error(`${project.localPath(file)} already exists and is not from Beaket. Nothing was changed.`);
    }
    if (styles.includes(name) && project.readBase(file) === undefined) {
      throw new Error(`.beaket/base/${file} is missing; restore it from version control. Nothing was changed.`);
    }
  }
  ensureDependencies(project.root, registry, resolved);

  let unresolved = 0;
  for (const name of resolved) {
    const { file } = registry.styles[name]!;
    const target = project.localPath(file);
    const upstream = registry.read(name);
    const local = project.readLocal(file);
    if (local === undefined) {
      copy(project, registry, name);
      continue;
    }
    const base = project.readBase(file)!;
    if (base === upstream) {
      console.log(`${target}: up to date`);
      continue;
    }
    const merged = merge(base, local, upstream);
    if (merged.conflicts && !options.markConflicts) {
      unresolved += 1;
      console.log(`${target}: left as is, both sides changed the same lines\n`);
      console.log(merged.content.match(/^<{7} [\s\S]*?^>{7} .*$/gm)?.join("\n\n"));
      console.log(`\nTo resolve it in your editor: ui update ${name} --mark-conflicts\n`);
      continue;
    }
    project.writeLocal(file, merged.content);
    project.track(name, file, upstream);
    console.log(`${target}: ${merged.conflicts ? "updated, resolve the marked conflicts" : "updated"}`);
  }
  return unresolved;
}

function copy(project: Project, registry: Registry, name: string): void {
  const { file } = registry.styles[name]!;
  const content = registry.read(name);
  project.writeLocal(file, content);
  project.track(name, file, content);
  console.log(`${project.localPath(file)}: added`);
}

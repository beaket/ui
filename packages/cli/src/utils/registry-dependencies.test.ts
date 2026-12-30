import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");

type Entry = { name: string; files: string[]; registryDependencies?: string[] };

const { components } = JSON.parse(
  readFileSync(path.join(root, "registry/registry.json"), "utf8"),
) as {
  components: Entry[];
};

// `add` copies every registry dependency, so one that the component never
// imports installs a file the user did not ask for.
it.each(components.map((entry) => [entry.name, entry] as const))(
  "%s declares exactly the registry components it imports",
  (_name, entry) => {
    const source = entry.files
      .filter((file) => file.endsWith(".tsx") && !/\.(stories|test)\./.test(file))
      .map((file) => readFileSync(path.join(root, "src", file), "utf8"))
      .join("\n");
    const imported = [...source.matchAll(/from\s+["']\.\/([\w-]+)["']/g)].map((m) => m[1]);
    expect([...(entry.registryDependencies ?? [])].sort()).toEqual([...new Set(imported)].sort());
  },
);

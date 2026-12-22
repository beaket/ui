import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import semver from "semver";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { add, update } from "./commands.ts";
import { Project } from "./project.ts";
import { Registry } from "./registry.ts";

const V1 = "one\ntwo\nthree\nfour\nfive\nsix\nseven\n";
let temp: string;
let root: string;
let styles: string;

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  temp = mkdtempSync(path.join(tmpdir(), "beaket-test-"));
  root = path.join(temp, "app");
  styles = path.join(temp, "styles");
  mkdirSync(root);
  mkdirSync(styles);
  writeFileSync(path.join(root, "package.json"), "{}");
  ship({ box: { file: "box.tsx" } }, { "box.tsx": V1 });
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(temp, { recursive: true });
});

function ship(registry: object, files: Record<string, string>) {
  writeFileSync(path.join(styles, "registry.json"), JSON.stringify(registry));
  for (const [file, content] of Object.entries(files)) {
    writeFileSync(path.join(styles, file), content);
  }
}
const open = () => Project.open(root);
const registry = () => new Registry(styles);
const local = path.join("components", "ui", "box.tsx");
const read = (file = local) => readFileSync(path.join(root, file), "utf8");
const edit = (content: string) => writeFileSync(path.join(root, local), content);

test("add copies a style and leaves an existing copy alone", () => {
  add(open(), registry(), ["box"]);
  expect(read()).toBe(V1);
  edit("mine\n");
  add(open(), registry(), ["box"]);
  expect(read()).toBe("mine\n");
});

test("add refuses to replace a file Beaket did not write", () => {
  mkdirSync(path.join(root, "components", "ui"), { recursive: true });
  edit("theirs\n");
  expect(() => add(open(), registry(), ["box"])).toThrow("already exists");
  expect(read()).toBe("theirs\n");
});

test("update merges a new design around local edits", () => {
  add(open(), registry(), ["box"]);
  edit(V1.replace("one", "ONE"));
  ship({ box: { file: "box.tsx" } }, { "box.tsx": V1.replace("seven", "SEVEN") });
  expect(update(open(), registry(), [])).toBe(0);
  expect(read()).toBe(V1.replace("one", "ONE").replace("seven", "SEVEN"));

  ship({ box: { file: "box.tsx" } }, { "box.tsx": V1.replace("seven", "7") });
  expect(update(open(), registry(), [])).toBe(0);
  expect(read()).toBe(V1.replace("one", "ONE").replace("seven", "7"));
});

test("a conflict changes nothing until the user asks for markers", () => {
  add(open(), registry(), ["box"]);
  const mine = V1.replace("four", "mine");
  edit(mine);
  ship({ box: { file: "box.tsx" } }, { "box.tsx": V1.replace("four", "upstream") });
  expect(update(open(), registry(), [])).toBe(1);
  expect(read()).toBe(mine);

  expect(update(open(), registry(), ["box"], { markConflicts: true })).toBe(0);
  expect(read()).toContain("<<<<<<< yours\nmine\n=======\nupstream\n>>>>>>> beaket\n");

  edit(mine);
  expect(update(open(), registry(), [])).toBe(0);
  expect(read()).toBe(mine);
});

test("update does not bring back a deleted style, and add does", () => {
  add(open(), registry(), ["box"]);
  rmSync(path.join(root, local));
  update(open(), registry(), []);
  expect(existsSync(path.join(root, local))).toBe(false);
  add(open(), registry(), ["box"]);
  expect(read()).toBe(V1);
});

test("update keeps a style that is no longer shipped", () => {
  add(open(), registry(), ["box"]);
  ship({}, {});
  expect(update(open(), registry(), [])).toBe(0);
  expect(read()).toBe(V1);
});

test("update stops before writing when a design needs newer behavior", () => {
  add(open(), registry(), ["box"]);
  const installed = path.join(root, "node_modules", "@beaket", "react");
  mkdirSync(installed, { recursive: true });
  writeFileSync(path.join(installed, "package.json"), JSON.stringify({ version: "0.1.0" }));
  ship(
    { box: { file: "box.tsx", dependencies: { "@beaket/react": "^0.2.0" } } },
    { "box.tsx": "new\n" },
  );
  expect(() => update(open(), registry(), [])).toThrow('npm install "@beaket/react@^0.2.0"');
  expect(read()).toBe(V1);
});

test("a Beaket UI 4 project is refused untouched", () => {
  writeFileSync(path.join(root, "beaket.ui.json"), "{}");
  expect(open).toThrow("npx @beaket/ui@4");
  expect(existsSync(path.join(root, ".beaket"))).toBe(false);
});

test("shipped styles exist and accept the current @beaket/react", () => {
  const shipped = new Registry(path.join(import.meta.dirname, "../styles"));
  const react = JSON.parse(
    readFileSync(path.join(import.meta.dirname, "../../react/package.json"), "utf8"),
  );
  for (const name of shipped.resolve(Object.keys(shipped.styles))) {
    expect(shipped.read(name)).not.toBe("");
    const range = shipped.styles[name]!.dependencies?.["@beaket/react"];
    if (range) expect(semver.satisfies(react.version, range)).toBe(true);
  }
});

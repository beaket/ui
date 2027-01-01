import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getConfig } from "./config.ts";

let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), "beaket-config-"));
  vi.spyOn(process, "cwd").mockReturnValue(directory);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(directory, { recursive: true, force: true });
});

it("rejects a config without a components path before any install or fetch", async () => {
  await writeFile(path.join(directory, "beaket.ui.json"), JSON.stringify({ css: "src/index.css" }));
  await expect(getConfig()).rejects.toThrow('beaket.ui.json: "components" must be a path string.');
});

it("returns a valid config and null when the file is absent", async () => {
  expect(await getConfig()).toBeNull();
  await writeFile(path.join(directory, "beaket.ui.json"), JSON.stringify({ components: "src/ui" }));
  expect(await getConfig()).toEqual({ components: "src/ui" });
});

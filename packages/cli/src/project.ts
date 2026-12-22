import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const STATE_DIR = ".beaket";

interface State {
  /** Where the copied styles live, relative to the project root. */
  dir: string;
  /** Names of the styles this project has taken. */
  styles: string[];
}

/**
 * A user's project. `.beaket/base` keeps each style exactly as Beaket shipped it,
 * so an update can tell the user's edits from ours without any network access.
 * It has to be committed along with the styles.
 */
export class Project {
  private constructor(
    readonly root: string,
    readonly state: State,
  ) {}

  static open(root: string, dir?: string): Project {
    if (!existsSync(path.join(root, "package.json"))) {
      throw new Error("No package.json here. Run this from your project's root.");
    }
    const file = path.join(root, STATE_DIR, "state.json");
    if (existsSync(file)) {
      const state: State = JSON.parse(readFileSync(file, "utf8"));
      if (dir && path.normalize(dir) !== path.normalize(state.dir)) {
        throw new Error(`Styles already live in ${state.dir}; --dir only applies to the first add.`);
      }
      return new Project(root, state);
    }
    if (existsSync(path.join(root, "beaket.ui.json"))) {
      throw new Error(
        "This project uses Beaket UI 4, which this version cannot update. Nothing was changed.\n" +
          "Keep using it with: npx @beaket/ui@4 <command>",
      );
    }
    const fallback = existsSync(path.join(root, "src")) ? "src/components/ui" : "components/ui";
    return new Project(root, { dir: dir ?? fallback, styles: [] });
  }

  localPath(file: string): string {
    return path.join(this.state.dir, file);
  }

  readLocal(file: string): string | undefined {
    return read(path.join(this.root, this.localPath(file)));
  }

  readBase(file: string): string | undefined {
    return read(path.join(this.root, STATE_DIR, "base", file));
  }

  writeLocal(file: string, content: string): void {
    write(path.join(this.root, this.localPath(file)), content);
  }

  /** Record what upstream looked like when the local file last took it in. */
  track(name: string, file: string, upstream: string): void {
    write(path.join(this.root, STATE_DIR, "base", file), upstream);
    if (!this.state.styles.includes(name)) this.state.styles.push(name);
    write(
      path.join(this.root, STATE_DIR, "state.json"),
      `${JSON.stringify(this.state, null, 2)}\n`,
    );
  }
}

function read(file: string): string | undefined {
  // A CRLF checkout is not an edit.
  return existsSync(file) ? readFileSync(file, "utf8").replaceAll("\r\n", "\n") : undefined;
}

function write(file: string, content: string): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

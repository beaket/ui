import { readFileSync } from "node:fs";
import path from "node:path";

export interface Style {
  file: string;
  requires?: string[];
  dependencies?: Record<string, string>;
}

/** The styles that ship inside this version of the CLI. */
export class Registry {
  readonly styles: Record<string, Style>;

  constructor(private readonly dir: string) {
    this.styles = JSON.parse(readFileSync(path.join(dir, "registry.json"), "utf8"));
  }

  read(name: string): string {
    return readFileSync(path.join(this.dir, this.styles[name]!.file), "utf8");
  }

  /** The named styles plus everything they require, requirements first. */
  resolve(names: string[]): string[] {
    const resolved = new Set<string>();
    const visit = (name: string) => {
      if (resolved.has(name)) return;
      if (!Object.hasOwn(this.styles, name)) {
        throw new Error(
          `Unknown component "${name}". Available: ${Object.keys(this.styles).join(", ")}`,
        );
      }
      this.styles[name]!.requires?.forEach(visit);
      resolved.add(name);
    };
    names.forEach(visit);
    return [...resolved];
  }
}

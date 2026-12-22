#!/usr/bin/env node
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { add, update } from "./commands.ts";
import { Project } from "./project.ts";
import { Registry } from "./registry.ts";

const HELP = `Usage:
  ui add <component...> [--dir <path>]          Copy styles into your project
  ui update [component...] [--mark-conflicts]   Merge new designs into your copies`;

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      dir: { type: "string" },
      "mark-conflicts": { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, ...names] = positionals;
  const registry = new Registry(fileURLToPath(new URL("../styles", import.meta.url)));

  if (values.help || !command) {
    console.log(`${HELP}\n\nComponents: ${Object.keys(registry.styles).join(", ")}`);
  } else if (command === "add" && names.length) {
    const project = Project.open(process.cwd(), values.dir);
    const first = !project.state.styles.includes("theme");
    add(project, registry, names);
    if (first && project.state.styles.includes("theme")) {
      console.log(
        `\nImport ${project.localPath("theme.css")} in your CSS, after Tailwind. Commit .beaket with your code.`,
      );
    }
  } else if (command === "update") {
    const project = Project.open(process.cwd());
    const unresolved = update(project, registry, names, {
      markConflicts: values["mark-conflicts"],
    });
    if (unresolved) process.exitCode = 1;
  } else {
    throw new Error(HELP);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

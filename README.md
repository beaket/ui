# Beaket UI

React components split in two: **behavior is an npm package you update, styles are code you own.**

> The rewrite is in progress. Nothing on this branch is published yet; the released version is 4.x on `main`.

| | Where | How it updates |
| --- | --- | --- |
| Behavior: focus, keyboard, accessibility, state | `@beaket/react` | Raise the version |
| Styles: classes, markup, icons, theme | Copied into your project | `npx @beaket/ui update`, only when you want the new design |

```sh
npx @beaket/ui add dialog      # copies dialog.tsx and theme.css, installs what they need
npx @beaket/ui update          # merges new designs around your edits
```

`add` also writes `.beaket/`, the original of every copied file. `update` compares against it to
keep your edits, so commit it. When you and Beaket changed the same lines, `update` leaves your file
alone and shows both sides; `--mark-conflicts` writes them into the file for you to resolve.

## The boundary

- `packages/react` has no class names, inline styles, icons, or user-visible text. A change there
  must not alter how anything looks.
- `packages/cli/styles` has no effects, event logic, or accessibility wiring. Anything that may need
  a bug fix later belongs in `packages/react`, because copied files are never fixed automatically.
- The parts, props and `data-*` attributes of `packages/react` are what copied files depend on.
  Removing or renaming one is a breaking change.
- A style that needs newer behavior raises its `@beaket/react` range in `styles/registry.json`.
  The CLI then refuses to write it until the project has that version.

## Development

Needs Node 22.13 or later, pnpm, and git.

```sh
pnpm install
pnpm build && pnpm typecheck && pnpm test
```

To add a component, write its behavior in `packages/react/src/<name>.tsx`, its style in
`packages/cli/styles/<name>.tsx`, and list the style in `packages/cli/styles/registry.json`.

## License

MIT

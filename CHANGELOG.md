# Changelog

## 0.1.3

Corrects the supported React range and refreshes the toolchain — no API changes.
The emitted `dist/index.js` and `dist/index.cjs` are byte-identical to 0.1.2.

- **Fixed: the peer range is `react >=18`, not `>=17`.** `useIntent` reads its
  enabled state through `useSyncExternalStore`, which React 17 does not export —
  so on 17 the first `useIntent` call threw a `TypeError`
  (`useSyncExternalStore is not a function`). The range (and the
  README's "React 17+") promised a version the code never ran on. Nothing that
  worked stops working: a React 17 install now gets a peer warning at install
  time instead of a crash at render time.
- **Fixed: CommonJS TypeScript projects could not import the package under
  `module: node16`.** `exports` had a single `types` entry shared by `import`
  and `require`, pointing at the ESM declaration file, so a `require` resolved
  ESM types and failed with TS1479 ("the referenced file is an ECMAScript
  module and cannot be imported with 'require'"). Each condition now names its
  own declarations — `index.d.ts` for `import`, `index.d.cts` for `require`,
  which the build was already emitting. ESM, bundler and `nodenext` consumers
  resolved correctly before and are unaffected.
- **React 19 is verified, and so is the floor.** Development and tests moved to
  React 19, and CI now runs typecheck, tests and build twice: on the React the
  lockfile pins, and on React 18 — the oldest version the peer range admits.
- **New guards in `test/docs.test.ts`**, so the floor can't drift again:
  `peerDependencies.react` must be a bare `>=N`, the README must state the same
  `N`, and the CI matrix must have a leg that runs on `N`.
- **Dev toolchain brought current**: Vite 6 → 8, Vitest 2 → 5, tsup 8 → 9,
  TypeScript 5 → 6, jsdom 25 → 29, `@vitejs/plugin-react` 4 → 6. This clears
  every `pnpm audit` advisory (24 → 0). All of them were in dev-only tooling —
  the package has no runtime dependencies, so nothing installed from npm was
  affected.
- `vitest.config.ts` sets the JSX runtime through `oxc` instead of `esbuild`:
  Vite 8 transforms with oxc and ignores the old option.
- `tsconfig.json` lists `"types": ["node"]`: TypeScript 6 no longer picks up
  `@types/*` packages implicitly, and `test/docs.test.ts` reads files from disk.
- The type declarations are equivalent; only the closing export statement is
  written differently (`export type { … }` on its own line), which is what
  tsup 9 emits.

## 0.1.2

Documentation hygiene — no API changes.

- **The README no longer carries version numbers.** The "Status & roadmap"
  section restated the release (`0.1.1 — core dispatch …`) and the Development
  section hardcoded a test count, both needing an edit every release. `package.json`
  is the version, this file is the history, and the npm badge renders the current
  number; the README describes only what the library does.
- **New: `test/docs.test.ts`** — two guards that fail `pnpm test` rather than
  relying on remembering: the README must contain no version literal, and every
  **runtime** export from `src/index.ts` must appear in the README's API table.
  (`export type` lines are exempt on purpose — the API table is for things you
  call or render, and types are visible in the editor.)
- **New: this file.** intentio had no changelog, so there was nowhere for the
  README to point when its version stamp came out.
- Added `@types/node` as a dev dependency so the new test typechecks under
  `tsc --noEmit` (it reads files from disk).
- **`CHANGELOG.md` now ships in the npm tarball.** `files` was `["dist"]`, and
  npm only force-includes `package.json`, the README and the licence — so the
  changelog this release introduces would never have reached anyone installing
  from npm. A new guard in `test/docs.test.ts` keeps it listed.

## 0.1.1

First published release. `0.1.0` was tagged but never reached npm — the name had
been used and unpublished previously, which blocks reuse of that exact version.

- Focus-scoped command dispatch for React: one intent, dispatched by keyboard
  shortcuts, buttons, and (soon) a command palette alike, resolved by where
  focus is.
- `defineIntent` / `<Shortcuts>` / `<Actions>` + `handle` / `useIntent`.
- Payload-carrying shortcuts (`[intent, payload]` in a `Shortcuts` map).
- Keybinding parser with `Mod` (⌘ on macOS, Ctrl elsewhere), modifiers, and
  named keys.
- Playground app, demo GIF, and hero banner.

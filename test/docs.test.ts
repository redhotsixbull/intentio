// Guards against the documentation drifting from the code — the TypeScript
// counterpart of the `docs_freshness_test.dart` / `readme_snippets_test.dart`
// pair used by the Flutter packages in this workspace.
//
// The mistakes these catch actually happened next door: a README that restated
// the version and went stale (pub.dev served a README calling a shipped release
// a prerelease, for the whole release), and public API added with no entry in
// the reference.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

// vitest runs with the project root as cwd.
const read = (p: string): string => readFileSync(join(process.cwd(), p), 'utf8');

describe('docs stay current', () => {
  it('README carries no version literals', () => {
    // Versions rot. `package.json` is the source of truth and the npm badge
    // renders the current number — the README should never restate either.
    const offenders = read('README.md')
      .split('\n')
      .filter((line) => !line.includes('img.shields.io'))
      .filter((line) => /\d+\.\d+\.\d+(-\w+\.\d+)?/.test(line))
      .map((line) => line.trim());

    expect(
      offenders,
      `README.md must not hardcode versions. Offending lines:\n${offenders.join('\n')}`,
    ).toEqual([]);
  });

  it('CHANGELOG top entry matches package.json version', () => {
    const version = JSON.parse(read('package.json')).version as string;
    const newest = /^##\s+(\S+)/m.exec(
      read('CHANGELOG.md').replace(/^# Changelog\n/, ''),
    )?.[1];

    expect(
      newest,
      'CHANGELOG.md must open with the version in package.json — bump both together.',
    ).toBe(version);
  });

  it('CHANGELOG.md ships in the npm tarball', () => {
    // npm force-includes only package.json, the README and the licence. Anything
    // else has to be listed in `files` — and a changelog nobody installing from
    // npm can read is not much of a changelog.
    const files = JSON.parse(read('package.json')).files as string[];

    expect(
      files,
      "package.json `files` must list CHANGELOG.md, or it won't reach npm consumers.",
    ).toContain('CHANGELOG.md');
  });

  it('README documents every runtime export', () => {
    // `export type` lines are omitted on purpose: the README's API table is for
    // things you call or render, and TS types are visible in the editor anyway.
    const index = read('src/index.ts');
    const exported = [...index.matchAll(/^export \{([^}]+)\}/gm)]
      .filter((m) => !m[0].startsWith('export type'))
      .flatMap((m) => (m[1] ?? '').split(','))
      .map((name) => name.trim())
      .filter(Boolean);

    expect(exported.length).toBeGreaterThan(0);

    const readme = read('README.md');
    const undocumented = exported.filter((name) => !readme.includes(name));

    expect(
      undocumented,
      `These runtime exports are missing from the README's API table: ${undocumented.join(', ')}`,
    ).toEqual([]);
  });
});

// `peerDependencies.react` owns the "oldest React we support" fact. Through
// 0.1.2 it said `>=17`, and the README repeated "React 17+", while `useIntent`
// imported `useSyncExternalStore` — an API React 17 doesn't have. The first
// render threw on the oldest version the package claimed to support, and no
// test could notice because the suite only ever ran on the installed React.
describe('the React floor is stated once and actually run', () => {
  const peerRange = (): string =>
    (JSON.parse(read('package.json')).peerDependencies as Record<string, string>).react ?? '';
  const floor = (): string | undefined => /^>=(\d+)$/.exec(peerRange())?.[1];

  it('peerDependencies.react is a plain `>=N` floor', () => {
    expect(
      floor(),
      `peerDependencies.react is "${peerRange()}" — keep it a bare \`>=N\` so the guards below can read the floor.`,
    ).toBeDefined();
  });

  it('README states the same floor as package.json', () => {
    const stated = /React (\d+)\+ \(peer dependency\)/.exec(read('README.md'))?.[1];

    expect(
      stated,
      'The README Install section must say "React N+ (peer dependency)" with N matching peerDependencies.react.',
    ).toBe(floor());
  });

  it('CI runs the suite on the floor', () => {
    // A range is a claim; the matrix leg is what checks it. Anything `src`
    // imports that the floor lacks fails that leg's typecheck or tests.
    const matrix = /^\s*react:\s*\[([^\]]*)\]/m.exec(read('.github/workflows/ci.yml'))?.[1] ?? '';
    const legs = matrix.split(',').map((leg) => leg.trim());

    expect(
      legs,
      `The CI matrix (react: [${matrix}]) must include ${floor()}, the peerDependencies floor — otherwise nothing runs the code on the oldest React it claims to support.`,
    ).toContain(floor());
  });
});

// The package ships two builds, ESM and CommonJS, and `"type": "module"` makes
// a bare `.d.ts` an *ESM* declaration. Through 0.1.2 `exports` had one shared
// `types` entry pointing at it, so a CommonJS TypeScript project on
// `module: node16` resolved ESM types for a `require` and failed with TS1479 —
// while the `.d.cts` that tsup emits for exactly that case sat unused in dist.
describe('each build resolves its own type declarations', () => {
  type Condition = { types?: string; default?: string };
  const root = (): Record<string, Condition | string> =>
    (JSON.parse(read('package.json')).exports as Record<string, Record<string, Condition | string>>)['.'] ?? {};

  it('`exports` has no shared top-level `types`', () => {
    expect(
      root().types,
      'A `types` entry beside `import`/`require` applies to both and can only be right for one of them.',
    ).toBeUndefined();
  });

  it.each([
    ['import', '.js', '.d.ts'],
    ['require', '.cjs', '.d.cts'],
  ])('`%s` pairs a %s build with %s types', (condition, runtimeExt, typesExt) => {
    const entry = root()[condition] as Condition;

    expect(entry?.default?.endsWith(runtimeExt), `exports["."].${condition}.default`).toBe(true);
    expect(entry?.types?.endsWith(typesExt), `exports["."].${condition}.types`).toBe(true);
    // `types` must come first: conditions are matched in order.
    expect(Object.keys(entry)[0]).toBe('types');
  });
});

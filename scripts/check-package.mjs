// Checks the *built* package the way a consumer meets it, after `pnpm build`.
// `test/docs.test.ts` checks the shape of package.json; this checks that what
// it points at exists and loads. Run in CI after the build (`pnpm check:package`).
//
// Why: through 0.1.2 `exports` sent CommonJS TypeScript users to the ESM
// declaration file while the right one sat unused in dist, and nothing ran the
// built output at all — the tests import `src/`.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const problems = [];
const fail = (msg) => problems.push(msg);

// 1. Every file package.json points at exists.
const targets = [
  ['main', pkg.main],
  ['module', pkg.module],
  ['types', pkg.types],
];
const walk = (node, path) => {
  if (typeof node === 'string') targets.push([path, node]);
  else for (const [k, v] of Object.entries(node ?? {})) walk(v, `${path}.${k}`);
};
walk(pkg.exports, 'exports');
for (const [where, file] of targets) {
  if (!file) fail(`${where} is missing`);
  else if (!existsSync(join(root, file))) fail(`${where} → ${file} does not exist (did the build run?)`);
}

// 2. Both builds load and expose the same runtime API.
const expected = ['Actions', 'Shortcuts', 'defineIntent', 'handle', 'useIntent'];
const cjs = createRequire(join(root, 'package.json'))(join(root, pkg.exports['.'].require.default));
const esm = await import(pathToFileURL(join(root, pkg.exports['.'].import.default)).href);
for (const [name, mod] of [['require', cjs], ['import', esm]]) {
  const keys = Object.keys(mod).filter((k) => k !== 'default').sort();
  if (JSON.stringify(keys) !== JSON.stringify(expected)) {
    fail(`${name}() exposes [${keys}] — expected [${expected}]`);
  }
}

if (problems.length) {
  console.error(`check-package: ${problems.length} problem(s)\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}
console.log(`check-package: ok — ${targets.length} paths exist; ESM and CJS both load [${expected.join(', ')}]`);

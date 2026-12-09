import { mkdtemp, cp, mkdir, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
// Freeze first: teammates may be editing production during a long matrix run.
const root = resolve(import.meta.dirname, '..');
const temp = await mkdtemp(join(tmpdir(), 'pixel-pirate-validation-'));
await cp(join(root, 'src'), join(temp, 'src'), { recursive: true });
await mkdir(join(temp, 'scripts'));
for (const file of ['pirate-validation-pacing.ts', 'playthrough.ts'])
  await cp(join(root, 'scripts', file), join(temp, 'scripts', file));
await writeFile(join(temp, 'package.json'), '{"type":"module"}');
console.log('Frozen source:', temp);
const child = spawnSync(
  process.execPath,
  ['--experimental-strip-types', 'scripts/pirate-validation-pacing.ts'],
  { cwd: temp, stdio: 'inherit' },
);
if (child.status !== 0) process.exit(child.status ?? 1);
const report = await readFile(join(temp, 'artifacts/pirate-design-2026-12-09/pacing.json'), 'utf8');
await writeFile(join(root, 'docs/pirate-validation-no-raid.json'), report);

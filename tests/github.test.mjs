import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { catalog, snapshot } from '../src/worker/github.mjs';

const a = 'a'.repeat(40);
const b = 'b'.repeat(40);
const file = (filename, patch = '@@ diff') => ({ filename, patch, status: 'modified' });
test('filtra archivos sensibles, binarios y generados, redacta y cuenta la cobertura parcial', () => {
  const files = ['.env.js', 'dist/app.js', 'package-lock.json', 'x.png', 'x.generated.ts'].map(p => file(p));
  files.push(file('auth.ts', '+password = "private"\n' + 'x'.repeat(1200)), file('empty.ts', null));
  const result = catalog(files, a, b);
  assert.equal(result.omitted, 6);
  assert.equal(result.shortened, 1);
  assert.equal(result.evidence[0].excerpt.length, 1000);
  assert.doesNotMatch(result.evidence[0].excerpt, /private/);
  assert.ok(result.evidence[0].url.endsWith(a + '...' + b));
});
test('propaga cuota agotada', async () => {
  await assert.rejects(snapshot(async () => new Response(null, {status: 403, headers: {'x-ratelimit-remaining': '0'}})), /403.*0/);
});
test('dos repos demo tienen SHA idénticos, tres autores y los solapamientos previstos', () => {
  const seed = () => execFileSync(process.execPath, ['scripts/demo.mjs'], {encoding: 'utf8'}).trim();
  const [first, second] = [seed(), seed()];
  const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], {encoding: 'utf8'}).trim();
  assert.equal(git(first, 'show-ref'), git(second, 'show-ref'));
  assert.equal(new Set(git(first, 'log', '--all', '--format=%an').split(/\r?\n/)).size, 3);
  for (const [branch, paths] of [['batch',['batch.json','limits.js']], ['retry',['limits.js','retry.json']], ['guide',['README.md']]]) {
    assert.deepEqual(git(first, 'diff', '--name-only', 'main...' + branch).split(/\r?\n/), paths);
  }
});

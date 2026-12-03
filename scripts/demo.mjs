import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

mkdirSync('.local', { recursive: true });
const dir = mkdtempSync(resolve('.local/demo-'));
const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: 'NUL' };
const git = (...args) => execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'commit.gpgSign=false', ...args], {
  cwd: dir, env, encoding: 'utf8'
}).trim();
git('init', '-q', '-b', 'main');
function commit(author, day, file, contents, message) {
  for (const role of ['AUTHOR', 'COMMITTER']) {
    env['GIT_' + role + '_NAME'] = author + ' (demo)';
    env['GIT_' + role + '_EMAIL'] = author.toLowerCase() + '@example.invalid';
    env['GIT_' + role + '_DATE'] = '2026-12-0' + day + 'T00:00:00Z';
  }
  writeFileSync(join(dir, file), contents + '\n');
  git('add', '--', file);
  git('commit', '-qm', message);
}
commit('Ana', 1, 'limits.js', 'export const limit = 3;', 'Define el límite inicial');
for (const [branch, author, file, contents, message] of [
  ['batch', 'Ana', 'limits.js', 'export const limit = 5;', 'Amplía el lote a cinco'],
  ['retry', 'Luis', 'limits.js', 'export const limit = 2;', 'Reduce el lote a dos'],
  ['guide', 'Eva', 'README.md', '# Guía del lote', 'Inicia la guía']
]) {
  git('switch', '-q', '-c', branch, 'main');
  commit(author, 2, file, contents, message);
  if (branch === 'batch') commit(author, 3, 'batch.json', '{"size":5}', 'Documenta el tamaño de lote en configuración');
  if (branch === 'retry') commit(author, 3, 'retry.json', '{"limit":2}', 'Añade el límite de reintentos en configuración');
}
git('switch', '-q', 'main');
console.log(dir);

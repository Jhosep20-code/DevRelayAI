import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { catalog, redact } from '../src/worker/github.mjs';
import { refs, comparison, repo } from '../src/worker/demo.mjs';

const a = 'a'.repeat(40);
const b = 'b'.repeat(40);
const file = (filename, patch = '@@ diff') => ({ filename, patch, status: 'modified' });
test('filtra archivos sensibles, binarios y generados, redacta y cuenta la cobertura parcial', () => {
  const files = ['.env.js', 'dist/app.js', 'package-lock.json', 'x.png', 'x.generated.ts'].map(p => file(p));
  files.push(file('auth.ts', '+password = "private"\n' + 'x'.repeat(1200)), file('empty.ts', null));
  const result = catalog(files, a, b, repo);
  assert.equal(result.omitted, 6);
  assert.equal(result.shortened, 1);
  assert.equal(result.evidence[0].excerpt.length, 1000);
  assert.doesNotMatch(result.evidence[0].excerpt, /private/);
  assert.ok(result.evidence[0].url.endsWith(a + '...' + b));
});
test('REST de la demo restringe destino, obtiene base común y propaga cuota agotada', async t => {
  const fake=t.mock.method(globalThis,'fetch',async ()=>new Response(null,{status:403}));
  await assert.rejects(refs(), /403/);
  fake.mock.mockImplementation(async(url,options)=>{
    assert.ok(url.startsWith('https://api.github.com/repos/'+repo+'/'));
    assert.equal(options.redirect,'manual');
    const payload=url.includes('/branches') ? ['main','batch','retry','guide'].map(name=>({name,commit:{sha:name==='main'?a:b}}))
      : {merge_base_commit:{sha:a},ahead_by:1,total_commits:1,commits:[{sha:b,commit:{message:'Demo'}}],files:[file('actual.js')]};
    return Response.json(payload);
  });
  const heads=await refs();
  const result=await comparison('batch',heads);
  assert.equal(result.mergeBase,a);
  assert.deepEqual(result.paths,['actual.js']);
  await assert.rejects(comparison('externa',heads),/inválida/);
});
test('redacta credenciales de conexión, JWT y Slack',()=>{
  for(const example of ['postgres://user:sample@host/db','eyJhbGci.sample.signature','xoxb-demo-placeholder']){
    const filtered=redact(example);
    assert.ok(filtered.includes('[redactado]'));
    assert.ok(!filtered.includes('sample')&&!filtered.includes('xoxb'));
  }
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
test('vista de commit aplica política de archivos y redacción',async()=>{
  const {commitView}=await import('../src/worker/github.mjs');
  const view=commitView({sha:b,commit:{message:'Fix token=abc123\n\ncuerpo',author:{name:'Ana (demo)',date:'2026-12-01T00:00:00Z'}},
    parents:[{sha:a}],stats:{additions:2,deletions:1},files:[file('.env.local','+KEY=1'),file('logo.png',null),file('app.js','+const key = "ghp_abcdefghijklmnop";')]},repo);
  assert.doesNotMatch(view.message,/abc123/);
  assert.equal(view.files[0].hidden,'Excluido por la política de seguridad');
  assert.equal(view.files[0].patch,undefined);
  assert.equal(view.files[1].hidden,'Sin diff textual disponible');
  assert.doesNotMatch(view.files[2].patch,/ghp_/);
  assert.deepEqual(view.parents,[a]);
  assert.throws(()=>commitView({sha:'x'},repo),/SHA/);
});

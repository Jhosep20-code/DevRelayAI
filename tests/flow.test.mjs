import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { createApp } from '../src/worker/app.mjs';
import { collisions } from '../src/worker/demo.mjs';
import { validateHandoff } from '../src/worker/handoff.mjs';

const load = name => JSON.parse(readFileSync('docs/evidencias/demo-' + name + '.json', 'utf8'));
const batch = load('batch'), retry = load('retry');
const guide = { ...batch.snapshot, branch: 'guide', paths: ['README.md'] };
test('el radar compara rutas por rama activa y conserva los dos enlaces', () => {
  const result = collisions([batch.snapshot, retry.snapshot, guide]);
  assert.deepEqual(result, [{ path: 'limits.js', branches: ['batch','retry'], urls: [batch.snapshot.url, retry.snapshot.url] }]);
  assert.deepEqual(collisions([batch.snapshot, { ...retry.snapshot, active: false }]), []);
});
test('las citas de dos ramas multiarchivo apuntan al catálogo de su snapshot', () => {
  for (const record of [batch, retry]) {
    validateHandoff(record.handoff, record.snapshot.evidence);
    assert.equal(record.snapshot.evidence.length, 2);
    assert.equal(new Set(record.handoff.hechos.flatMap(c => c.ids)).size, 2);
  }
  assert.throws(() => validateHandoff({ ...batch.handoff, hechos:[{ texto:'Agregó {size:5}', ids:['E001'] }] }, batch.snapshot.evidence));
});
test('Hono y D1 aíslan sesiones y aplican corrección, revisión, obsolescencia y aceptación atómica', async () => {
  const platform = await getPlatformProxy({environment:'local', persist:false, remoteBindings:false});
  try {
    const DB = platform.env.DB;
    const sql = ['0001_demo.sql','0002_resources.sql'].map(name=>readFileSync('migrations/'+name,'utf8')).join('\n');
    for (const statement of sql.trim().split(/;\s*(?=CREATE )/)) await DB.prepare(statement).run();
    let calls = 0;
    const env = { DB, AI:{ run:async () => { calls++; return { response: batch.handoff }; } } };
    const snapshots = {batch:batch.snapshot,retry:retry.snapshot,guide};
    let tips = { main:batch.snapshot.base, ...Object.fromEntries(Object.entries(snapshots).map(([k,s])=>[k,s.head])) };
    const app = createApp({refs:async()=>({...tips}),comparison:async(b, heads)=>({...snapshots[b],head:heads[b]})});
    const origin = 'https://demo.test';
    async function call(path, cookie, data, expected=200, source=origin) {
      const headers = {Origin:source,'Content-Type':'application/json'};
      if (cookie) headers.Cookie=cookie;
      const res = await app.request(origin+'/api/'+path,{method:data===undefined?'GET':'POST',headers,body:JSON.stringify(data)},env);
      const json=await res.json();
      assert.equal(res.status,expected,JSON.stringify(json));
      return { json, cookie:res.headers.get('Set-Cookie')?.split(';')[0] };
    }
    const a=(await call('demo')).cookie, b=(await call('demo')).cookie;
    const form={branch:'batch',recipient:'Luis',note:'Revisar el límite'};
    const profile=actor=>call('profile',a,{actor});
    const make=async(extra={})=>(await call('handoffs',a,{...form,...extra},201)).json.id;
    const act=(id,action,data,status)=>call('handoffs/'+id+'/'+action,a,data,status);
    await call('handoffs',a,form,403,'https://foreign.test');
    await call('handoffs',a,{...form,branch:'otro'},400);
    const first=await make();
    await call('handoffs',a,form,409);
    await act(first,'accept',{},403);
    await call('handoffs/'+first+'/accept',b,{},404);
    await profile('Luis');
    await act(first,'correction',{reason:'Aclarar el alcance'});
    assert.equal((await call('demo',a)).json.branches[0].owner,'Ana');
    await profile('Ana');
    await call('handoffs',a,form,409);
    const second=await make({previous:first});
    assert.equal(calls,1);
    await profile('Luis');
    tips={...tips,batch:'f'.repeat(40)};
    await act(second,'accept',{},409);
    await profile('Ana');
    const third=await make({previous:second});
    await profile('Luis');
    await act(third,'accept',{});
    await act(third,'accept',{},409);
    const end=(await call('demo',a)).json;
    assert.equal(end.branches[0].owner,'Luis');
    assert.deepEqual(end.handoffs.map(r=>r.state),['ACCEPTED','SUPERSEDED','CORRECTION_REQUESTED']);
    const other=(await call('demo',b)).json;
    assert.equal(other.handoffs.length,0);
    assert.equal(other.branches[0].owner,'Ana');
    // Exercise both ceilings on isolated D1 without making paid or live requests.
    tips={...tips,batch:'e'.repeat(40)};
    const beforeLimit=calls;
    const window=Math.floor(Date.now()/86400000);
    const sessionKey='ai:'+b.slice('relay='.length)+':'+window;
    await DB.prepare('INSERT OR REPLACE INTO usage VALUES(?,?,?)').bind(sessionKey,6,(window+1)*86400000).run();
    await call('handoffs',b,form,429);
    await DB.prepare('DELETE FROM usage WHERE key=?').bind(sessionKey).run();
    await DB.prepare('UPDATE usage SET count=18 WHERE key=?').bind('ai:global:'+window).run();
    await call('handoffs',b,form,429);
    assert.equal(calls,beforeLimit);
  } finally { await platform.dispose(); }
});

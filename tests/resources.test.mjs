import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {getPlatformProxy} from 'wrangler';
import {createApp} from '../src/worker/app.mjs';
import {catalogVersion,withTimeout} from '../src/worker/resources.mjs';

const record = JSON.parse(readFileSync('docs/evidencias/demo-batch.json','utf8'));
async function fixture(t, verified = []) {
  const platform = await getPlatformProxy({environment:'local',persist:false,remoteBindings:false});
  t.after(()=>platform.dispose());
  const {DB} = platform.env;
  for (const file of readdirSync('migrations').sort()) {
    const sql = readFileSync('migrations/'+file,'utf8').trim();
    for (const s of sql.split(/;\s*(?=CREATE )/)) await DB.prepare(s).run();
  }
  const tips = {main:record.snapshot.base,batch:record.snapshot.head,retry:'b'.repeat(40),guide:'c'.repeat(40)};
  const source = {
    refs:async()=>({...tips}),
    comparison:async(branch,heads)=>({...record.snapshot,branch,head:heads[branch]})
  };
  const AI = {run:async()=>({response:record.handoff})};
  const app = createApp(source,verified);
  async function req(path,cookie,body,ip='local'){
    const origin='https://demo.test';
    const headers={'CF-Connecting-IP':ip,Origin:origin,'Content-Type':'application/json'};
    if(cookie) headers.Cookie=cookie;
    return app.request(origin+'/api/'+path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined},{DB,AI});
  }
  async function session(ip) {
    const r=await req('demo',null,null,ip);
    assert.equal(r.status,200);
    return r.headers.get('set-cookie').split(';')[0];
  }
  return {DB,source,tips,AI,req,session};
}
const form = {branch:'batch',recipient:'Luis'};
test('última vista completa persiste tras fallo de diff y refs, sin autorizar generar ni aceptar',async t=>{
  const {DB,source,tips,req,session}=await fixture(t);
  const cookie=await session();
  const before=await (await req('demo',cookie)).json();
  const pending=await (await req('handoffs',cookie,form)).json();
  tips.batch='d'.repeat(40);
  await DB.prepare('DELETE FROM cache WHERE key=?').bind(catalogVersion+':tips').run();
  let failures=0;
  source.comparison=async()=>{failures++;throw Error('offline');};
  for(let i=0;i<2;i++){
    const view=await (await req('demo',cookie)).json();
    assert.equal(view.fallback,true);
    assert.equal(view.checkedAt,before.checkedAt);
    assert.deepEqual(view.branches,before.branches);
    assert.equal(view.handoffs.length,1);
  }
  assert.equal(failures,1);
  source.refs=async()=>{throw Error('offline');};
  assert.equal((await req('handoffs',cookie,form)).status,503);
  await req('profile',cookie,{actor:'Luis'});
  assert.equal((await req('handoffs/'+pending.id+'/accept',cookie,{})).status,503);
});
test('cuatro sesiones concurrentes comparten una sola generación y el resto reutiliza el resultado',async t=>{
  const {req,session,AI}=await fixture(t);
  const cookies=await Promise.all([1,2,3,4].map(i=>session('client'+i)));
  const started=Promise.withResolvers(), release=Promise.withResolvers();
  let calls=0;
  AI.run=async()=>{calls++;started.resolve();await release.promise;return {response:record.handoff};};
  const winner=req('handoffs',cookies[0],form);
  await started.promise;
  try {
    const others=await Promise.all(cookies.slice(1).map(c=>req('handoffs',c,form)));
    assert.deepEqual(others.map(x=>x.status),[409,409,409]);
  } finally { release.resolve(); }
  assert.equal((await winner).status,201);
  assert.equal((await req('handoffs',cookies[1],form)).status,201);
  assert.equal(calls,1);
});
test('topes de sesiones y solicitudes se aplican por cliente antes de crear más sesiones',async t=>{
  const {req,DB,session}=await fixture(t);
  const cookie=await session();
  for(let i=1;i<8;i++) await session();
  assert.equal((await req('demo')).status,429);
  assert.equal((await DB.prepare('SELECT COUNT(*) n FROM sessions').first()).n,8);
  await DB.prepare("UPDATE usage SET count=90 WHERE key LIKE 'requests:%'").run();
  assert.equal((await req('demo',cookie)).status,429);
  assert.equal((await req('demo',null,null,'otro')).status,200);
});
test('el timeout del binding libera una solicitud bloqueada',async()=>{
  await assert.rejects(withTimeout(()=>new Promise(()=>{}),10),err=>err.status===504);
});
test('respaldo verificado, cobertura del relevo, aceptación simultánea y cookie caducada',async t=>{
  const {req,session,source,AI,DB}=await fixture(t,[record]);
  const read=source.comparison;
  source.comparison=async(...args)=>({...await read(...args),omitted:1,omittedPaths:['generated.js'],shortened:1,commitsPartial:true});
  // Changed coverage must be represented in the persisted handoff.
  const a=await session();
  AI.run=async()=>({response:record.handoff});
  const res=await req('handoffs',a,form);
  assert.equal(res.status,201);
  const id=(await res.json()).id;
  const view=await (await req('demo',a)).json();
  assert.deepEqual(view.handoffs[0].coverage.omittedPaths,['generated.js']);
  assert.equal(view.handoffs[0].coverage.commitsPartial,true);
  await req('profile',a,{actor:'Luis'});
  const answers=await Promise.all([1,2].map(()=>req('handoffs/'+id+'/accept',a,{})));
  assert.deepEqual(answers.map(r=>r.status).sort(),[200,409]);
  await DB.prepare('UPDATE sessions SET expires=0 WHERE id=?').bind(a.slice(6)).run();
  assert.equal((await req('profile',a,{actor:'Eva'})).status,401);
  const renewed=await req('demo',a);
  assert.notEqual(renewed.headers.get('set-cookie').split(';')[0],a);
  assert.equal((await renewed.json()).handoffs.length,0);
});
test('salida no respaldada devuelve 502 con dos intentos y libera la reserva',async t=>{
  const {req,session,AI}=await fixture(t);
  const cookie=await session();
  let calls=0;
  AI.run=async()=>{calls++;return {response:{}};};
  const r=await req('handoffs',cookie,form);
  assert.equal(r.status,502);
  assert.match((await r.json()).error,/verificable/);
  assert.equal(calls,2);
  AI.run=async()=>({response:record.handoff});
  assert.equal((await req('handoffs',cookie,form)).status,201);
});
test('las capturas verificadas evitan invocar al modelo',async t=>{
  const {req,session,AI}=await fixture(t,[record]);
  AI.run=async()=>assert.fail('Inferencia innecesaria');
  const cookie=await session();
  assert.equal((await req('handoffs',cookie,form)).status,201);
  assert.equal((await (await req('demo',cookie)).json()).handoffs[0].fromCache,true);
});
test('commit consultable en la app: solo SHA de las ramas demo y caché inmutable',async t=>{
  const {source,req,session}=await fixture(t);
  const cookie=await session();
  const ref=record.snapshot.commits[0].url.split('/').at(-1);
  let calls=0;
  source.commit=async sha=>{calls++;return {sha,title:'Demo',files:[{path:'limits.js',patch:'@@ -1 +1 @@'}]};};
  assert.equal((await req('demo/commits/no-sha',cookie)).status,400);
  assert.equal((await req('demo/commits/'+'f'.repeat(40),cookie)).status,404);
  for (let i=0;i<2;i++) {
    const r=await req('demo/commits/'+ref,cookie);
    assert.equal(r.status,200);
    const body=await r.json();
    assert.equal(body.branch,'batch');
    assert.equal(body.files[0].path,'limits.js');
  }
  assert.equal(calls,1);
  assert.equal((await req('demo/commits/'+ref,null)).status,401);
});

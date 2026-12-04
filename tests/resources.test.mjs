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

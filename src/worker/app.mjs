import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { db, fail, day, cached, store, charge, digest, catalogVersion, handoffKey, acquire, cleanup, withTimeout } from './resources.mjs';
import { z } from 'zod';
import { repo, initialOwners, refs, comparison, commit, collisions } from './demo.mjs';
import { cloudflareRunner, generateHandoff, InvalidHandoff, model, promptVersion, validateHandoff } from './handoff.mjs';
import batchResult from '../../docs/evidencias/demo-batch.json' with { type: 'json' };
import retryResult from '../../docs/evidencias/demo-retry.json' with { type: 'json' };
import guideResult from '../../docs/evidencias/demo-guide.json' with { type: 'json' };
import initialView from '../../docs/evidencias/github-demo.json' with { type: 'json' };
import recordedCommits from '../../docs/evidencias/github-commits.json' with { type: 'json' };

const branches = Object.keys(initialOwners);
const people = Object.values(initialOwners);
const changes = result => result.meta.changes;
function readablePayload(raw) {
  const payload = JSON.parse(raw);
  try { validateHandoff(payload.handoff,payload.evidence); }
  catch {
    return {...payload, invalid:true, handoff:{hechos:[],inferencias:[],desconocidos:[],pasosSugeridos:[]}};
  }
  return payload;
}
async function body(c, schema) {
  const result = schema.safeParse(await c.req.json().catch(() => null));
  if (!result.success) fail(400, 'Revisa los datos del formulario.');
  return result.data;
}

export function createApp(source = { refs, comparison, commit }, verified = [], seed = null, recorded = {}) {
  const app = new Hono();
  app.onError((err, c) => {
    if (err instanceof InvalidHandoff) {
      console.warn('Relevo descartado:',err.message);
      return c.json({error:'La IA no produjo un relevo verificable tras dos intentos.'},502);
    }
    const expected = err instanceof HTTPException;
    return c.json({ error: expected ? err.message : 'Servicio temporalmente no disponible. Vuelve a intentar.' }, expected ? err.status : 503);
  });
  app.use('/api/*', bodyLimit({ maxSize: 4096, onError: c => c.json({ error: 'Formulario demasiado grande.' }, 413) }));
  app.use('/api/*', async (c, next) => {
    c.header('X-Content-Type-Options','nosniff');
    c.header('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
    c.header('Cache-Control', 'private, no-store');
    const url = new URL(c.req.url);
    const client = await digest(Math.floor(Date.now()/day)+':'+(c.req.header('CF-Connecting-IP') || 'local'));
    c.set('client',client);
    await charge(c,'requests:'+client,90,60000);
    if (c.req.method !== 'GET' && (c.req.header('Origin') !== url.origin ||
        !c.req.header('Content-Type')?.startsWith('application/json'))) fail(403, 'Origen o formato inválido.');
    const cookie = getCookie(c, 'relay');
    let session = cookie && await db(c, 'SELECT id,actor FROM sessions WHERE id=? AND expires>?', cookie, Date.now()).first();
    if (!session) {
      if (c.req.method !== 'GET' || c.req.path !== '/api/demo') fail(401, 'Abre la demo para iniciar una sesión.');
      await charge(c,'sessions:'+client,8,3600000);
      await charge(c,'sessions:global',240);
      await cleanup(c);
      session = { id: crypto.randomUUID(), actor: 'Ana' };
      const now = Date.now();
      await c.env.DB.batch([
        db(c, 'INSERT INTO sessions(id,expires) VALUES(?,?)', session.id, now + day),
        ...branches.map(b => db(c, 'INSERT INTO owners VALUES(?,?,?)', session.id, b, initialOwners[b]))
      ]);
      setCookie(c, 'relay', session.id, { httpOnly: true, secure: url.protocol === 'https:', sameSite: 'Lax', path: '/', maxAge: day / 1000 });
    }
    if (c.req.method !== 'GET') {
      const used = await db(c, 'UPDATE sessions SET mutations=mutations+1 WHERE id=? AND mutations<120', session.id).run();
      if (!changes(used)) fail(429, 'Límite de acciones de esta sesión alcanzado.');
    }
    c.set('session', session);
    await next();
  });
  async function snapshot(c, branch, tips) {
    const key = [catalogVersion, repo, branch, tips.main, tips[branch]].join(':');
    return await cached(c, key) ?? store(c, key, await source.comparison(branch, tips,c.env.GITHUB_READ_TOKEN), 7*day);
  }
  const tipsKey = catalogVersion+':tips';
  const backupKey = catalogVersion+':last-complete';
  async function fresh(c) {
    let tips;
    try { tips = await source.refs(c.env.GITHUB_READ_TOKEN); }
    catch { fail(503, 'GitHub no pudo verificar las ramas. Intenta de nuevo.'); }
    return store(c,tipsKey,{tips,checkedAt:Date.now()},180000);
  }
  async function overview(c) {
    const backup = await cached(c,backupKey) ?? seed;
    const backoff = await cached(c,'github:backoff');
    const tips = await cached(c,tipsKey);
    if (!backoff || (tips && tips.checkedAt > backoff.failedAt)) {
      try {
        const current = tips ?? await fresh(c);
        if (backup?.checkedAt === current.checkedAt && JSON.stringify(backup.tips) === JSON.stringify(current.tips)) return {...backup,fallback:false};
        const snapshots = await Promise.all(branches.map(b=>snapshot(c,b,current.tips)));
        const view = {...current,snapshots};
        await db(c,'INSERT INTO cache VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data WHERE json_extract(cache.data,\'$.checkedAt\')<=?',
          backupKey,JSON.stringify(view),Number.MAX_SAFE_INTEGER,current.checkedAt).run();
        return {...view,fallback:false};
      } catch {
        await store(c,'github:backoff',{failedAt:Date.now()},30000);
      }
    }
    if (backup) return {...backup,fallback:true};
    fail(503,'GitHub no está disponible y todavía no hay una copia completa verificada.');
  }
  app.get('/api/demo', async c => {
    const { id, actor } = c.get('session');
    const {tips,snapshots,checkedAt,fallback} = await overview(c);
    const { results: owners } = await db(c, 'SELECT branch,owner FROM owners WHERE session=?', id).all();
    const { results } = await db(c, 'SELECT * FROM handoffs WHERE session=? ORDER BY created DESC', id).all();
    const anchors = new Map();
    const handoffs = await Promise.all(results.map(async ({ session, payload, ...row }) => {
      const report = readablePayload(payload);
      const evidence = await Promise.all(report.evidence.map(async e=>{
        if (!anchors.has(e.path)) anchors.set(e.path,digest(e.path));
        return {...e,url:e.url.split('#')[0]+'#diff-'+await anchors.get(e.path)};
      }));
      return {...row,...report,evidence,stale:row.base !== tips.main || row.head !== tips[row.branch]};
    }));
    return c.json({ repo, actor, people, checkedAt,fallback, branches: snapshots.map(s => ({ ...s, owner: owners.find(o => o.branch === s.branch).owner })),
      collisions: collisions(snapshots), handoffs });
  });
  app.get('/api/demo/commits/:sha', async c => {
    const ref = c.req.param('sha');
    if (!/^[0-9a-f]{40}$/.test(ref)) fail(400, 'SHA inválido.');
    const { snapshots } = await overview(c);
    const owner = snapshots.find(s => s.commits.some(x => x.url.endsWith('/commit/' + ref)));
    if (!owner) fail(404, 'El commit no pertenece a las ramas comparadas de la demo.');
    const key = catalogVersion + ':commit:' + ref;
    let detail = await cached(c, key) ?? recorded[ref];
    if (!detail) {
      try { detail = await source.commit(ref, c.env.GITHUB_READ_TOKEN); }
      catch { fail(503, 'GitHub no pudo entregar el commit. Intenta de nuevo.'); }
      await store(c, key, detail, 30 * day);
    }
    return c.json({ ...detail, branch: owner.branch });
  });
  app.post('/api/profile', async c => {
    const { actor } = await body(c, z.strictObject({ actor: z.enum(people) }));
    await db(c, 'UPDATE sessions SET actor=? WHERE id=?', actor, c.get('session').id).run();
    return c.json({ actor });
  });
  app.post('/api/handoffs', async c => {
    const { id, actor } = c.get('session');
    const { branch, recipient, note, previous } = await body(c, z.strictObject({
      branch: z.enum(branches), recipient: z.enum(people), note: z.string().trim().max(500).default(''), previous: z.uuid().optional()
    }));
    const owner = await db(c, 'SELECT owner FROM owners WHERE session=? AND branch=?', id, branch).first();
    if (actor !== owner.owner || recipient === actor) fail(403, 'El responsable debe elegir otro destinatario.');
    const prior = await db(c, 'SELECT id,state,base,head FROM handoffs WHERE session=? AND branch=? ORDER BY created DESC LIMIT 1', id, branch).first();
    const {tips} = await fresh(c), data = await snapshot(c, branch, tips);
    if (!data.active || !data.evidence.length) fail(422, 'Sin cambios con evidencia disponible.');
    if (prior?.state === 'PENDING' && prior.head === data.head && prior.base === data.base) fail(409, 'Ya existe un relevo pendiente.');
    const revising = prior && ['PENDING', 'CORRECTION_REQUESTED'].includes(prior.state);
    if ((revising ? prior.id : undefined) !== previous) fail(409, 'Abre la última revisión de la rama.');
    const key = await handoffKey(data);
    let result = await cached(c, key);
    if (!result) {
      const saved = verified.find(r => r.model === model && r.promptVersion === promptVersion &&
        r.snapshot.repository === repo && r.snapshot.branch === branch && r.snapshot.head === data.head &&
        r.snapshot.base === data.base && JSON.stringify(r.snapshot.evidence) === JSON.stringify(data.evidence));
      if (saved && await handoffKey(saved.snapshot) === key) {
        const { snapshot, ...generated } = saved;
        result = generated;
      }
    }
    let fromCache = !!result;
    if (!result) {
      const lease = await acquire(c,key,120000);
      if (!lease) fail(409,'Ya se está generando este relevo. Intenta de nuevo en unos segundos.');
      try {
        result = await cached(c,key);
        fromCache = !!result;
        if (!result) {
          result = await generateHandoff(data, async (name, input) => {
            await charge(c,'ai:client:'+c.get('client'),6);
            await charge(c,'ai:'+id,6);
            await charge(c,'ai:global',18);
            try {
              if (c.env.AI) return (await withTimeout(()=>c.env.AI.run(name,input))).response;
              if (c.env.LOCAL_DEV === '1') return await cloudflareRunner(c.env.CLOUDFLARE_ACCOUNT_ID,c.env.CLOUDFLARE_API_TOKEN)(name,input);
              fail(503,'Binding AI indisponible.');
            } catch (err) {
              if (err instanceof HTTPException) throw err;
              fail(503,'Workers AI no está disponible o agotó su cuota.');
            }
          });
          await store(c,key,result,7*day);
        }
      } finally { await db(c,'DELETE FROM leases WHERE key=? AND token=?',key,lease).run(); }
    }
    validateHandoff(result.handoff, data.evidence);
    const created = new Date().toISOString(), nextId = crypto.randomUUID();
    const insert = db(c, `INSERT INTO handoffs(id,session,branch,sender,recipient,base,head,note,previous,payload,created)
      SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM owners JOIN sessions ON sessions.id=owners.session
      WHERE session=? AND branch=? AND owner=? AND actor=owner)
      AND COALESCE((SELECT id FROM handoffs WHERE session=? AND branch=? ORDER BY created DESC LIMIT 1),'')=?`,
      nextId,id,branch,actor,recipient,data.base,data.head,note,previous ?? null,JSON.stringify({ ...result, fromCache, evidence: data.evidence,
        coverage:{omitted:data.omitted,omittedPaths:data.omittedPaths??[],shortened:data.shortened,githubFileLimit:data.githubFileLimit,commitsPartial:data.commitsPartial} }),created,
      id,branch,actor,id,branch,prior?.id ?? '');
    const actions = [];
    if (prior?.state === 'PENDING') actions.push(db(c, "UPDATE handoffs SET state='SUPERSEDED',resolved=? WHERE session=? AND id=? AND state='PENDING' AND EXISTS (SELECT 1 FROM sessions WHERE id=? AND actor=?)",created,id,prior.id,id,actor));
    actions.push(insert);
    let rows;
    try { rows = await c.env.DB.batch(actions); } catch (err) {
      if (/unique/i.test(err.message)) fail(409, 'Otro relevo ya está pendiente.');
      throw err;
    }
    if (!changes(rows.at(-1))) fail(409, 'La rama o el perfil cambió. Actualiza la vista.');
    return c.json({ id: nextId }, 201);
  });
  app.post('/api/handoffs/:id/:action', async c => {
    const { id, actor } = c.get('session');
    const item = await db(c, 'SELECT * FROM handoffs WHERE session=? AND id=?', id, c.req.param('id')).first();
    if (!item) fail(404, 'Relevo desconocido.');
    if (item.recipient !== actor) fail(403, 'Cambia al perfil del destinatario.');
    if (item.state !== 'PENDING') fail(409, 'El relevo ya se resolvió.');
    const action = c.req.param('action');
    let reason = '';
    if (action === 'accept') {
      await body(c, z.strictObject({}));
      if (readablePayload(item.payload).invalid) fail(422,'El relevo ya no supera la validación. Solicita una corrección.');
      const {tips} = await fresh(c);
      if (tips.main !== item.base || tips[item.branch] !== item.head) {
        fail(409, 'El snapshot está obsoleto. Regenera el relevo.');
      }
    } else if (action === 'correction') {
      ({ reason } = await body(c, z.strictObject({ reason: z.string().trim().min(1).max(500) })));
    } else fail(404, 'Acción desconocida.');
    const updated = await db(c, `UPDATE handoffs SET state=?,reason=?,resolved=? WHERE id=? AND session=? AND state='PENDING'
      AND recipient=(SELECT actor FROM sessions WHERE id=?) AND sender=(SELECT owner FROM owners WHERE session=? AND branch=?)`,
      action === 'accept' ? 'ACCEPTED' : 'CORRECTION_REQUESTED', reason, new Date().toISOString(), item.id,id,id,id,item.branch).run();
    if (!changes(updated)) fail(409, 'El estado cambió. Actualiza la vista.');
    return c.json({ id: item.id });
  });
  return app;
}
export default createApp(undefined, [batchResult, retryResult, guideResult], initialView, recordedCommits.commits);

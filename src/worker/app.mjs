import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { repo, initialOwners, refs, comparison, collisions } from './demo.mjs';
import { cloudflareRunner, generateHandoff, model, promptVersion, validateHandoff } from './handoff.mjs';
import batchResult from '../../docs/evidencias/demo-batch.json' with { type: 'json' };
import retryResult from '../../docs/evidencias/demo-retry.json' with { type: 'json' };

const branches = Object.keys(initialOwners);
const people = Object.values(initialOwners);
const day = 86400000;
const fail = (status, message) => { throw new HTTPException(status, { message }); };
const changes = result => result.meta.changes;
async function body(c, schema) {
  const result = schema.safeParse(await c.req.json().catch(() => null));
  if (!result.success) fail(400, 'Revisa los datos del formulario.');
  return result.data;
}
function db(c, sql, ...args) {
  return c.env.DB.prepare(sql).bind(...args);
}
async function cached(c, key) {
  const row = await db(c, 'SELECT data FROM cache WHERE key=? AND expires>?', key, Date.now()).first();
  return row ? JSON.parse(row.data) : null;
}
async function store(c, key, value, ttl) {
  await db(c, 'INSERT OR REPLACE INTO cache VALUES(?,?,?)', key, JSON.stringify(value), Date.now() + ttl).run();
  return value;
}
async function charge(c, key, limit) {
  const now = Date.now(), window = Math.floor(now / day);
  const used = await db(c, 'INSERT INTO usage VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<?',
    key + ':' + window, (window + 1) * day, limit).run();
  if (!changes(used)) fail(429, 'Límite diario de la demo alcanzado.');
}

export function createApp(source = { refs, comparison }, verified = []) {
  const app = new Hono();
  app.onError((err, c) => {
    const expected = err instanceof HTTPException;
    return c.json({ error: expected ? err.message : 'Servicio temporalmente no disponible. Vuelve a intentar.' }, expected ? err.status : 503);
  });
  app.use('/api/*', bodyLimit({ maxSize: 4096, onError: c => c.json({ error: 'Formulario demasiado grande.' }, 413) }));
  app.use('/api/*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    const url = new URL(c.req.url);
    if (c.req.method !== 'GET' && (c.req.header('Origin') !== url.origin ||
        !c.req.header('Content-Type')?.startsWith('application/json'))) fail(403, 'Origen o formato inválido.');
    const cookie = getCookie(c, 'relay');
    let session = cookie && await db(c, 'SELECT id,actor FROM sessions WHERE id=? AND expires>?', cookie, Date.now()).first();
    if (!session) {
      if (c.req.method !== 'GET' || c.req.path !== '/api/demo') fail(401, 'Abre la demo para iniciar una sesión.');
      session = { id: crypto.randomUUID(), actor: 'Ana' };
      const now = Date.now();
      await c.env.DB.batch([
        db(c, 'DELETE FROM sessions WHERE expires<?', now), db(c, 'DELETE FROM usage WHERE expires<?', now),
        db(c, 'DELETE FROM cache WHERE expires<?', now),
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
    const key = ['diff', repo, branch, tips.main, tips[branch]].join(':');
    return await cached(c, key) ?? store(c, key, await source.comparison(branch, tips), day);
  }
  const fresh = () => source.refs().catch(err => {
    // This source only fetches the fixed public GitHub repository without credentials.
    console.warn('GitHub refs:', err.message);
    fail(503, 'GitHub no pudo verificar las ramas. Intenta de nuevo.');
  });
  app.get('/api/demo', async c => {
    const { id, actor } = c.get('session');
    const tips = await cached(c, 'tips') ?? await store(c, 'tips', await fresh(), 30000);
    const snapshots = await Promise.all(branches.map(b => snapshot(c, b, tips)));
    const { results: owners } = await db(c, 'SELECT branch,owner FROM owners WHERE session=?', id).all();
    const { results } = await db(c, 'SELECT * FROM handoffs WHERE session=? ORDER BY created DESC', id).all();
    const handoffs = results.map(({ session, payload, ...row }) => ({
      ...row, ...JSON.parse(payload), stale: row.base !== tips.main || row.head !== tips[row.branch]
    }));
    return c.json({ repo, actor, people, branches: snapshots.map(s => ({ ...s, owner: owners.find(o => o.branch === s.branch).owner })),
      collisions: collisions(snapshots), handoffs });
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
    const tips = await fresh(), data = await snapshot(c, branch, tips);
    if (!data.active || !data.evidence.length) fail(422, 'Sin cambios con evidencia disponible.');
    if (prior?.state === 'PENDING' && prior.head === data.head && prior.base === data.base) fail(409, 'Ya existe un relevo pendiente.');
    const revising = prior && ['PENDING', 'CORRECTION_REQUESTED'].includes(prior.state);
    if ((revising ? prior.id : undefined) !== previous) fail(409, 'Abre la última revisión de la rama.');
    const key = [repo, branch, data.base, data.head, model, promptVersion].join(':');
    let result = await cached(c, key);
    if (!result) {
      const saved = verified.find(r => r.model === model && r.promptVersion === promptVersion &&
        r.snapshot.repository === repo && r.snapshot.branch === branch && r.snapshot.head === data.head &&
        r.snapshot.base === data.base && JSON.stringify(r.snapshot.evidence) === JSON.stringify(data.evidence));
      if (saved) {
        const { snapshot, ...generated } = saved;
        result = generated;
      }
    }
    const fromCache = !!result;
    if (!result) {
      result = await generateHandoff(data, async (name, input) => {
        await charge(c, 'ai:' + id, 6);
        await charge(c, 'ai:global', 18);
        try {
          if (c.env.AI) return (await c.env.AI.run(name, input)).response;
          if (c.env.LOCAL_DEV === '1') return await cloudflareRunner(c.env.CLOUDFLARE_ACCOUNT_ID, c.env.CLOUDFLARE_API_TOKEN)(name, input);
          fail(503, 'Binding AI indisponible.');
        }
        catch { fail(503, 'Workers AI no está disponible o agotó su cuota.'); }
      });
      await store(c, key, result, 7 * day);
    }
    validateHandoff(result.handoff, data.evidence);
    const created = new Date().toISOString(), nextId = crypto.randomUUID();
    const insert = db(c, `INSERT INTO handoffs(id,session,branch,sender,recipient,base,head,note,previous,payload,created)
      SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM owners JOIN sessions ON sessions.id=owners.session
      WHERE session=? AND branch=? AND owner=? AND actor=owner)
      AND COALESCE((SELECT id FROM handoffs WHERE session=? AND branch=? ORDER BY created DESC LIMIT 1),'')=?`,
      nextId,id,branch,actor,recipient,data.base,data.head,note,previous ?? null,JSON.stringify({ ...result, fromCache, evidence: data.evidence }),created,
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
      const tips = await fresh();
      if (tips.main !== item.base || tips[item.branch] !== item.head) {
        await store(c, 'tips', tips, 30000);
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
export default createApp(undefined, [batchResult, retryResult]);

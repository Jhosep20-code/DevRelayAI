import { HTTPException } from 'hono/http-exception';
import { model, promptVersion } from './handoff.mjs';

export const day = 86400000;
export const catalogVersion = 'catalog-4';
const policyVersion = 'validation-5';
export const fail = (status, message) => { throw new HTTPException(status, { message }); };
export function db(c, sql, ...args) {
  return c.env.DB.prepare(sql).bind(...args);
}
export async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('');
}
export async function handoffKey(data, name = model, version = promptVersion) {
  const {repository,branch,base,head,evidence,omitted,shortened,githubFileLimit,commitsPartial} = data;
  return 'ai:' + await digest(JSON.stringify([catalogVersion,policyVersion,name,version,repository,
    branch,base,head,evidence,omitted,data.omittedPaths??[],shortened,githubFileLimit,commitsPartial]));
}
export async function cached(c, key) {
  const row = await db(c, 'SELECT data FROM cache WHERE key=? AND expires>?', key, Date.now()).first();
  return row ? JSON.parse(row.data) : null;
}
export async function store(c, key, value, ttl) {
  await db(c, 'INSERT OR REPLACE INTO cache VALUES(?,?,?)', key, JSON.stringify(value), Date.now()+ttl).run();
  return value;
}
export async function charge(c, key, limit, period = day) {
  const window = Math.floor(Date.now()/period);
  const used = await db(c, 'INSERT INTO usage VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<?',
    key+':'+window,(window+1)*period,limit).run();
  if (!used.meta.changes) fail(429, 'Límite de solicitudes de la demo alcanzado. Intenta más tarde.');
}
export async function acquire(c, key, ttl) {
  const now = Date.now(), token = crypto.randomUUID();
  const res = await db(c, 'INSERT INTO leases VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET token=excluded.token,expires=excluded.expires WHERE leases.expires<=?',
    key,token,now+ttl,now).run();
  return res.meta.changes ? token : null;
}
export async function cleanup(c) {
  if (!await acquire(c,'cleanup',3600000)) return;
  const now = Date.now();
  await c.env.DB.batch(['sessions','cache','usage','leases'].map(table=>db(c,'DELETE FROM '+table+' WHERE expires<=?',now)));
}
export async function withTimeout(run, ms = 45000) {
  let timer;
  try {
    return await Promise.race([run(), new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new HTTPException(504,{message:'Workers AI superó el tiempo de espera.'})),ms);
    })]);
  } finally { clearTimeout(timer); }
}

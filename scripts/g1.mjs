import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { snapshot } from '../src/worker/github.mjs';
import { cloudflareRunner, generateHandoff, model, promptVersion, validateHandoff } from '../src/worker/handoff.mjs';

export function cacheKey({ fetchedAt, quotaRemaining, ...context }, modelName, version) {
  return createHash('sha256').update(JSON.stringify([modelName, version, context])).digest('hex');
}

async function run() {
  const mode = process.argv[2];
  if (!['github', 'handoff'].includes(mode)) throw Error('Usa github o handoff');
  const data = await snapshot();
  await mkdir('docs/evidencias', { recursive: true });
  if (mode === 'github') {
    await save('docs/evidencias/github.json', data);
    console.log(data.repository, data.head, data.evidence.length, 'fragmentos', 'cuota', data.quotaRemaining);
    return;
  }
  const key = cacheKey(data, model, promptVersion);
  const path = 'docs/evidencias/handoff-' + key + '.json';
  try {
    const saved = JSON.parse(await readFile(path, 'utf8'));
    if (cacheKey(saved.snapshot, saved.model, saved.promptVersion) !== key) throw Error('Snapshot distinto');
    validateHandoff(saved.handoff, data.evidence);
    console.log('Caché', saved.generatedAt, path);
    return;
  } catch (err) {
    if (err.code !== 'ENOENT') throw Error('Caché ilegible o inválida');
  }
  const runner = cloudflareRunner(process.env.CLOUDFLARE_ACCOUNT_ID, process.env.CLOUDFLARE_API_TOKEN);
  if (!process.argv.includes('--workers-free')) throw Error('Confirma el plan gratuito con --workers-free');
  const result = await generateHandoff(data, runner);
  await save(path, { ...result, snapshot: data });
  console.log('Generado en vivo', result.generatedAt, result.latencyMs + ' ms', path);
}
async function save(path, data) {
  const temp = path + '.' + randomUUID() + '.tmp';
  await writeFile(temp, JSON.stringify(data, null, 2) + '\n');
  await rename(temp, path);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(error => { console.error(error.message); process.exitCode = 1; });
}

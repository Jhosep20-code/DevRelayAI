import { mkdir, writeFile } from 'node:fs/promises';
import { comparison, refs } from '../src/worker/demo.mjs';
import { cloudflareRunner, generateHandoff } from '../src/worker/handoff.mjs';

const tips = await refs();
await mkdir('docs/evidencias', { recursive: true });
const selected = process.argv.slice(2);
for (const branch of selected.length ? selected : ['batch', 'retry']) {
  const snapshot = await comparison(branch, tips);
  const result = await generateHandoff(snapshot, cloudflareRunner(process.env.CLOUDFLARE_ACCOUNT_ID, process.env.CLOUDFLARE_API_TOKEN));
  await writeFile('docs/evidencias/demo-' + branch + '.json', JSON.stringify({ snapshot, ...result }, null, 2) + '\n');
  console.log(branch, snapshot.head, result.attempts, result.latencyMs);
}

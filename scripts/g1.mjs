import { mkdir, writeFile } from 'node:fs/promises';
import { snapshot } from '../src/worker/github.mjs';

async function run() {
  if (process.argv[2] !== 'github') throw Error('Usa el modo github');
  const data = await snapshot();
  await mkdir('docs/evidencias', { recursive: true });
  await writeFile('docs/evidencias/github.json', JSON.stringify(data, null, 2) + '\n');
  console.log(data.repository, data.head, data.evidence.length, 'fragmentos', 'cuota', data.quotaRemaining);
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });

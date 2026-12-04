import { catalog, commitView, redact } from './github.mjs';

export const repo = 'Jhosep20-code/devrelay-demo';
export const initialOwners = { batch: 'Ana', retry: 'Luis', guide: 'Eva' };
const root = 'https://github.com/' + repo;
const sha = /^[a-f0-9]{40}$/;
async function read(path, immutable, token) {
  const res = await fetch('https://api.github.com/repos/' + repo + path, {
    headers: { 'User-Agent': 'DevRelay-AI', Accept: 'application/vnd.github+json',
      ...(token ? {Authorization:'Bearer '+token} : {}) },
    redirect: 'manual', signal: AbortSignal.timeout(12000),
    cf: { cacheTtl: immutable ? 3600 : 0 }
  });
  if (!res.ok) throw Error('GitHub HTTP ' + res.status);
  return res.json();
}
export async function refs(token) {
  const list = await read('/branches?per_page=100',false,token);
  const result = Object.fromEntries(list.map(b => [b.name, b.commit.sha]));
  if (!['main', ...Object.keys(initialOwners)].every(b => sha.test(result[b]))) throw Error('Ramas demo incompletas');
  return result;
}
export async function comparison(branch, tips, token) {
  if (!Object.hasOwn(initialOwners, branch)) throw Error('Rama inválida');
  const base = tips.main, head = tips[branch];
  if (![base, head].every(s => sha.test(s))) throw Error('SHA inválido');
  const diff = await read('/compare/' + base + '...' + head + '?per_page=12', true,token);
  const mergeBase = diff.merge_base_commit.sha;
  const url = root + '/compare/' + mergeBase + '...' + head;
  return { repository: repo, branch, base, head, mergeBase, url, active: diff.ahead_by > 0,
    paths: [...new Set(diff.files.flatMap(f => [f.filename, f.previous_filename].filter(Boolean)))],
    commits: diff.commits.filter(c => sha.test(c.sha)).map(c => ({
      title: redact(c.commit.message.split('\n')[0]).slice(0, 140), url: root + '/commit/' + c.sha
    })), commitsPartial: diff.total_commits > diff.commits.length,
    ...catalog(diff.files, mergeBase, head, repo) };
}
export async function commit(ref, token) {
  if (!sha.test(ref)) throw Error('SHA inválido');
  return commitView(await read('/commits/' + ref, true, token), repo);
}
export function collisions(branches) {
  const hits = [];
  const active = branches.filter(b => b.active);
  for (const [i, first] of active.entries()) {
    for (const other of active.slice(i + 1)) {
      for (const path of first.paths.filter(p => other.paths.includes(p))) {
        hits.push({ path, branches: [first.branch, other.branch], urls: [first.url, other.url] });
      }
    }
  }
  return hits;
}

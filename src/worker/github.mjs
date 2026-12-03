// Fixed server-side source for the G1 integration probe.
export const repository = 'octocat/Hello-World';
const api = 'https://api.github.com/repos/' + repository;
const web = 'https://github.com/' + repository;
const sha = /^[0-9a-f]{40}$/;
const excluded = /(^|\/)(?:\.env[^/]*|\.dev\.vars[^/]*|\.git|\.npmrc|\.netrc|\.ssh|secrets?|credentials?|dist|build|coverage|vendor|node_modules|generated|__generated__)(?:\.|\/|$)|(?:\.lock|lock\.json|lock\.yaml|\.min\.\w+|\.map|\.pem|\.key|\.p12|\.generated\.\w+)$/i;
const textFile = /(?:^|\/)README$|\.(?:md|txt|js|mjs|ts|tsx|jsx|css|html|py|go|rs|java|json|ya?ml)$/i;

export function redact(text) {
  return text.replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/gi, '[redactado]')
    .replace(/(?:gh[pousr]_|github_pat_|sk-|AKIA|AIza)[\w-]{10,}/g, '[redactado]')
    .replace(/\bBearer\s+[\w.+/=-]+/gi, 'Bearer [redactado]')
    .replace(/((?:token|password|passwd|secret|api[_-]?key)["']?\s*[:=]\s*)[^\r\n]+/gi, '$1[redactado]');
}

export function catalog(files, base, head, repo = repository) {
  if (![base, head].every(value => sha.test(value))) throw Error('SHA inválido');
  const evidence = [];
  let shortened = 0;
  for (const file of files) {
    if (evidence.length >= 6 || !textFile.test(file.filename) || excluded.test(file.filename)
        || excluded.test(file.previous_filename ?? '') || !file.patch) continue;
    const patch = redact(file.patch);
    if (patch.length > 1000) shortened++;
    evidence.push({
      id: 'E' + String(evidence.length + 1).padStart(3, '0'),
      path: file.filename, status: file.status, excerpt: patch.slice(0, 1000),
      url: 'https://github.com/' + repo + '/compare/' + base + '...' + head
    });
  }
  return { evidence, omitted: files.length - evidence.length, shortened, githubFileLimit: files.length >= 300 };
}

export async function snapshot(request = fetch) {
  const quota = [];
  async function get(path) {
    const res = await request(api + path, {
      headers: { 'User-Agent': 'DevRelay-G1', Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(20000), redirect: 'error'
    });
    if (!res.ok) throw Error('GitHub HTTP ' + res.status + ', cuota restante ' + res.headers.get('x-ratelimit-remaining'));
    quota.push(res.headers.get('x-ratelimit-remaining'));
    return res.json();
  }
  const refs = await Promise.all(['master', 'octocat-patch-1'].map(branch => get('/branches/' + branch)));
  const [base, head] = refs.map(ref => ref.commit.sha);
  if (![base, head].every(value => sha.test(value))) throw Error('Referencia Git inválida');
  const diff = await get('/compare/' + base + '...' + head + '?per_page=1');
  const mergeBase = diff.merge_base_commit.sha;
  return { repository, branch: 'octocat-patch-1', base, head, mergeBase,
    fetchedAt: new Date().toISOString(), quotaRemaining: quota.at(-1),
    ...catalog(diff.files, mergeBase, head) };
}

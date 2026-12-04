const sha = /^[0-9a-f]{40}$/;
const excluded = /(^|\/)(?:\.env[^/]*|\.dev\.vars[^/]*|\.git|\.npmrc|\.netrc|\.ssh|secrets?|credentials?|dist|build|coverage|vendor|node_modules|generated|__generated__)(?:\.|\/|$)|(?:\.lock|lock\.json|lock\.yaml|\.min\.\w+|\.map|\.pem|\.key|\.p12|\.generated\.\w+)$/i;
const textFile = /(?:^|\/)README$|\.(?:md|txt|js|mjs|ts|tsx|jsx|css|html|py|go|rs|java|json|ya?ml)$/i;

export function redact(text) {
  return text.replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/gi, '[redactado]')
    .replace(/(?:gh[pousr]_|github_pat_|sk-|AKIA|AIza)[\w-]{10,}/g, '[redactado]')
    .replace(/\b([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+(?::[^\s/@]*)?@/gi, '$1[redactado]@')
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+|\bxox[baprs]-[\w-]+/g, '[redactado]')
    .replace(/\bBearer\s+[\w.+/=-]+/gi, 'Bearer [redactado]')
    .replace(/((?:token|password|passwd|secret|api[_-]?key)["']?\s*[:=]\s*)[^\r\n]+/gi, '$1[redactado]');
}

export function catalog(files, base, head, repo) {
  if (![base, head].every(value => sha.test(value))) throw Error('SHA inválido');
  const evidence = [];
  let shortened = 0;
  const omittedPaths = [];
  const ranked = files.length>6 ? [...files].sort((a,b)=>Number(/\.(md|txt)$/i.test(a.filename))-Number(/\.(md|txt)$/i.test(b.filename))) : files;
  for (const file of ranked) {
    if (evidence.length >= 6 || !textFile.test(file.filename) || excluded.test(file.filename)
        || excluded.test(file.previous_filename ?? '') || !file.patch) {
      omittedPaths.push(redact(file.filename));
      continue;
    }
    const patch = redact(file.patch);
    if (patch.length > 1000) shortened++;
    evidence.push({
      id: 'E' + String(evidence.length + 1).padStart(3, '0'),
      path: file.filename, status: file.status, excerpt: patch.slice(0, 1000),
      url: 'https://github.com/' + repo + '/compare/' + base + '...' + head
    });
  }
  return { evidence, omittedPaths, omitted: omittedPaths.length, shortened, githubFileLimit: files.length >= 300 };
}

// Vista de un commit para consultarlo dentro de la aplicación. Aplica los mismos filtros y redacción que el catálogo.
export function commitView(raw, repo) {
  if (!sha.test(raw?.sha ?? '')) throw Error('SHA inválido');
  const message = redact(raw.commit?.message ?? '').slice(0, 2000);
  const files = (raw.files ?? []).slice(0, 30).map(file => {
    const base = { path: redact(file.filename), status: file.status, additions: file.additions ?? 0, deletions: file.deletions ?? 0 };
    if (excluded.test(file.filename) || excluded.test(file.previous_filename ?? '')) return { ...base, hidden: 'Excluido por la política de seguridad' };
    if (!textFile.test(file.filename) || !file.patch) return { ...base, hidden: 'Sin diff textual disponible' };
    const patch = redact(file.patch);
    return { ...base, patch: patch.slice(0, 6000), truncated: patch.length > 6000 };
  });
  return { sha: raw.sha, title: message.split('\n')[0].slice(0, 140), message,
    author: redact(raw.commit?.author?.name ?? 'Desconocido').slice(0, 60), date: raw.commit?.author?.date ?? null,
    parents: (raw.parents ?? []).map(p => p.sha).filter(s => sha.test(s)),
    stats: { additions: raw.stats?.additions ?? 0, deletions: raw.stats?.deletions ?? 0 },
    files, filesPartial: (raw.files ?? []).length > 30, url: 'https://github.com/' + repo + '/commit/' + raw.sha };
}

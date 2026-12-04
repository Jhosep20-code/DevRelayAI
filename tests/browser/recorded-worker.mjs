// Local browser fixture. The Worker, routes, D1 and validation are the production implementations.
import { createApp } from '../../src/worker/app.mjs';
import view from '../../docs/evidencias/github-demo.json' with { type: 'json' };
import batch from '../../docs/evidencias/demo-batch.json' with { type: 'json' };
import retry from '../../docs/evidencias/demo-retry.json' with { type: 'json' };
import guide from '../../docs/evidencias/demo-guide.json' with { type: 'json' };
import commits from '../../docs/evidencias/github-commits.json' with { type: 'json' };

const app = createApp({
  refs: async () => view.tips,
  comparison: async branch => view.snapshots.find(s => s.branch === branch),
  commit: async () => { throw Error('offline'); }
}, [batch, retry, guide], view, commits.commits);
export default {
  fetch(request, env, ctx) {
    return app.fetch(request, {DB:env.DB}, ctx);
  }
};

import {ensureTable,sync} from './archiv.mjs';
import {page} from './prehled.mjs';
import {isOwner} from './google.mjs';

const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
};
const plain = (message,status) => new Response(message,{status,headers});

export default {
  async fetch(request, env) {
    if (!await isOwner(request, env)) {
      return plain('Táto stránka vyžaduje prihlásenie vlastníka.',403);
    }
    const url = new URL(request.url);
    if (url.pathname !== '/') return plain('Stránka sa nenašla.',404);
    if (request.method !== 'GET' && request.method !== 'HEAD') return plain('Nepodporovaná metóda.',405);
    try {
      await ensureTable(env.ARCHIV);
      const latest = await env.ARCHIV.prepare('SELECT MAX(fetched_at) AS stamp FROM daily').first();
      if (!latest?.stamp || Date.now() - Date.parse(latest.stamp) >= 4 * 3600000) {
        // Keep existing graphs available if the upstream service is temporarily unavailable.
        try { await sync(env); } catch (error) { if (!latest?.stamp) throw error; }
      }
      const {results} = await env.ARCHIV.prepare('SELECT day, visits, views, fetched_at FROM daily ORDER BY day').all();
      return new Response(request.method === 'HEAD' ? null : page(results,url.searchParams),{headers:{
        ...headers,'Content-Type':'text/html; charset=utf-8'
      }});
    } catch {
      return plain('Archív návštevnosti je momentálne nedostupný.',503);
    }
  },
  async scheduled(_event,env) { await sync(env); }
};

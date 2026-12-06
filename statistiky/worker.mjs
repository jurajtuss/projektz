import {ensureTable,sync} from './archiv.mjs';
import {page} from './prehled.mjs';

const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
};
const plain = (message,status) => new Response(message,{status,headers});

export default {
  async fetch(request, env, ctx) {
    const identity = await ctx.access?.getIdentity().catch(()=>null);
    if (!env.OWNER_EMAIL || !identity?.email || identity.email.toLowerCase() !== env.OWNER_EMAIL.toLowerCase()) {
      return plain('Táto stránka vyžaduje prihlásenie vlastníka.',403);
    }
    const url = new URL(request.url);
    if (url.pathname !== '/') return plain('Stránka sa nenašla.',404);
    if (request.method !== 'GET' && request.method !== 'HEAD') return plain('Nepodporovaná metóda.',405);
    try {
      await ensureTable(env.ARCHIV);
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

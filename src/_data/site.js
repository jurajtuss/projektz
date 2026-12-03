const production = process.env.SITE_ENV === "production";
const analytics = production ? process.env.CF_ANALYTICS_PRODUCTION : process.env.CF_ANALYTICS_PREVIEW;
if (analytics && !/^[a-f0-9]{32}$/i.test(analytics)) throw Error("Neplatný verejný identifikátor Cloudflare Web Analytics.");
if (production && !analytics) throw Error("Ostré vydanie vyžaduje CF_ANALYTICS_PRODUCTION.");
if (production && /^([a-f0-9])\1{31}$/i.test(analytics)) {
  throw Error("Ostré vydanie vyžaduje skutočný token z meracieho skriptu pre www.projektz.sk.");
}
if (analytics && process.env.CF_ANALYTICS_PREVIEW === process.env.CF_ANALYTICS_PRODUCTION) {
  throw Error("Skúšobné a ostré vydanie vyžadujú dve samostatné merania.");
}
export default { production, analytics, game: "https://jurajtuss.github.io/mestecko-vedomosti/hra/index.html" };

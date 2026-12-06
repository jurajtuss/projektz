const GOOGLE_KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
let cachedKeys, validUntil = 0;
const decode = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const unpack = value => JSON.parse(new TextDecoder().decode(decode(value)));

export async function isOwner(request, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.OWNER_EMAIL) return false;
  const authorization = request.headers.get('Authorization') || '';
  if (authorization.length > 8192) return false;
  const parts = /^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(authorization);
  if (!parts) return false;
  try {
    const [, header, payload, signature] = parts;
    const {alg, kid} = unpack(header);
    const claims = unpack(payload);
    const now = Math.floor(Date.now() / 1000);
    if (alg !== 'RS256' || typeof kid !== 'string' ||
        !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) ||
        claims.aud !== env.GOOGLE_CLIENT_ID || claims.email_verified !== true ||
        claims.email?.toLowerCase() !== env.OWNER_EMAIL.toLowerCase() ||
        !Number.isFinite(claims.exp) || claims.exp <= now ||
        !Number.isFinite(claims.iat) || claims.iat > now + 60 || !claims.sub) return false;
    if (!cachedKeys || validUntil <= now) {
      const result = await fetch(GOOGLE_KEYS);
      if (!result.ok) return false;
      const {keys} = await result.json();
      if (!Array.isArray(keys)) return false;
      const seconds = Number(result.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] || 300);
      cachedKeys = keys;
      validUntil = now + Math.min(seconds, 3600);
    }
    const jwk = cachedKeys.find(k => k.kid === kid && k.kty === 'RSA' && k.alg === 'RS256');
    if (!jwk) return false;
    const algorithm = {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'};
    const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
    return crypto.subtle.verify(algorithm, key, decode(signature), new TextEncoder().encode(header + '.' + payload));
  } catch { return false; }
}

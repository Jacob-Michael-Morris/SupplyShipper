/** A minimal, purpose-limited demo login. Only a hash comparison and signed bearer tokens.
 * Tokens live in sessionStorage, never in a URL or the PostgreSQL database.
 */
import { createHash, createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const digest = (value) => createHash('sha256').update(String(value)).digest();
const TOKEN_HOURS = 8;

export function passwordMatches(input, expected) {
  if (typeof input !== 'string' || input.length > 512 || typeof expected !== 'string' || !expected) return false;
  return timingSafeEqual(digest(input), digest(expected));
}
export function makeToken(secret, now = Date.now()) {
  const time = Math.floor(now / 1000);
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const payload = b64({ iss: 'supplyshipper-demo', sub: 'demo-admin', aud: 'supplyshipper-api', jti: randomUUID(), iat: time, exp: time + TOKEN_HOURS * 3600 });
  const input = `${header}.${payload}`;
  const signature = createHmac('sha256', secret).update(input).digest('base64url');
  return `${input}.${signature}`;
}
export function checkToken(token, secret, now = Date.now()) {
  try {
    if (typeof token !== 'string' || token.length > 4096 || !secret) return false;
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const [h, p, s] = parts;
    const header = JSON.parse(Buffer.from(h, 'base64url').toString());
    const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
    if (header.alg !== 'HS256' || header.typ !== 'JWT' || payload.iss !== 'supplyshipper-demo' || payload.sub !== 'demo-admin' || payload.aud !== 'supplyshipper-api') return false;
    if (!Number.isInteger(payload.exp) || payload.exp <= Math.floor(now / 1000)) return false;
    const correct = createHmac('sha256', secret).update(`${h}.${p}`).digest();
    const received = Buffer.from(s, 'base64url');
    return received.length === correct.length && timingSafeEqual(received, correct);
  } catch { return false; }
}
export const TOKEN_TTL_SECONDS = TOKEN_HOURS * 3600;

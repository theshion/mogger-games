// Checks that a login really comes from Telegram:
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
import crypto from 'node:crypto';

const MAX_AGE = 48 * 3600;

export function verify(initData, token, now = Date.now() / 1000) {
  if (!token || typeof initData !== 'string' || initData.length > 8192) return null;
  const p = new URLSearchParams(initData), hash = p.get('hash') || '';
  p.delete('hash');
  const text = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  const want = crypto.createHmac('sha256', key).update(text).digest(), got = Buffer.from(hash, 'hex');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
  const at = +p.get('auth_date');
  if (!(at > now - MAX_AGE && at < now + 300)) return null;
  try {
    const user = JSON.parse(p.get('user'));
    return Number.isSafeInteger(user?.id) ? { user, start: p.get('start_param') || '' } : null;
  } catch { return null; }
}

// For tests and local tools: the same signature Telegram makes.
export function sign(fields, token) {
  const text = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  return new URLSearchParams({ ...fields, hash: crypto.createHmac('sha256', key).update(text).digest('hex') }).toString();
}

import path from 'node:path';
import { fileURLToPath } from 'node:url';
const env = process.env;
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const cfg = {
  token: env.BOT_TOKEN || '',
  url: (env.APP_URL || '').replace(/\/+$/, ''),
  port: +(env.PORT || 8080),
  host: env.HOST || '0.0.0.0',
  data: env.DATA_DIR || path.join(ROOT, 'data'),
  api: (env.BOT_API || 'https://api.telegram.org').replace(/\/+$/, ''),
  owner: +(env.OWNER_ID || 0),
  boost: (env.BOOST_IDS || '').split(/[^0-9]+/).filter(Boolean).map(Number), // accounts with a head start in No Respawn
  stars: env.STARS === 'on', // sell coins for Telegram Stars
  dev: env.DEV === '1', // guests without Telegram, for trying it on your own computer only
};
export const log = (...a) => console.log(new Date().toISOString().slice(0, 19).replace('T', ' '), ...a);

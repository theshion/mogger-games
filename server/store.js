// Coins and things to buy with them, in the bot's private chat. The app shows the same store.
import { cfg, log } from './config.js';
import * as db from './db.js';
import { ITEMS, DAILY, PACKS } from '../public/js/store.js';
import { TITLES } from './games/index.js';
import { api, esc, me, photo } from './telegram.js';

const btn = (text, data, style) => ({ text, callback_data: `s:${data}`, ...(style ? { style } : {}) });
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

const pages = {
  home(u) {
    return { text: `<b>Store</b>\nWin games, collect coins, and take something along to your next Mafia table.\n\n<blockquote>${Object.entries(ITEMS).map(([k, x]) => `<b>${x.name}</b> · ${db.bag(u)[k] ? `you have ${db.bag(u)[k]}` : `${x.price} coins`}`).join('\n')}</blockquote>\n\nYou have <b>${plural(u.coins, 'coin')}</b>`,
      keys: [...Object.entries(ITEMS).map(([k, x]) => [btn(x.name, `i:${k}`, 'primary')]), [...(db.dailyReady(u) ? [btn(`Take ${DAILY} coins today`, 'day', 'success')] : []), ...(cfg.stars ? [btn('Get coins', 'coins')] : [])], [btn('Profile', 'me')]] };
  },
  i(u, k) {
    const x = ITEMS[k], b = db.bag(u), short = x.price - u.coins;
    return { text: `<b>${x.name}</b>\n${x.about}\n\n<blockquote>Used up only when it helps you\nOne of each a game\nNot at tables with the rule No store items</blockquote>\n\nYou have <b>${b[k] || 0}</b> · Price <b>${x.price}</b> · Coins <b>${u.coins}</b>${short > 0 ? `\n<i>${plural(short, 'coin')} to go. A won Mafia game pays the most.</i>` : ''}`,
      keys: [short > 0 ? (cfg.stars ? [btn('Get coins', 'coins', 'success')] : []) : [btn(`Buy for ${x.price}`, `buy:${k}`, 'success')], b[k] ? [btn(b.off?.includes(k) ? 'Not used, turn on' : 'In use, turn off', `on:${k}`)] : [], [btn('Back', 'home')]] };
  },
  coins(u) {
    return { text: `<b>Get coins</b>\nPay with Telegram Stars. Coins are only for this game and cannot be turned back into money.\n\nYou have <b>${plural(u.coins, 'coin')}</b>`, keys: [...PACKS.map((p, i) => [btn(`${p.coins} coins for ${p.stars} Stars`, `pay:${i}`, 'primary')]), [btn('Back', 'home')]] };
  },
  me(u) {
    const l = db.level(u.xp), s = db.stats(u.uid), b = db.bag(u);
    const games = s.games.map((g) => `<b>${esc(TITLES[g.game] || 'Archived game')}</b> · ${plural(g.played, 'game')}, ${g.wins} won`);
    return { text: `<b>${esc(u.name)}</b>\nLevel ${l.n} · ${l.have} of ${l.need} XP\n\n<blockquote>${games.join('\n') || 'No games yet'}</blockquote>\n\nCoins <b>${u.coins}</b> · Best streak <b>${u.best}</b>\n${Object.entries(ITEMS).map(([k, x]) => `${x.name} <b>${b[k] || 0}</b>`).join(' · ')}`, keys: [[btn('Store', 'home', 'primary')]] };
  },
};
export async function show(chat, page, u) {
  const p = pages[page](u);
  return photo(chat, 'store', p.text, p.keys.filter((r) => r.length));
}

export const invoice = (i) => ({ title: `${PACKS[i].coins} coins`, description: 'Coins for the Mogger Games store', payload: `coins:${i}`, currency: 'XTR', provider_token: '', prices: [{ label: `${PACKS[i].coins} coins`, amount: PACKS[i].stars }] });
export const payLink = (i) => api('createInvoiceLink', invoice(i));

export async function tap(q) {
  const [, act, k] = q.data.split(':'), uid = q.from.id;
  let u = db.login(q.from), page = act, text;
  const sure = (ok) => { if (!ok) throw new Error('That is not for sale any more'); };
  try {
    if (act === 'buy') { sure(Object.hasOwn(ITEMS, k)); db.buy(uid, k, ITEMS[k].price); text = `${ITEMS[k].name} is yours`; page = 'i'; }
    else if (act === 'on') { sure(Object.hasOwn(ITEMS, k)); db.useItem(uid, k); page = 'i'; }
    else if (act === 'day') { db.daily(uid, DAILY); text = `${DAILY} coins for you. See you tomorrow`; page = 'home'; }
    else if (act === 'pay') { sure(cfg.stars && PACKS[k]); await api('sendInvoice', { chat_id: q.message.chat.id, ...invoice(+k) }); page = null; }
    else sure(Object.hasOwn(pages, act) && (act !== 'i' || Object.hasOwn(ITEMS, k)) && (act !== 'coins' || cfg.stars));
  } catch (e) { if (e.constructor !== Error || e.code) log(e.message); return api('answerCallbackQuery', { callback_query_id: q.id, text: e.code ? 'That did not work, try again' : e.message, show_alert: true }); }
  api('answerCallbackQuery', { callback_query_id: q.id, text }).catch(() => {});
  if (!page) return;
  u = db.user(uid);
  const p = pages[page](u, k);
  await api('editMessageCaption', { chat_id: q.message.chat.id, message_id: q.message.message_id, caption: p.text, parse_mode: 'HTML', reply_markup: { inline_keyboard: p.keys.filter((r) => r.length) } }).catch((e) => { if (!/not modified/.test(e.message)) throw e; });
}

// ------------------------------------------------------------ Telegram Stars
const packOf = (x) => { const i = /^coins:(\d)$/.exec(x.invoice_payload)?.[1]; return x.currency === 'XTR' && PACKS[i]?.stars === x.total_amount ? PACKS[i] : null; };
export const checkout = (q) => api('answerPreCheckoutQuery', { pre_checkout_query_id: q.id, ...(cfg.stars && packOf(q) ? { ok: true } : { ok: false, error_message: 'This offer has ended. Nothing was charged.' }) });
export async function paid(m) {
  const x = m.successful_payment, p = packOf(x);
  db.login(m.from);
  if (!db.pay({ charge: x.telegram_payment_charge_id, uid: m.from.id, coins: p?.coins || 0, stars: x.total_amount })) return; // seen before
  if (!p) log('a payment without a pack', x.invoice_payload);
  hooks.coins(m.from.id);
  await api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: `<b>${p?.coins || 0} coins are yours</b>\nThank you. Something wrong with it? Send /paysupport` });
}
export const hooks = { coins: () => {} }; // the app shows new coins right away

// Private commands around money. Returns false if it was none of them.
export async function command(name, rest, m) {
  const say = (text) => api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text }), uid = m.from.id;
  if (name === 'id') return say(`Your Telegram ID: <code>${uid}</code>`);
  if (name === 'paysupport') {
    if (!cfg.stars) return say('Nothing in this bot costs money.');
    if (!rest) return say('Write what went wrong right after the command, like\n<code>/paysupport I paid but got no coins</code>');
    const last = db.pays(uid).map((p) => `${p.stars} Stars, ${p.coins} coins${p.back ? ', refunded' : ''}\n<code>/refund ${esc(p.charge)}</code>`).join('\n');
    if (cfg.owner) await api('sendMessage', { chat_id: cfg.owner, parse_mode: 'HTML', text: `<b>Payment question</b>\n<a href="tg://user?id=${uid}">${esc(m.from.first_name || 'Player')}</a>\n<blockquote>${esc(rest.slice(0, 800))}</blockquote>\n${last || 'No payments from this person'}` });
    return say(cfg.owner ? 'The owner got your message and will look at it.' : 'Please write to the owner of this bot.');
  }
  if (name === 'refund' && cfg.owner === uid) {
    const p = db.payOf(rest);
    if (!p) return say('No payment with that number');
    if (p.back) return say('That one was already refunded');
    await api('refundStarPayment', { user_id: p.uid, telegram_payment_charge_id: p.charge });
    db.payBack(p.charge);
    return say(`${p.stars} Stars went back, ${p.coins} coins were taken off`);
  }
  return false;
}
export const storeLink = () => `https://t.me/${me.username}?start=store`;

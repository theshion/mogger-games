// What the store sells. Coins come from playing. Used by the server, the bot and the app.
export const ITEMS = {
  papers: { name: 'False papers', price: 150, about: 'If the Detective checks you, the papers lie. Don, Mafia and Maniac look like a Townie, the Jester looks like Mafia.' },
  vest: { name: 'Night vest', price: 120, about: 'Keeps you in the game the first time somebody comes for you at night.' },
  lead: { name: 'Lead part', price: 200, about: 'If you were dealt a plain Townie, you swap parts with somebody who has more to do.' },
};
export const DAILY = 25;
export const PACKS = [{ coins: 200, stars: 25 }, { coins: 500, stars: 50 }, { coins: 1200, stars: 100 }];
// Coins for a finished game: only tables with at least two people pay properly.
export const pay = (game, win, humans) => (humans < 2 ? (win ? 3 : 0) : (win ? 25 : 6) * (['mafia', 'air', 'hollow', 'last', 'respawn', 'act', 'gallery', 'quiet'].includes(game) ? 2 : 1));

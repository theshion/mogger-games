// Where the squares of Snakes & Ladders are. The server and the app both use this.
export const BIG = 150, SMALL = 100;
export const spotOn = (size) => (n) => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return [r % 2 ? 9 - c : c, size / 10 - 1 - r]; };
// The big map has five floors, three rows each.
export const FLOORS = ['The pit', 'The tunnel', 'The street', 'The roof', 'The sky'];

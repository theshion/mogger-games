// What to do in each round, in three short steps. The bot tells it the same way in a group.
export const JOBS = {
  same: ['Think alike', ['You all get the same question about your group.', 'Tap a name. This is not a vote to remove anyone.', 'If more than half of you tap the same person, the signal goes up.']],
  panel: ['Shout the orders', ['Read your order out loud. The button may be on another phone.', 'Listen to the others. When you hear a button that you have, press it.', 'An order that nobody does in time costs signal.']],
  twins: ['Find your twin', ['You get a secret picture. Somebody else has the same one.', 'Describe it out loud and listen to the others.', 'Tap a match, then “I am sure”. The ghost has no match.']],
  scale: ['Small to big', ['You get a secret number from 1 to 99. Do not say the number.', 'Give a hint. For size, 5 could be an ant and 95 an elephant.', 'The person with the smallest number taps first, then the next one.']],
  caller: ['Same question', ['Everybody gets a question. Write a short answer.', 'Keep the question secret. The ghost sees a gap.', 'Then you all see the answers. Which one is strange?']],
  sync: ['All together', ['Everybody has one big button.', 'Count down together: three, two, one.', 'Press at the same moment. You have three tries.']],
  word: ['Secret word', ['Everybody sees a secret word, but the ghost does not.', 'One after the other, say one word about it. Not too easy, the ghost is listening.', 'Then everybody taps the word. If the ghost gets it right, you lose signal.']],
};
const FREE = { word: ['Secret word', ['Everybody sees a secret word, but one of you does not.', 'One after the other, say one word that helps them.', 'Then everybody taps the word. If they get it right, the signal goes up.']], caller: null };
export const steps = (g, k, seat) => g.opts.easy ? guidedSteps(g, k, seat) : (g.opts.free && FREE[k]) || (g.opts.chat && k === 'twins' ? ['Find your twin', ['You get a secret place. Somebody else has the same one.', 'Say something about it, but not its name.', 'Tap the person who is in your place.']] : JOBS[k]);

// The Mini App and the group bot share the same examples. Never put live secrets here.
export const majority = n => Math.floor(n / 2) + 1;
export const easyGuide = [
  ['Crew', 'Signal radio ki battery hai. 3 round tak ise 0 se upar rakho ya Ghost ko pakdo.'],
  ['Ghost', 'Apna role chhupao. Pehle round mein alag naam chuno. Signal 0 hua toh tum jeete.'],
  ['1 · Naam chuno', '“Late kaun aata hai?” Agar sab Ravi ko chunenge, Ravi dabao. Ye vote nahi hai.'],
  ['2 · Jawab do', 'Tumhe “Holi par kya karoge?” dikhe toh “Gulaal” likh sakte ho. Ghost ko sirf “… par kya karoge?” dikhega.'],
  ['Vote', 'Jawab padho. Jis par shak hai, uska naam dabao. Aadhe se zyada vote chahiye, jaise 4 mein se 3. Galat insaan chuna toh 15 signal jayega. Shak nahi? Skip dabao.'],
  ['3 · Secret word', 'Ghost bach gaya? Crew hint de, jaise aam ke liye “peela”. Phir apna word dabaye. Ghost sahi word chune toh signal ghatega.'],
];
export const needVotes = n => n + ' mein se ' + majority(n);
function guidedSteps(g, kind, seat) {
  // A post in the group has no seat. A phone in that same game has private controls.
  const chat = g.opts.chat && seat == null;
  if (seat >= 0 && g.roles[seat] === 'echo') {
    if (kind === 'same') return ['Alag naam chuno', [
      'Tum Ghost ho. Socho, sab kisko chunenge?',
      'Koi aur naam dabao. Ye vote nahi hai.',
      'Agar sab alag naam chunein toh signal ghatega.',
    ]];
    if (kind === 'caller') return ['Ek jawab do', [
      'Tumhare sawaal mein ek shabd gayab hai.',
      'Andaza lagao aur neeche chhota sa jawab bhejo.',
      'Baaki log tumhara jawab padhenge. Vote se bacho!',
    ]];
    if (kind === 'word') return ['Word guess karo', [
      'Sirf Crew ko secret word dikhega.',
      'Sabke hint padho. Chaar mein se ek word chuno.',
      'Sahi guess se signal ghatega. Signal 0 hua toh tum jeete!',
    ]];
  }
  switch (kind) {
    case 'same': return ['Ek naam chuno', [
      'Sawaal padho. Socho, sab kiska naam chunenge?',
      chat ? 'Crew wahi naam chune. Ghost koi aur naam chune. Ye vote nahi hai.' : 'Us dost ka naam dabao. Ye Ghost ka vote nahi hai.',
      needVotes(g.n) + ' log ek hi naam chunein toh signal badhega.',
    ]];
    case 'caller': return ['Ek jawab do', [
      chat ? '“Show the question” dabao. Sawaal kisi ko mat batana.' : 'Sawaal sirf tum padho. Ghost ko ek shabd kam dikhega.',
      chat ? 'Isi message par Reply karke apna chhota jawab likho.' : 'Neeche chhota sa jawab likho aur bhejo.',
      'Sabke jawab padho. Kiska jawab ajeeb laga? Ab us par vote kar sakte ho.',
    ]];
    case 'word': return ['Secret word', [
      chat ? '“Show my word” dabao. Sirf Crew ko word dikhega.' : 'Crew ko word dikhega. Ghost ko nahi.',
      chat ? 'Isi message par Reply karke hint do. Jaise aam ke liye “peela”.' : 'Ek hint do. Jaise aam ke liye “peela”. Asli word mat batana.',
      'Crew apna word dabaye. Ghost sahi word chune toh signal ghatega.',
    ]];
  }
}

export function easyResult(g) {
  if (g.win === 'found') return 'Vote mein Ghost pakda gaya. Crew jeet gayi!';
  const final = g.last?.kind === 'word' ? 'Word tha “' + g.last.w + '”. Ghost ' + (g.last.won ? 'nahi pehchaan paaya. ' : 'ne pehchaan liya. ') : '';
  return final + (g.win === 'echo' ? 'Signal 0 ho gaya. Ghost jeet gaya!' : 'Signal ' + Math.round(g.signal) + ' bacha. Crew jeet gayi!');
}

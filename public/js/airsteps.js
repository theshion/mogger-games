// What to do in each round, in three short steps. The bot tells it the same way in a group.
export const JOBS = {
  same: ['Think alike', ['You all get the same question about your group.', 'Tap one person.', 'If more than half of you tap the same person, the signal goes up.']],
  panel: ['Shout the orders', ['Read your order out loud. The button for it is on the phone of somebody else.', 'Listen to the others. When you hear a button that you have, press it.', 'An order that nobody does in time costs signal.']],
  twins: ['Find your twin', ['You get a secret picture. Somebody else has the same one.', 'Describe it out loud and listen to the others.', 'Tap the person who has your picture.']],
  scale: ['Small to big', ['You get a secret number from 1 to 99. Do not say the number.', 'Say something that fits it. Small numbers are at one end, big numbers at the other.', 'The person with the smallest number taps first, then the next one.']],
  caller: ['Same question', ['Everybody gets a question. Write a short answer.', 'The ghost cannot see the whole question.', 'Then you all see the answers. Which one is strange?']],
  sync: ['All together', ['Everybody has one big button.', 'Count down together: three, two, one.', 'Press at the same moment. You have three tries.']],
  word: ['Secret word', ['Everybody sees a secret word, but the ghost does not.', 'One after the other, say one word about it. Not too easy, the ghost is listening.', 'Then everybody taps the word. If the ghost gets it right, you lose signal.']],
};
const FREE = { word: ['Secret word', ['Everybody sees a secret word, but one of you does not.', 'One after the other, say one word that helps them.', 'Then everybody taps the word. If they get it right, the signal goes up.']], caller: null };
export const steps = (g, k) => (g.opts.free && FREE[k]) || (g.opts.chat && k === 'twins' ? ['Find your twin', ['You get a secret place. Somebody else has the same one.', 'Say something about it, but not its name.', 'Tap the person who is in your place.']] : JOBS[k]);

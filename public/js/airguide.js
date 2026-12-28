// A short, local practice game. It never joins a room or sends an answer.
import { h, fill, sheet, closeSheet, buzz, icon } from './ui.js';
import { easyGuide, steps, needVotes } from './airsteps.js';

const demo = [
  {
    title: 'Late kaun aata hai?', image: 'crew',
    text: 'Tum Crew ho. Neha aur Aman dono Ravi ko chun rahe hain. 4 mein se 3 log ek naam dabayein toh signal badhega.',
    task: 'Tum kiska naam dabaoge?',
    choices: ['Neha', 'Ravi', 'Aman'], right: 1,
    retry: 'Neha aur Aman ne Ravi ko chuna. Tum bhi Ravi dabao.',
    good: '3 logon ne Ravi ko chuna. Signal badha! Is baar kisi ko bahar nahi nikala.',
  },
  {
    title: 'Ghost kaun hai?', image: 'echo',
    text: 'Tumhe dikha “Thand mein kya chahiye?” Ghost ko dikha “… mein kya chahiye?”',
    task: 'Kiska jawab alag hai? Usko vote do.',
    choices: ['Neha · Cap', 'Ravi · Jacket', 'Aman · Ice cream'], right: 2,
    retry: 'Cap aur jacket se garam rahoge. Ice cream se?',
    good: 'Aman Ghost tha! Asli game mein aadhe se zyada vote chahiye. Galat insaan chuna toh 15 signal jayega.',
  },
  {
    title: 'Hint kaise dein?', image: 'mic',
    text: 'Agar Ghost bach gaya toh last round aata hai. Maan lo tumhara secret word “Aam” hai.',
    task: 'Kaunsa hint doge jisse word seedha pata na chale?',
    choices: ['Aam', 'Peela'], right: 1,
    retry: 'Aam toh asli word hai. Rang bata sakte ho!',
    good: 'Ab apni screen par Aam dabao. Ghost ko sirf hint se guess karna hai.',
  },
];

function lesson(box, i, done) {
  const d = demo[i], feedback = h('p.learn-answer', { role: 'status' });
  const next = h('button.btn.red', { hidden: true, onclick: () => i === demo.length - 1 ? done() : lesson(box, i + 1, done) },
    i === demo.length - 1 ? 'Easy mode kholo' : 'Agla example');
  const buttons = d.choices.map((label, n) => h('button.btn', {
    onclick: () => {
      const ok = n === d.right;
      buzz(ok ? 'success' : 'tick');
      feedback.textContent = ok ? d.good : d.retry;
      if (ok) {
        for (const b of buttons) b.disabled = true;
        buttons[n].classList.add('correct');
        next.hidden = false;
      }
      box.scrollTop = box.scrollHeight;
    },
  }, label));
  fill(box, h('div.air-learn', null,
    h('div.learn-top', null, 'PRACTICE  /  ' + (i + 1) + ' OF 3',
      h('button.icon', { 'aria-label': 'Close practice', onclick: done }, icon('close'))),
    h('img', { src: '/img/air-' + d.image + '.webp', alt: '' }),
    h('h2', null, d.title), h('p', null, d.text), h('b', null, d.task),
    h('div.learn-choices', null, buttons), feedback, next));
  box.scrollTop = 0;
}

export function practice(back) {
  const box = sheet([], { w: 'air' });
  lesson(box, 0, () => { closeSheet(); back(); });
}

export function help(v, back) {
  const g = v?.g;
  const k = g?.job?.kind || g?.next;
  const now = k ? steps(g, k, v.you) : g?.phase === 'talk' ? ['Ghost kaun hai?', [
    (g.roles[v.you] === 'echo' ? 'Kisi aur ko vote do ya Skip dabao. ' : 'Jis par shak hai uska naam dabao. ') + needVotes(g.n - g.cut.length) + ' vote chahiye.',
    'Shak nahi hai? Skip dabao.',
  ]] : null;
  sheet([h('h2.air-guide', null, now ? now[0] : 'Dead Air · Easy'),
    now ? now[1].map((line, i) => h('p', null, (i + 1) + '. ' + line)) :
      easyGuide.map(([a, b]) => h('p', null, h('b', null, a + ' · '), b)),
    !v && h('button.btn.red', { onclick: () => practice(back) }, 'Practice karo'),
    h('button.btn', { onclick: () => { closeSheet(); back?.(); } }, 'Wapas')], { w: 'air' });
}

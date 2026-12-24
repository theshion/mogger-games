// Who is who in Mafia. Used by the rules, the bot and the app.
// team: town, mafia, or alone. night: what this role does while the others sleep.
export const ROLES = {
  don: { name: 'Don', team: 'mafia', about: 'You lead the mafia. At night your word decides who goes.', night: 'Who goes tonight?' },
  mafia: { name: 'Mafia', team: 'mafia', about: 'You work with the Don. Agree on somebody at night, look innocent by day.', night: 'Who goes tonight?' },
  doctor: { name: 'Doctor', team: 'town', about: 'Every night you save one person. Yourself only once.', night: 'Who do you look after?', hint: 'The Doctor is on the night shift' },
  detective: { name: 'Detective', team: 'town', about: 'Every night you check who somebody really is, or you shoot.', night: 'Who is it tonight?', hint: 'The Detective follows a lead' },
  singer: { name: 'Singer', team: 'town', about: 'You keep one person busy all night. Whatever they had planned, it does not happen.', night: 'Who gets a private show?', hint: 'The Singer picks a guest' },
  witness: { name: 'Witness', team: 'town', about: 'You hang around one house at night and see who comes by.', night: 'Which house do you watch?', hint: 'The Witness is out for a walk' },
  bomber: { name: 'Bomber', team: 'town', about: 'If the town votes you out, you take somebody with you.' },
  townie: { name: 'Townie', team: 'town', about: 'You sleep at night. By day you find the mafia and vote them out.' },
  jester: { name: 'Jester', team: 'alone', about: 'You win if the town votes you out. Look suspicious, but not too much.' },
  maniac: { name: 'Maniac', team: 'alone', about: 'You are against everybody. Be the last one standing.', night: 'Who is next?', hint: 'The Maniac roams the streets' },
};
export const MAFIA_HINT = 'The mafia made its choice';
export const WINS = { town: 'The town won', mafia: 'The mafia won', maniac: 'The Maniac won', nobody: 'Nobody is left' };

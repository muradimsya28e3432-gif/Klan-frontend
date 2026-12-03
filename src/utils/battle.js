// Döyüş formatları, statuslar və köməkçilər — backend duelService.toDTO formatına uyğun
// Döyüş: { id, kind, format, nameA, nameB, scoreA, scoreB, pool, status, winner:'A'|'B'|'draw'|null, provisionalWinner,
//   rosterA, rosterB, review, rules:{ participation, scoring, winnerRule, tieRule, rating, rewards, review, fund }, startedAt, endsAt, ... }
export const FORMATS = { '1v1': '1 vs 1', '2v2': '2 vs 2', '5v5': '5 vs 5', clan: 'Klan vs klan', city: 'Şəhər vs şəhər', team: 'Komanda' };

// siyahı süzgəci (backend: kind = city | user | clan | team)
export const KINDS = [['', 'Hamısı'], ['user', '1 vs 1'], ['team', '2 vs 2 / 5 vs 5'], ['clan', 'Klan vs klan'], ['city', 'Şəhər vs şəhər']];
export const LIST_STATUS = [['active', 'Canlı'], ['review', 'Nəticə gözləyir'], ['finished', 'Bitib']];

export const STATUS = {
  pending: ['Çağırış', 'badge-warn'],
  active: ['Canlı', 'badge-ok'],
  review: ['Nəticə yoxlanılır', 'badge-warn'],
  disputed: ['Mübahisədə', 'badge-bad'],
  settling: ['Hesablanır', 'badge-neutral'],
  finished: ['Bitib', 'badge-neutral'],
  cancelled: ['Ləğv edilib', 'badge-bad'],
};
export const LIVE = ['active', 'review', 'disputed', 'settling'];

export const sideName = (b, s) => (s === 'A' ? b.nameA : s === 'B' ? b.nameB : '');

export const winnerText = (b) => {
  if (!b) return '';
  if (b.status === 'cancelled') return 'Döyüş ləğv edildi, hədiyyələr qaytarıldı';
  const final = b.winner;
  const w = final || (['review', 'disputed'].includes(b.status) ? b.provisionalWinner : null);
  if (!w) return '';
  const pre = final ? '' : 'İlkin nəticə — ';
  return w === 'draw' ? `${pre}Bərabərlik` : `${pre}Qalib: ${sideName(b, w)}`;
};

export const DISPUTE_REASONS = [
  ['wrong_result', 'Nəticə səhv hesablanıb'],
  ['cheating', 'Fırıldaq / xal manipulyasiyası'],
  ['technical', 'Texniki problem'],
  ['rules', 'Qayda pozuntusu'],
  ['other', 'Digər'],
];

export const DURATIONS = [5, 15, 30, 60, 120, 180]; // dəqiqə (backend: 5-180)
// Döyüş formatları, statuslar və qaydalar (BattlesList, BattleDetail, CreateBattleModal istifadə edir)
export const FORMATS = { '1v1': '1 vs 1', '2v2': '2 vs 2', '5v5': '5 vs 5', clan: 'Klan vs klan', city: 'Şəhər vs şəhər' };
export const TEAM_SIZE = { '1v1': 1, '2v2': 2, '5v5': 5 };
export const NAMED_SIDES = ['clan', 'city']; // bu formatlarda tərəflərin adı əl ilə yazılır
export const STATUS = {
  upcoming: ['Tezliklə', 'badge-warn'],
  active: ['Canlı', 'badge-ok'],
  finished: ['Bitib', 'badge-neutral'],
  disputed: ['Mübahisədə', 'badge-bad'],
};
export const SCORING = {
  points: 'Xal sayı (ən çox xal qalib olur)',
  wins: 'Qələbə sayı (ən çox qələbə qalib olur)',
  time: 'Vaxt (ən qısa vaxt qalib olur)',
};
export const winnerText = (b) => {
  if (!b || b.winner == null) return '';
  if (b.winner === 'draw') return 'Bərabərlik';
  const t = b.teams && b.teams[b.winner];
  return t ? `Qalib: ${t.name}` : '';
};
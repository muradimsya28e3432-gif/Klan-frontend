// Klan rolları, üzvlük qaydası və dəvət linki (backend utils/clanPerms.js ilə eyni)
export const ROLES = { leader: 'Lider', deputy: 'Köməkçi', officer: 'Zabit', member: 'Üzv' };
export const ROLE_CLS = { leader: 'badge-warn', deputy: 'badge-ok', officer: 'badge-ok', member: 'badge-neutral' };
export const JOIN_POLICY = {
  open: ['Açıq', 'İstənilən oyunçu dərhal qoşulur'],
  request: ['Müraciətlə', 'Müraciəti lider / köməkçi / zabit təsdiqləyir'],
  closed: ['Qapalı', 'Yalnız dəvət kodu ilə'],
};
// backend yalnız https:// qəbul edir
export const isUrl = (v) => /^https:\/\/\S+$/i.test(v || '');
export const inviteLink = (code) => `${window.location.origin}/klans?invite=${code}`;
// köhnə istifadə: rol adı ilə (lider və köməkçi idarə edir)
export const canManage = (role) => role === 'leader' || role === 'deputy';
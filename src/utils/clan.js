// Klan rolları və dəvət linki
export const ROLES = { leader: 'Lider', deputy: 'Köməkçi', member: 'Üzv' };
export const ROLE_CLS = { leader: 'badge-warn', deputy: 'badge-ok', member: 'badge-neutral' };
export const canManage = (role) => role === 'leader' || role === 'deputy';
export const inviteLink = (code) => `${window.location.origin}/klans?invite=${code}`;
export const isUrl = (v) => /^https?:\/\//i.test(v || '');
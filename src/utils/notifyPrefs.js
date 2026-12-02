// Bildiriş kateqoriyaları (PDF §10): hər biri ayrıca açılıb-bağlana bilir. Standart: hamısı açıq
const KEY = 'notifyPrefs';

export const CATEGORIES = [
  ['messages', 'Mesajlar', 'Şəxsi mesaj gələndə bildiriş göstər'],
  ['invites', 'Dəvət və istəklər', 'Dostluq və klan istəkləri'],
  ['battles', 'Döyüşlər', 'Döyüş nəticələri'],
];

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};

export const isOn = (cat) => read()[cat] !== false;
export const getPrefs = () => Object.fromEntries(CATEGORIES.map(([k]) => [k, isOn(k)]));
export const setPref = (cat, value) => {
  const p = read();
  p[cat] = Boolean(value);
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* yer yoxdursa keçirik */ }
};
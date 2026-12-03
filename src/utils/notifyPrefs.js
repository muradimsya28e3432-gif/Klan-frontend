// Bildiriş kateqoriyaları (PDF §8, §10) — backend /api/notifications/settings ilə eyni açarlar.
// Parametrlər artıq SERVERDƏ saxlanılır (bütün cihazlarda eynidir); burada yalnız adlar və izahlar var.
export const CATEGORIES = [
  ['message', 'Mesajlar', 'Şəxsi mesajlar'],
  ['invite', 'Dəvətlər', 'Dostluq və klan istəkləri'],
  ['battle', 'Döyüşlər', 'Çağırışlar, nəticələr, turnir matçları'],
  ['gift', 'Hədiyyələr', 'Sizə göndərilən hədiyyələr'],
  ['transaction', 'Əməliyyatlar', 'Balans artırma, çıxarış, mükafat'],
  ['social', 'Sosial', 'İzləyici, reaksiya, şərh'],
  ['system', 'Sistem', 'Nailiyyət, səviyyə, dəstək cavabı'],
  ['security', 'Təhlükəsizlik', 'Həmişə açıqdır (söndürülə bilməz)'],
];
export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map(([k, l]) => [k, l]));
export const ALWAYS_ON = ['security'];
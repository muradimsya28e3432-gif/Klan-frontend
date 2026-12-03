import { api } from '../api/client';
import { showToast } from '../redux/uiSlice';

// Komponent daxilində birbaşa API çağırışı: uğurda (istəyə bağlı) yaşıl, xətada qırmızı bildiriş göstərir.
// Qaytarır: { ok: true, data } və ya { ok: false }
export async function apiAction(dispatch, path, opts = {}, okText) {
  try {
    const data = await api(path, opts);
    if (okText) dispatch(showToast({ type: 'success', text: typeof okText === 'function' ? okText(data) : okText }));
    return { ok: true, data };
  } catch (e) {
    dispatch(showToast({ type: 'error', text: e.message }));
    return { ok: false, status: e.status };
  }
}

// Sorğu sətri: boş dəyərlər atılır
export const qs = (obj) => {
  const p = Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return p.length ? `?${p.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}` : '';
};
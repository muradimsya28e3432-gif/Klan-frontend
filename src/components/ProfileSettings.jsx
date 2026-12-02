import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Bell, Ban, Loader2, UserCheck } from 'lucide-react';
import { api } from '../api/client';
import { showToast } from '../redux/uiSlice';
import { CATEGORIES, getPrefs, setPref } from '../utils/notifyPrefs';
import { initial } from '../utils/money';

// Profil parametrləri: bildiriş kateqoriyaları + bloklanmış istifadəçilər
export default function ProfileSettings() {
  const dispatch = useDispatch();
  const [prefs, setPrefs] = useState(getPrefs);
  const [blocked, setBlocked] = useState(null); // null = yüklənir
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api('/users/me/blocks')
      .then((d) => { if (!cancelled) setBlocked(Array.isArray(d) ? d : []); })
      .catch((e) => { if (!cancelled) { if (e.status === 404) setMissing(true); setBlocked([]); } });
    return () => { cancelled = true; };
  }, []);

  const toggle = (k) => {
    const next = !prefs[k];
    setPref(k, next);
    setPrefs((p) => ({ ...p, [k]: next }));
  };

  const unblock = async (u) => {
    setBusy(u.id);
    try {
      await api(`/users/${u.id}/block`, { method: 'DELETE' });
      setBlocked((l) => l.filter((x) => x.id !== u.id));
      dispatch(showToast({ type: 'success', text: `${u.username} blokdan çıxarıldı` }));
    } catch (e) { dispatch(showToast({ type: 'error', text: e.message })); }
    setBusy(null);
  };

  return (
    <div className="mt-5 card-inner text-left !p-5 md:!p-6 space-y-6">
      <div>
        <h3 className="title-card inline-flex items-center gap-2 mb-3"><Bell size={20} className="text-warn" /> Bildiriş parametrləri</h3>
        <div className="space-y-2.5">
          {CATEGORIES.map(([k, l, d]) => (
            <button key={k} onClick={() => toggle(k)} role="switch" aria-checked={prefs[k]} className="row-item w-full flex items-center justify-between gap-3 text-left">
              <span>
                <span className="block text-[15px] font-bold">{l}</span>
                <span className="block text-[12px] text-tx3">{d}</span>
              </span>
              <span className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${prefs[k] ? 'bg-mint' : 'bg-field border border-line2'}`}>
                <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${prefs[k] ? 'translate-x-5' : ''}`} />
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="title-card inline-flex items-center gap-2 mb-3"><Ban size={20} className="text-danger" /> Bloklanmış istifadəçilər {blocked && !missing && <span className="text-[14px] text-tx3 font-semibold">({blocked.length})</span>}</h3>
        {blocked === null && <Loader2 className="animate-spin text-tx3" />}
        {missing && <p className="text-[14px] text-tx3">Bloklama tezliklə aktiv olacaq.</p>}
        {blocked && !missing && blocked.length === 0 && <p className="text-[14px] text-tx3">Heç kimi bloklamamısınız. İstifadəçini Axtarışdan bloklaya bilərsiniz.</p>}
        {blocked && blocked.length > 0 && (
          <div className="space-y-2.5">
            {blocked.map((u) => (
              <div key={u.id} className="row-item flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-pink border-2 border-pink2 font-bold flex items-center justify-center shrink-0">{initial(u.username)}</div>
                  <p className="text-[15px] font-bold truncate">{u.username}</p>
                </div>
                <button disabled={busy === u.id} onClick={() => unblock(u)} className="btn btn-secondary btn-sm">
                  {busy === u.id ? <Loader2 className="animate-spin" /> : <UserCheck />} Blokdan çıxar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
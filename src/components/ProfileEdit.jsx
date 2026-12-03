import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Save, Loader2, Info } from 'lucide-react';
import { fetchProfile } from '../redux/usersSlice';
import { fetchMe } from '../redux/authSlice';
import { showToast } from '../redux/uiSlice';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { isUrl } from '../utils/clan';
import { fmtDate } from '../utils/money';

const COUNTRIES = [['', '—'], ['AZ', 'Azərbaycan'], ['TR', 'Türkiyə'], ['GE', 'Gürcüstan'], ['RU', 'Rusiya'], ['UA', 'Ukrayna'], ['KZ', 'Qazaxıstan'], ['DE', 'Almaniya'], ['GB', 'Böyük Britaniya'], ['US', 'ABŞ']];

// Profil məlumatlarını redaktə: bio, şəkil (https), ölkə, şəhər (şəhər dueli üçün vacibdir; 30 gündə bir dəyişir)
export default function ProfileEdit({ me }) {
  const dispatch = useDispatch();
  const cities = useApi('/users/cities');
  const [bio, setBio] = useState(me.bio || '');
  const [avatarUrl, setAvatar] = useState(me.avatarUrl || '');
  const [country, setCountry] = useState(me.country || '');
  const [city, setCity] = useState(me.city || '');
  const [busy, setBusy] = useState(false);
  const cityLocked = me.cityChangeableAt && new Date(me.cityChangeableAt) > new Date();

  const save = async () => {
    if (avatarUrl.trim() && !isUrl(avatarUrl.trim())) { dispatch(showToast({ type: 'error', text: 'Şəkil linki https:// ilə başlamalıdır' })); return; }
    if (city !== (me.city || '') && me.city && !window.confirm('Şəhəri dəyişsəniz, növbəti dəyişiklik yalnız 30 gündən sonra mümkün olacaq. Davam edək?')) return;
    const body = {
      bio: bio.trim(), avatarUrl: avatarUrl.trim(), country,
      ...(city !== (me.city || '') ? { city } : {}),
    };
    setBusy(true);
    const r = await apiAction(dispatch, '/users/me', { method: 'PATCH', body }, 'Profil yeniləndi');
    setBusy(false);
    if (r.ok) { dispatch(fetchProfile()); dispatch(fetchMe()); }
  };

  return (
    <div className="mt-6 space-y-4 text-left">
      <label className="block text-[13px] font-semibold text-tx2">Özüm haqqında
        <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} className="input !h-24 py-3 resize-none mt-1" placeholder="Qısa təqdimat" />
        <span className="hint">{bio.length}/200</span>
      </label>
      <label className="block text-[13px] font-semibold text-tx2">Profil şəkli (link)
        <input value={avatarUrl} onChange={(e) => setAvatar(e.target.value)} maxLength={300} className="input mt-1" placeholder="https://..." />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block text-[13px] font-semibold text-tx2">Ölkə
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="input mt-1">
            {COUNTRIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="block text-[13px] font-semibold text-tx2">Şəhər / rayon
          <select value={city} onChange={(e) => setCity(e.target.value)} disabled={cityLocked} className="input mt-1 disabled:opacity-50">
            <option value="">— seçilməyib —</option>
            {(cities.data || []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <p className="hint inline-flex items-start gap-2"><Info size={14} className="shrink-0 mt-px text-cyan" />
        {cityLocked ? `Şəhəri ${fmtDate(me.cityChangeableAt)} tarixindən sonra dəyişə bilərsiniz.` : 'Şəhər duelində yalnız öz şəhərinizi dəstəkləyə bilərsiniz. Ölkə və şəhərin başqalarına görünməsini "Parametrlər"də söndürə bilərsiniz.'}
      </p>
      <button onClick={save} disabled={busy} className="btn btn-primary w-full sm:w-auto">{busy ? <Loader2 className="animate-spin" /> : <Save />} Yadda saxla</button>
    </div>
  );
}
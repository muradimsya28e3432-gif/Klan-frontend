import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, Ban, Loader2, UserCheck, Eye } from 'lucide-react';
import { fetchNotifySettings, updateNotifySettings } from '../redux/notificationsSlice';
import { fetchProfile } from '../redux/usersSlice';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { CATEGORIES, ALWAYS_ON } from '../utils/notifyPrefs';
import Avatar from './Avatar';

const AUD = [['everyone', 'Hamı'], ['friends', 'Dostlar'], ['nobody', 'Heç kim']];
const PRIVACY_SELECT = [
  ['privateMessages', 'Kim şəxsi mesaj yaza bilər'], ['battleChallenges', 'Kim döyüşə çağıra bilər'],
  ['userGifts', 'Kim birbaşa hədiyyə göndərə bilər'], ['showFriends', 'Dost siyahımı kim görə bilər'],
];
const PRIVACY_BOOL = [
  ['showInSearch', 'Ada görə axtarışda görünüm', 'Söndürsəniz yalnız ID ilə tapılarsınız'],
  ['showLocation', 'Ölkə və şəhərim görünsün', ''], ['showGiftCollection', 'Hədiyyə kolleksiyam görünsün', ''], ['showAchievements', 'Nailiyyət və medallarım görünsün', ''],
];

function Switch({ on, disabled, onClick, label, desc }) {
  return (
    <button onClick={onClick} disabled={disabled} role="switch" aria-checked={on} className="row-item w-full flex items-center justify-between gap-3 text-left disabled:opacity-60">
      <span><span className="block text-[15px] font-bold">{label}</span>{desc && <span className="block text-[12px] text-tx3">{desc}</span>}</span>
      <span className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${on ? 'bg-mint' : 'bg-field border border-line2'}`}><span className={`block w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} /></span>
    </button>
  );
}

// Parametrlər: bildiriş kateqoriyaları (serverdə), məxfilik, bloklanmış istifadəçilər
export default function ProfileSettings() {
  const dispatch = useDispatch();
  const notify = useSelector((s) => s.notifications.settings);
  const privacy = useApi('/users/me/settings');
  const blocks = useApi('/blocks');
  const [busy, setBusy] = useState(null);

  useEffect(() => { dispatch(fetchNotifySettings()); }, [dispatch]);

  const toggleNotify = (k) => { if (notify) dispatch(updateNotifySettings({ [k]: !notify[k] })); };
  const savePrivacy = async (patch) => {
    const r = await apiAction(dispatch, '/users/me/settings', { method: 'PATCH', body: patch }, 'Məxfilik yadda saxlanıldı');
    if (r.ok) { privacy.setData(r.data); dispatch(fetchProfile()); }
  };
  const unblock = async (u) => {
    setBusy(u.id);
    const r = await apiAction(dispatch, `/blocks/${u.id}`, { method: 'DELETE' }, `${u.username} blokdan çıxarıldı`);
    if (r.ok) blocks.setData((l) => l.filter((x) => x.id !== u.id));
    setBusy(null);
  };
  const p = privacy.data;

  return (
    <div className="mt-6 text-left space-y-7">
      <section>
        <h3 className="title-card inline-flex items-center gap-2 mb-3"><Bell size={20} className="text-warn" /> Bildiriş parametrləri</h3>
        {!notify ? <Loader2 className="animate-spin text-tx3" /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {CATEGORIES.map(([k, l, d]) => <Switch key={k} on={notify[k] !== false} disabled={ALWAYS_ON.includes(k)} onClick={() => toggleNotify(k)} label={l} desc={d} />)}
          </div>
        )}
        <p className="hint mt-2">Parametrlər hesabınızda saxlanılır və bütün cihazlarda eynidir.</p>
      </section>

      <section>
        <h3 className="title-card inline-flex items-center gap-2 mb-3"><Eye size={20} className="text-cyan" /> Məxfilik</h3>
        {!p ? <Loader2 className="animate-spin text-tx3" /> : (
          <div className="space-y-2.5">
            {PRIVACY_SELECT.map(([k, l]) => (
              <div key={k} className="row-item flex flex-wrap items-center justify-between gap-3">
                <span className="text-[15px] font-bold">{l}</span>
                <div className="flex gap-1.5">{AUD.map(([v, t]) => <button key={v} onClick={() => savePrivacy({ [k]: v })} className={`pill !h-8 !px-3 !text-[12px] ${p[k] === v ? 'pill-on' : ''}`}>{t}</button>)}</div>
              </div>
            ))}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {PRIVACY_BOOL.map(([k, l, d]) => <Switch key={k} on={p[k]} onClick={() => savePrivacy({ [k]: !p[k] })} label={l} desc={d} />)}
            </div>
          </div>
        )}
      </section>

      <section>
        <h3 className="title-card inline-flex items-center gap-2 mb-3"><Ban size={20} className="text-danger" /> Bloklanmış istifadəçilər {blocks.data && <span className="text-[14px] text-tx3 font-semibold">({blocks.data.length})</span>}</h3>
        {blocks.loading && <Loader2 className="animate-spin text-tx3" />}
        {blocks.data && blocks.data.length === 0 && <p className="text-[14px] text-tx3">Heç kimi bloklamamısınız. İstifadəçini Axtarışdan və ya profilindən bloklaya bilərsiniz.</p>}
        {blocks.data && blocks.data.length > 0 && (
          <div className="space-y-2.5">
            {blocks.data.map((u) => (
              <div key={u.id} className="row-item flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0"><Avatar name={u.username} url={u.avatarUrl} size={40} /><p className="text-[15px] font-bold truncate">{u.username}</p></div>
                <button disabled={busy === u.id} onClick={() => unblock(u)} className="btn btn-secondary btn-sm">{busy === u.id ? <Loader2 className="animate-spin" /> : <UserCheck />} Blokdan çıxar</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
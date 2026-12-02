import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Copy, RefreshCw, Loader2, Save } from 'lucide-react';
import { updateClanSettings, regenInvite } from '../redux/clanProfileSlice';
import { showToast } from '../redux/uiSlice';
import { inviteLink, isUrl } from '../utils/clan';

// Klan parametrləri (lider və köməkçi). Dəvət kodunu yalnız backend rəhbərə göndərir.
export default function ClanSettings({ clan }) {
  const dispatch = useDispatch();
  const [description, setDescription] = useState(clan.description || '');
  const [rules, setRules] = useState(clan.rules || '');
  const [requirements, setRequirements] = useState(clan.requirements || '');
  const [joinMode, setJoinMode] = useState(clan.joinMode || 'open');
  const [logo, setLogo] = useState(clan.logo || '');
  const [cover, setCover] = useState(clan.cover || '');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (logo.trim() && !isUrl(logo.trim())) { dispatch(showToast({ type: 'error', text: 'Loqo linki http:// və ya https:// ilə başlamalıdır' })); return; }
    if (cover.trim() && !isUrl(cover.trim())) { dispatch(showToast({ type: 'error', text: 'Üz qabığı linki http:// və ya https:// ilə başlamalıdır' })); return; }
    setBusy(true);
    await dispatch(updateClanSettings({
      id: clan.id,
      description: description.trim(),
      rules: rules.trim(),
      requirements: requirements.trim(),
      joinMode,
      logo: logo.trim(),
      cover: cover.trim(),
    }));
    setBusy(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink(clan.inviteCode));
      dispatch(showToast({ type: 'success', text: 'Dəvət linki kopyalandı' }));
    } catch {
      dispatch(showToast({ type: 'error', text: 'Kopyalamaq alınmadı' }));
    }
  };
  const regen = () => { if (window.confirm('Köhnə dəvət kodu ləğv olunacaq. Davam edək?')) dispatch(regenInvite(clan.id)); };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <label className="block text-[13px] font-semibold text-tx2">Qısa təsvir
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} className="input !h-24 py-3 resize-none mt-1" placeholder="Klanınız haqqında bir neçə cümlə" />
        </label>
        <label className="block text-[13px] font-semibold text-tx2">Klan qaydaları
          <textarea value={rules} onChange={(e) => setRules(e.target.value)} maxLength={800} className="input !h-28 py-3 resize-none mt-1" placeholder="Üzvlərin riayət etməli olduğu qaydalar" />
        </label>
        <label className="block text-[13px] font-semibold text-tx2">Qəbul şərtləri
          <textarea value={requirements} onChange={(e) => setRequirements(e.target.value)} maxLength={400} className="input !h-24 py-3 resize-none mt-1" placeholder="Məs: minimum səviyyə, aktivlik" />
        </label>
      </div>

      <div>
        <p className="text-[13px] font-semibold text-tx2 mb-2">Üzvlük</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[['open', 'Açıq', 'İstənilən oyunçu dərhal qoşulur'], ['closed', 'Qapalı', 'Müraciət rəhbər tərəfindən təsdiqlənir']].map(([v, l, d]) => (
            <button key={v} onClick={() => setJoinMode(v)} className={`row-item text-left transition ${joinMode === v ? '!border-pink' : ''}`}>
              <p className="text-[15px] font-bold">{l}</p>
              <p className="text-[12px] text-tx3">{d}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input value={logo} onChange={(e) => setLogo(e.target.value)} maxLength={300} placeholder="Loqo şəklinin linki (https://...)" className="input" />
        <input value={cover} onChange={(e) => setCover(e.target.value)} maxLength={300} placeholder="Üz qabığı linki (https://...)" className="input" />
      </div>

      <button onClick={save} disabled={busy} className="btn btn-primary w-full sm:w-auto">
        {busy ? <Loader2 className="animate-spin" /> : <Save />} Yadda saxla
      </button>

      {clan.inviteCode && (
        <div className="card-inner !p-4 space-y-3">
          <p className="text-[15px] font-bold">Dəvət kodu</p>
          <p className="font-mono text-[20px] text-mint tracking-widest">{clan.inviteCode}</p>
          <p className="hint break-all">{inviteLink(clan.inviteCode)}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={copy} className="btn btn-secondary btn-sm"><Copy /> Linki kopyala</button>
            <button onClick={regen} className="btn btn-secondary btn-sm"><RefreshCw /> Yeni kod yarat</button>
          </div>
        </div>
      )}
    </div>
  );
}
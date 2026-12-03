import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Copy, RefreshCw, Loader2, Save, XCircle } from 'lucide-react';
import { updateClanSettings, regenInvite, revokeInvite } from '../redux/clanProfileSlice';
import { showToast } from '../redux/uiSlice';
import { isUrl, JOIN_POLICY } from '../utils/clan';
import { fmtDate } from '../utils/money';

// Klan parametrləri: lider redaktə edir (editSettings), dəvət kodunu lider/köməkçi idarə edir (invite)
export default function ClanSettings({ clan }) {
  const dispatch = useDispatch();
  const perms = (clan.viewer && clan.viewer.permissions) || {};
  const invite = clan.viewer && clan.viewer.invite;
  const [f, setF] = useState({
    name: clan.name || '', description: clan.description || '', rules: clan.rules || '', joinPolicy: clan.joinPolicy || 'request',
    minLevel: clan.minLevel || 1, logoUrl: clan.logoUrl || '', coverUrl: clan.coverUrl || '',
  });
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async () => {
    for (const k of ['logoUrl', 'coverUrl']) {
      if (f[k].trim() && !isUrl(f[k].trim())) { dispatch(showToast({ type: 'error', text: 'Şəkil linkləri https:// ilə başlamalıdır' })); return; }
    }
    if (!/^[\p{L}0-9_ ]{3,24}$/u.test(f.name.trim())) { dispatch(showToast({ type: 'error', text: 'Ad 3-24 simvol: hərf, rəqəm, _ və boşluq' })); return; }
    const lvl = Math.min(100, Math.max(1, parseInt(f.minLevel, 10) || 1));
    setBusy(true);
    await dispatch(updateClanSettings({
      id: clan.id, ...(f.name.trim() !== clan.name ? { name: f.name.trim() } : {}),
      description: f.description.trim(), rules: f.rules.trim(), joinPolicy: f.joinPolicy, minLevel: lvl, logoUrl: f.logoUrl.trim(), coverUrl: f.coverUrl.trim(),
    }));
    setBusy(false);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(invite.link || `${window.location.origin}/klans?invite=${invite.code}`); dispatch(showToast({ type: 'success', text: 'Dəvət linki kopyalandı' })); }
    catch { dispatch(showToast({ type: 'error', text: 'Kopyalamaq alınmadı' })); }
  };

  return (
    <div className="space-y-6">
      {perms.editSettings && (
        <div className="space-y-4">
          <label className="block text-[13px] font-semibold text-tx2">Klanın adı
            <input value={f.name} onChange={set('name')} maxLength={24} className="input mt-1" />
          </label>
          <label className="block text-[13px] font-semibold text-tx2">Qısa təsvir
            <textarea value={f.description} onChange={set('description')} maxLength={200} className="input !h-20 py-3 resize-none mt-1" placeholder="Klanınız haqqında bir neçə cümlə" />
          </label>
          <label className="block text-[13px] font-semibold text-tx2">Qaydalar və qəbul şərtləri
            <textarea value={f.rules} onChange={set('rules')} maxLength={1000} className="input !h-28 py-3 resize-none mt-1" placeholder="Üzvlərin riayət etməli olduğu qaydalar, aktivlik tələbi və s." />
          </label>
          <div>
            <p className="text-[13px] font-semibold text-tx2 mb-2">Üzvlük</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {Object.entries(JOIN_POLICY).map(([k, [l, d]]) => (
                <button key={k} onClick={() => setF((x) => ({ ...x, joinPolicy: k }))} className={`row-item text-left transition ${f.joinPolicy === k ? '!border-pink' : ''}`}>
                  <p className="text-[15px] font-bold">{l}</p><p className="text-[12px] text-tx3">{d}</p>
                </button>
              ))}
            </div>
          </div>
          <label className="block text-[13px] font-semibold text-tx2 max-w-[220px]">Minimum səviyyə
            <input type="number" min={1} max={100} value={f.minLevel} onChange={set('minLevel')} className="input mt-1" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={f.logoUrl} onChange={set('logoUrl')} maxLength={300} placeholder="Loqo şəklinin linki (https://...)" className="input" />
            <input value={f.coverUrl} onChange={set('coverUrl')} maxLength={300} placeholder="Üz qabığı linki (https://...)" className="input" />
          </div>
          <button onClick={save} disabled={busy} className="btn btn-primary w-full sm:w-auto">{busy ? <Loader2 className="animate-spin" /> : <Save />} Yadda saxla</button>
        </div>
      )}

      {perms.invite && (
        <div className="card-inner !p-4 space-y-3">
          <p className="text-[15px] font-bold">Dəvət kodu / linki</p>
          {invite ? (
            <>
              <p className="font-mono text-[20px] text-mint tracking-widest">{invite.code}</p>
              <p className="hint break-all">{invite.link || `${window.location.origin}/klans?invite=${invite.code}`}</p>
              <p className="hint">{invite.expiresAt ? `Etibarlıdır: ${fmtDate(invite.expiresAt)}` : 'Müddətsiz'}</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={copy} className="btn btn-secondary btn-sm"><Copy /> Linki kopyala</button>
                <button onClick={() => { if (window.confirm('Kod ləğv edilsin?')) dispatch(revokeInvite(clan.id)); }} className="btn btn-danger btn-sm"><XCircle /> Ləğv et</button>
              </div>
            </>
          ) : <p className="text-[13px] text-tx3">Aktiv dəvət kodu yoxdur.</p>}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
            <select value={days === null ? 'none' : days} onChange={(e) => setDays(e.target.value === 'none' ? null : Number(e.target.value))} className="input !h-10 !w-auto !text-[13px]" aria-label="Müddət">
              <option value={1}>1 gün</option><option value={7}>7 gün</option><option value={30}>30 gün</option><option value="none">Müddətsiz</option>
            </select>
            <button onClick={() => dispatch(regenInvite({ id: clan.id, expiresInDays: days }))} className="btn btn-secondary btn-sm"><RefreshCw /> {invite ? 'Yeni kod yarat' : 'Kod yarat'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
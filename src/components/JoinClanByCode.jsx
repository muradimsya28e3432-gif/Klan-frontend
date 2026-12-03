import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, Loader2, Users } from 'lucide-react';
import { joinByCode } from '../redux/clanProfileSlice';
import { showToast } from '../redux/uiSlice';
import { api } from '../api/client';
import Avatar from './Avatar';

// Dəvət kodu ilə qoşulma (qapalı klanlara da). /klans?invite=KOD linkindən gələndə klan əvvəlcə göstərilir
export default function JoinClanByCode() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const [code, setCode] = useState((params.get('invite') || '').toUpperCase());
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = code.trim();
    if (!/^[A-Z0-9]{6,12}$/.test(c)) { setPreview(null); return undefined; }
    const t = setTimeout(() => api(`/clans/invite/${c}`).then(setPreview).catch(() => setPreview(null)), 400);
    return () => clearTimeout(t);
  }, [code]);

  const submit = async () => {
    const c = code.trim();
    if (!/^[A-Z0-9]{6,12}$/.test(c)) { dispatch(showToast({ type: 'error', text: 'Dəvət kodu 6-12 hərf/rəqəmdən ibarətdir' })); return; }
    setBusy(true);
    const r = await dispatch(joinByCode(c));
    setBusy(false);
    if (joinByCode.fulfilled.match(r)) {
      setCode(''); setPreview(null);
      if (params.has('invite')) { params.delete('invite'); setParams(params, { replace: true }); }
    }
  };

  return (
    <div className={`card mb-5 ${params.get('invite') ? 'card-glow' : ''}`}>
      <h3 className="title-card inline-flex items-center gap-2 mb-3"><KeyRound size={20} className="text-warn" /> Dəvət kodu ilə qoşul</h3>
      {preview && (
        <div className="row-item flex items-center gap-3 mb-3">
          <Avatar name={preview.name} url={preview.logoUrl} size={44} square />
          <div className="min-w-0">
            <p className="font-bold truncate">{preview.name}</p>
            <p className="text-[12px] text-tx3 inline-flex items-center gap-2"><Users size={12} /> {preview.memberCount} üzv · lider {preview.leader || '—'}{preview.minLevel > 1 ? ` · ən az ${preview.minLevel}-ci səviyyə` : ''}{preview.full ? ' · klan doludur' : ''}</p>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && submit()} maxLength={12} placeholder="Dəvət kodu" aria-label="Dəvət kodu" className="input flex-1 min-w-[180px] font-mono tracking-widest" />
        <button onClick={submit} disabled={busy || !code.trim()} className="btn btn-primary w-full sm:w-auto">{busy && <Loader2 className="animate-spin" />} Qoşul</button>
      </div>
      <p className="hint mt-2">Dəvət kodu ilə qapalı klanlara da dərhal qoşulursunuz.</p>
    </div>
  );
}
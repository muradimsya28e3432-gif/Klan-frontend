import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, Loader2 } from 'lucide-react';
import { joinByCode } from '../redux/clanProfileSlice';
import { showToast } from '../redux/uiSlice';

// Dəvət kodu ilə qoşulma. /klans?invite=KOD linkindən gələndə kod avtomatik yazılır
export default function JoinClanByCode() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const [code, setCode] = useState((params.get('invite') || '').toUpperCase());
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const c = code.trim();
    if (c.length < 4) { dispatch(showToast({ type: 'error', text: 'Dəvət kodunu düzgün yazın' })); return; }
    setBusy(true);
    const r = await dispatch(joinByCode(c));
    setBusy(false);
    if (joinByCode.fulfilled.match(r)) {
      setCode('');
      if (params.has('invite')) { params.delete('invite'); setParams(params, { replace: true }); }
    }
  };

  return (
    <div className="card mb-5">
      <h3 className="title-card inline-flex items-center gap-2 mb-3"><KeyRound size={20} className="text-warn" /> Dəvət kodu ilə qoşul</h3>
      <div className="flex flex-wrap gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && submit()} maxLength={20} placeholder="Dəvət kodu" className="input flex-1 min-w-[180px] font-mono tracking-widest" />
        <button onClick={submit} disabled={busy || !code.trim()} className="btn btn-primary w-full sm:w-auto">{busy && <Loader2 className="animate-spin" />} Qoşul</button>
      </div>
      <p className="hint mt-2">Açıq klanda dərhal qoşulursunuz, qapalı klanda rəhbərə istək gedir.</p>
    </div>
  );
}
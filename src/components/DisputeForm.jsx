import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Send, Loader2 } from 'lucide-react';
import { fileDispute } from '../redux/battlesSlice';
import { showToast } from '../redux/uiSlice';

// Döyüş nəticəsinə etiraz: səbəb (məcburi) + sübut (istəyə bağlı: link və ya qısa izah)
export default function DisputeForm({ battleId }) {
  const dispatch = useDispatch();
  const [reason, setReason] = useState('');
  const [evidence, setEvidence] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const r = reason.trim();
    if (r.length < 10) { dispatch(showToast({ type: 'error', text: 'Səbəbi ən az 10 simvolla izah edin' })); return; }
    setBusy(true);
    const res = await dispatch(fileDispute({ id: battleId, reason: r, evidence: evidence.trim() }));
    setBusy(false);
    if (fileDispute.fulfilled.match(res)) { setReason(''); setEvidence(''); }
  };

  return (
    <div className="space-y-3">
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="Nəticənin niyə səhv olduğunu izah edin..." className="input !h-28 py-3 resize-none" />
      <input value={evidence} onChange={(e) => setEvidence(e.target.value)} maxLength={300} placeholder="Sübut (link və ya qısa qeyd, istəyə bağlı)" className="input" />
      <div className="flex items-center justify-between gap-3">
        <span className="hint">{reason.length}/500</span>
        <button onClick={submit} disabled={busy || !reason.trim()} className="btn btn-danger">
          {busy ? <Loader2 className="animate-spin" /> : <Send />} Etiraz göndər
        </button>
      </div>
      <p className="hint">Etiraz admin tərəfindən yoxlanılır. Əsassız etirazlar nəzərə alınmır.</p>
    </div>
  );
}
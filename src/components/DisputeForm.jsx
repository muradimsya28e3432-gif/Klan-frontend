import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Send, Loader2 } from 'lucide-react';
import { fileDispute } from '../redux/battlesSlice';
import { showToast } from '../redux/uiSlice';
import { DISPUTE_REASONS } from '../utils/battle';
import { isUrl } from '../utils/clan';

// Döyüş nəticəsinə etiraz (PDF §4, §9): səbəb (məcburi) + izah + sübut linki (https, istəyə bağlı)
export default function DisputeForm({ battleId }) {
  const dispatch = useDispatch();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [evidenceUrl, setEvidence] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!reason) { dispatch(showToast({ type: 'error', text: 'Etirazın səbəbini seçin' })); return; }
    if (evidenceUrl.trim() && !isUrl(evidenceUrl.trim())) { dispatch(showToast({ type: 'error', text: 'Sübut linki https:// ilə başlamalıdır' })); return; }
    setBusy(true);
    await dispatch(fileDispute({ id: battleId, reason, note: note.trim(), evidenceUrl: evidenceUrl.trim() }));
    setBusy(false);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {DISPUTE_REASONS.map(([k, l]) => (
          <button key={k} onClick={() => setReason(k)} className={`row-item !py-2.5 text-[13px] text-left ${reason === k ? '!border-danger text-white' : 'text-tx2'}`}>{l}</button>
        ))}
      </div>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Nəticənin niyə səhv olduğunu izah edin..." className="input !h-24 py-3 resize-none" />
      <input value={evidenceUrl} onChange={(e) => setEvidence(e.target.value)} maxLength={300} placeholder="Sübut linki: şəkil / video (https://..., istəyə bağlı)" className="input" />
      <div className="flex items-center justify-between gap-3">
        <span className="hint">{note.length}/500</span>
        <button onClick={submit} disabled={busy || !reason} className="btn btn-danger">{busy ? <Loader2 className="animate-spin" /> : <Send />} Etiraz göndər</button>
      </div>
      <p className="hint">Etiraz olunan nəticəni moderator yoxlayır. Qərara qədər mükafatlar, reytinq və XP verilmir.</p>
    </div>
  );
}
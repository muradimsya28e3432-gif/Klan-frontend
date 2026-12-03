import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Flag, Loader2 } from 'lucide-react';
import { closeModal } from '../redux/uiSlice';
import { apiAction } from '../utils/apiAction';

const REASONS = [
  ['spam', 'Spam'], ['abuse', 'Təhqir'], ['harassment', 'Təqib / hədə'], ['inappropriate', 'Uyğunsuz məzmun'],
  ['fake', 'Saxta hesab'], ['cheating', 'Fırıldaq / xal manipulyasiyası'], ['other', 'Digər'],
];
const MESSAGE_REASONS = ['spam', 'abuse', 'harassment', 'inappropriate', 'other'];
const TITLES = { user: 'İstifadəçini şikayət et', clan: 'Klanı şikayət et', post: 'Paylaşımı şikayət et', comment: 'Şərhi şikayət et', message: 'Mesajı şikayət et' };

// PDF §5, §9: istifadəçi, mesaj, klan, paylaşım və şərh şikayəti. props: { targetType, targetId, label }
export default function ReportModal() {
  const dispatch = useDispatch();
  const { targetType, targetId, label } = useSelector((s) => s.ui.modalProps) || {};
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const reasons = targetType === 'message' ? REASONS.filter(([k]) => MESSAGE_REASONS.includes(k)) : REASONS;

  const submit = async () => {
    if (!reason) return;
    setBusy(true);
    const body = { reason, ...(note.trim() ? { note: note.trim() } : {}) };
    const r = targetType === 'message'
      ? await apiAction(dispatch, `/chat/messages/${targetId}/report`, { method: 'POST', body }, 'Şikayət göndərildi. Moderator baxacaq')
      : await apiAction(dispatch, '/reports', { method: 'POST', body: { targetType, targetId, ...body } }, 'Şikayət göndərildi. Moderator baxacaq');
    setBusy(false);
    if (r.ok) dispatch(closeModal());
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="card modal-card max-w-[460px] w-full !p-6" style={{ borderColor: 'rgba(255,69,102,.45)' }}>
        <h3 className="title-card inline-flex items-center gap-2 mb-1 text-danger"><Flag size={20} /> {TITLES[targetType] || 'Şikayət'}</h3>
        {label && <p className="text-[13px] text-tx3 mb-4 break-words line-clamp-2">{label}</p>}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {reasons.map(([k, l]) => (
            <button key={k} onClick={() => setReason(k)} className={`row-item !py-2.5 text-[13px] text-left ${reason === k ? '!border-danger text-white' : 'text-tx2'}`}>{l}</button>
          ))}
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Əlavə izah (istəyə bağlı)" className="input !h-24 py-3 resize-none mb-2" />
        <p className="hint mb-5">Şikayətiniz anonimdir. Nəticə barədə bildiriş alacaqsınız. Əsassız şikayətlər hesabınıza təsir edə bilər.</p>
        <div className="flex gap-3">
          <button onClick={() => dispatch(closeModal())} className="btn btn-secondary w-full">Ləğv et</button>
          <button onClick={submit} disabled={busy || !reason} className="btn btn-danger w-full">{busy && <Loader2 className="animate-spin" />} Göndər</button>
        </div>
      </div>
    </div>
  );
}
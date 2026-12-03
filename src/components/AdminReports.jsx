import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Flag } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { fmtDate } from '../utils/money';
import Empty from './Empty';

const TYPE = { user: 'İstifadəçi', clan: 'Klan', post: 'Paylaşım', comment: 'Şərh' };
const REASON = { spam: 'Spam', abuse: 'Təhqir', harassment: 'Təqib', inappropriate: 'Uyğunsuz', fake: 'Saxta hesab', cheating: 'Fırıldaq', other: 'Digər' };

function ContentReport({ r, onDone }) {
  const dispatch = useDispatch();
  const [action, setAction] = useState('none');
  const [hours, setHours] = useState(24);
  const [note, setNote] = useState('');
  const resolve = async (dismiss) => {
    const res = await apiAction(dispatch, `/admin/content-reports/${r.id}/resolve`, { method: 'POST', body: { action: dismiss ? 'none' : action, ...(dismiss ? { dismiss: true } : {}), ...(['mute', 'suspend'].includes(action) ? { durationHours: Number(hours) } : {}), ...(note.trim() ? { note: note.trim() } : {}) } }, dismiss ? 'Şikayət rədd edildi' : 'Qərar verildi');
    if (res.ok) onDone();
  };
  const snap = r.snapshot || {};
  return (
    <div className="card !p-4 space-y-2">
      <div className="flex flex-wrap justify-between gap-2 text-[13px]">
        <span><span className="badge badge-neutral">{TYPE[r.targetType]}</span> <strong className="text-warn">{REASON[r.reason]}</strong> · {r.reporter ? r.reporter.username : '—'} · {fmtDate(r.createdAt)}</span>
        {r.targetUser && <span className="text-tx2">Sahibi: <strong>{r.targetUser.username}</strong> ({r.targetUser.warnings} xəbərdarlıq{r.targetUser.isBanned ? ', bloklu' : ''})</span>}
      </div>
      <p className="row-item !py-2 text-[13px] whitespace-pre-wrap break-words">{snap.text || snap.username || snap.name || '—'}{snap.bio ? ` — ${snap.bio}` : ''}{snap.description ? ` — ${snap.description}` : ''}</p>
      {r.note && <p className="text-[12px] text-tx3">Şikayətçinin qeydi: {r.note}</p>}
      {r.status === 'open' ? (
        <div className="flex flex-wrap gap-2">
          <select value={action} onChange={(e) => setAction(e.target.value)} className="input !h-9 !w-auto !text-[13px]">
            <option value="none">Tədbirsiz bağla</option><option value="warn">Xəbərdarlıq</option><option value="mute">Susdur</option><option value="suspend">Dayandır</option><option value="ban">Blokla (admin)</option>
            {['post', 'comment'].includes(r.targetType) && <option value="delete">Məzmunu sil</option>}
          </select>
          {['mute', 'suspend'].includes(action) && <select value={hours} onChange={(e) => setHours(e.target.value)} className="input !h-9 !w-auto !text-[13px]">{[1, 24, 72, 168].map((h) => <option key={h} value={h}>{h < 24 ? `${h} saat` : `${h / 24} gün`}</option>)}</select>}
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Qeyd" className="input !h-9 flex-1 min-w-[140px] !text-[13px]" />
          <button onClick={() => resolve(false)} className="btn btn-primary btn-sm">Qərar</button>
          <button onClick={() => resolve(true)} className="btn btn-secondary btn-sm">Əsassızdır</button>
        </div>
      ) : <p className="text-[12px] text-tx3">{r.status === 'dismissed' ? 'Rədd edilib' : `Tədbir: ${r.action}`} · {r.reviewedBy ? r.reviewedBy.username : ''} {r.adminNote ? `· ${r.adminNote}` : ''}</p>}
    </div>
  );
}

function MessageReport({ r, onDone }) {
  const dispatch = useDispatch();
  const [note, setNote] = useState('');
  const [del, setDel] = useState(true);
  const [sanction, setSanction] = useState('');
  const resolve = async (action) => {
    const res = await apiAction(dispatch, `/admin/reports/${r._id}/resolve`, { method: 'POST', body: { action, ...(note.trim() ? { note: note.trim() } : {}), ...(action === 'resolved' ? { deleteMessage: del, ...(sanction ? { sanction, durationHours: 24 } : {}) } : {}) } }, 'Qərar verildi');
    if (res.ok) onDone();
  };
  return (
    <div className="card !p-4 space-y-2">
      <p className="text-[13px]"><strong className="text-warn">{REASON[r.reason]}</strong> · {r.reporter ? r.reporter.username : '—'} → <strong>{r.reportedUser ? r.reportedUser.username : '—'}</strong> · {fmtDate(r.createdAt)}</p>
      <p className="row-item !py-2 text-[13px] break-words">{r.snapshot ? `${r.snapshot.senderName}: ${r.snapshot.text}` : '—'} <span className="text-tx3">({r.snapshot && r.snapshot.type})</span></p>
      {r.status === 'open' && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[13px] inline-flex items-center gap-1.5"><input type="checkbox" checked={del} onChange={(e) => setDel(e.target.checked)} /> Mesajı sil</label>
          <select value={sanction} onChange={(e) => setSanction(e.target.value)} className="input !h-9 !w-auto !text-[13px]"><option value="">Tədbirsiz</option><option value="warn">Xəbərdarlıq</option><option value="mute">24 saat susdur</option><option value="suspend">24 saat dayandır</option></select>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Qeyd" className="input !h-9 flex-1 min-w-[140px] !text-[13px]" />
          <button onClick={() => resolve('resolved')} className="btn btn-primary btn-sm">Qərar</button>
          <button onClick={() => resolve('dismissed')} className="btn btn-secondary btn-sm">Əsassızdır</button>
        </div>
      )}
    </div>
  );
}

// Şikayətlər (PDF §9): istifadəçi, mesaj, klan, paylaşım və şərh
export default function AdminReports() {
  const [kind, setKind] = useState('content');
  const [status, setStatus] = useState('open');
  const content = useApi(kind === 'content' ? `/admin/content-reports?status=${status}&limit=50` : null);
  const messages = useApi(kind === 'messages' ? `/admin/reports?status=${status === 'all' ? '' : status}&limit=50` : null);
  const list = kind === 'content' ? (content.data && content.data.items) || [] : messages.data || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[['content', 'İstifadəçi / klan / paylaşım / şərh'], ['messages', 'Mesajlar']].map(([k, l]) => <button key={k} onClick={() => setKind(k)} className={`pill ${kind === k ? 'pill-on' : ''}`}>{l}</button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {[['open', 'Açıq'], ['resolved', 'Həll olunmuş'], ['dismissed', 'Rədd edilmiş']].map(([k, l]) => <button key={k} onClick={() => setStatus(k)} className={`pill !h-9 !text-[13px] ${status === k ? 'pill-on' : ''}`}>{l}</button>)}
      </div>
      {(content.loading || messages.loading) ? <Empty loading /> : list.length === 0 ? <Empty Icon={Flag} title="Şikayət yoxdur" /> : (
        <div className="space-y-3">
          {kind === 'content' ? list.map((r) => <ContentReport key={r.id} r={r} onDone={content.reload} />) : list.map((r) => <MessageReport key={r._id} r={r} onDone={messages.reload} />)}
        </div>
      )}
    </div>
  );
}
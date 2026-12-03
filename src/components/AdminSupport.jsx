import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { ArrowLeft, Send, LifeBuoy } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { azn, fmtDate } from '../utils/money';
import Empty from './Empty';

const STATUS = { open: ['Açıq', 'badge-warn'], answered: ['Cavablandı', 'badge-ok'], resolved: ['Həll olundu', 'badge-ok'], closed: ['Bağlandı', 'badge-neutral'] };

function Ticket({ id, onBack }) {
  const dispatch = useDispatch();
  const { data: t, reload } = useApi(`/admin/support/${id}`);
  const [text, setText] = useState('');
  if (!t) return <Empty loading />;
  const reply = async (status) => {
    const r = await apiAction(dispatch, `/admin/support/${id}/reply`, { method: 'POST', body: { ...(text.trim() ? { text: text.trim() } : {}), ...(status ? { status } : {}) } }, 'Göndərildi');
    if (r.ok) { setText(''); reload(); }
  };
  return (
    <div className="card space-y-3">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-[14px] text-tx2 hover:text-white"><ArrowLeft size={16} /> Siyahı</button>
      <p className="title-card">{t.subject} <span className={`badge ${(STATUS[t.status] || [])[1]}`}>{(STATUS[t.status] || [t.status])[0]}</span></p>
      <p className="text-[12px] text-tx3">{t.user && t.user.username} · {t.category}{t.refType ? ` · ${t.refType} ${t.refId}` : ''}</p>
      {t.ref && <pre className="row-item text-[11px] overflow-x-auto max-h-[200px]">{JSON.stringify({ ...t.ref, ...(t.ref.amount != null ? { amountAzn: azn(t.ref.amount) } : {}) }, null, 2)}</pre>}
      <div className="space-y-2 max-h-[380px] overflow-y-auto">
        {t.messages.map((m) => (
          <div key={m.id} className={`rounded-xl px-3 py-2 ${m.staff ? 'bg-violet/15 border border-violet/40' : 'bg-card2 border border-line'}`}>
            <p className="text-[11px] text-tx3">{m.staff ? `Dəstək (${m.author.username || ''})` : 'İstifadəçi'} · {fmtDate(m.at)}</p>
            <p className="text-[13px] whitespace-pre-wrap">{m.text}</p>
          </div>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Cavab..." className="input !h-24 py-3 resize-none" />
      <div className="flex flex-wrap gap-2">
        <button onClick={() => reply('answered')} disabled={!text.trim()} className="btn btn-primary btn-sm"><Send /> Cavab ver</button>
        <button onClick={() => reply('resolved')} className="btn btn-green btn-sm">Həll olundu</button>
        <button onClick={() => reply('closed')} className="btn btn-secondary btn-sm">Bağla</button>
      </div>
    </div>
  );
}

// Dəstək müraciətləri və hadisə tarixçəsi (PDF §9)
export default function AdminSupport() {
  const [status, setStatus] = useState('open');
  const [open, setOpen] = useState(null);
  const { data, loading, reload } = useApi(`/admin/support?status=${status}&limit=50`);
  if (open) return <Ticket id={open} onBack={() => { setOpen(null); reload(); }} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{[['open', 'Açıq'], ['answered', 'Cavablandı'], ['resolved', 'Həll olunub'], ['all', 'Hamısı']].map(([k, l]) => <button key={k} onClick={() => setStatus(k)} className={`pill !h-9 !text-[13px] ${status === k ? 'pill-on' : ''}`}>{l}</button>)}</div>
      {loading && !data ? <Empty loading /> : !data || data.items.length === 0 ? <Empty Icon={LifeBuoy} title="Müraciət yoxdur" /> : data.items.map((t) => (
        <button key={t.id} onClick={() => setOpen(t.id)} className="card card-hover !p-4 w-full text-left flex flex-wrap justify-between gap-2">
          <span><strong>{t.subject}</strong> <span className="text-[12px] text-tx3">· {t.user && t.user.username} · {t.category} · {fmtDate(t.lastMessageAt)}</span></span>
          <span className={`badge ${(STATUS[t.status] || [])[1]}`}>{(STATUS[t.status] || [t.status])[0]}</span>
        </button>
      ))}
    </div>
  );
}
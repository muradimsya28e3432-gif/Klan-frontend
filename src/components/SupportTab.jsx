import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { LifeBuoy, Plus, Send, Loader2, X, ArrowLeft } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { fmtDate } from '../utils/money';
import Empty from './Empty';

const CATS = [['transaction', 'Əməliyyat'], ['payment', 'Balans artırma'], ['payout', 'Pul çıxarma'], ['account', 'Hesab'], ['battle', 'Döyüş'], ['report', 'Şikayət'], ['other', 'Digər']];
const REF = [['', 'Yoxdur'], ['transaction', 'Əməliyyat ID'], ['payout', 'Çıxarış ID'], ['order', 'Ödəniş sifarişi ID'], ['duel', 'Döyüş ID']];
const STATUS = { open: ['Açıq', 'badge-warn'], answered: ['Cavablandı', 'badge-ok'], resolved: ['Həll olundu', 'badge-ok'], closed: ['Bağlandı', 'badge-neutral'] };

function NewTicket({ onDone, initialCat }) {
  const dispatch = useDispatch();
  const [f, setF] = useState({ category: initialCat || 'other', subject: '', message: '', refType: '', refId: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async () => {
    if (f.refType && !/^[a-f\d]{24}$/i.test(f.refId.trim())) { dispatch({ type: 'ui/showToast', payload: { type: 'error', text: 'ID 24 simvoldan ibarətdir (tarixçədə ID-ni kopyalayın)' } }); return; }
    setBusy(true);
    const r = await apiAction(dispatch, '/support', { method: 'POST', body: { category: f.category, subject: f.subject.trim(), message: f.message.trim(), ...(f.refType ? { refType: f.refType, refId: f.refId.trim() } : {}) } }, 'Müraciət göndərildi');
    setBusy(false);
    if (r.ok) onDone(r.data.id);
  };
  return (
    <div className="card space-y-3">
      <h3 className="title-card">Yeni müraciət</h3>
      <div className="flex flex-wrap gap-2">{CATS.map(([k, l]) => <button key={k} onClick={() => setF((x) => ({ ...x, category: k }))} className={`pill !h-9 !text-[13px] ${f.category === k ? 'pill-on' : ''}`}>{l}</button>)}</div>
      <input value={f.subject} onChange={set('subject')} maxLength={120} placeholder="Mövzu" className="input" />
      <textarea value={f.message} onChange={set('message')} maxLength={2000} placeholder="Problemi ətraflı yazın" className="input !h-32 py-3 resize-none" />
      <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-2">
        <select value={f.refType} onChange={set('refType')} className="input" aria-label="Əlaqəli obyekt">{REF.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        {f.refType && <input value={f.refId} onChange={set('refId')} maxLength={24} placeholder="ID (Pul kisəsi → tarixçədən kopyalayın)" className="input font-mono" />}
      </div>
      <button onClick={submit} disabled={busy || f.subject.trim().length < 3 || !f.message.trim()} className="btn btn-primary">{busy ? <Loader2 className="animate-spin" /> : <Send />} Göndər</button>
    </div>
  );
}

function Ticket({ id, onBack }) {
  const dispatch = useDispatch();
  const { data: t, loading, reload } = useApi(`/support/${id}`);
  const [text, setText] = useState('');
  if (loading && !t) return <Empty loading />;
  if (!t) return null;
  const [label, cls] = STATUS[t.status] || [t.status, 'badge-neutral'];
  const reply = async () => { const r = await apiAction(dispatch, `/support/${id}/reply`, { method: 'POST', body: { text: text.trim() } }); if (r.ok) { setText(''); reload(); } };
  const close = async () => { const r = await apiAction(dispatch, `/support/${id}/close`, { method: 'POST' }, 'Müraciət bağlandı'); if (r.ok) reload(); };
  return (
    <div className="card space-y-4">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-[14px] text-tx2 hover:text-white"><ArrowLeft size={16} /> Müraciətlər</button>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="title-card">{t.subject}</h3><span className={`badge ${cls}`}>{label}</span></div>
      {t.refType && <p className="text-[12px] text-tx3 font-mono">Əlaqəli: {t.refType} · {t.refId}</p>}
      <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
        {t.messages.map((m) => (
          <div key={m.id} className={`rounded-xl px-3.5 py-2.5 ${m.staff ? 'bg-violet/15 border border-violet/40' : 'bg-card2 border border-line'}`}>
            <p className="text-[12px] text-tx3">{m.staff ? 'Dəstək komandası' : 'Siz'} · {fmtDate(m.at)}</p>
            <p className="text-[14px] whitespace-pre-wrap break-words">{m.text}</p>
          </div>
        ))}
      </div>
      {t.status !== 'closed' && (
        <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Cavab yazın..." className="input !h-24 py-3 resize-none" />
          <div className="flex gap-2">
            <button onClick={reply} disabled={!text.trim()} className="btn btn-primary"><Send /> Göndər</button>
            <button onClick={close} className="btn btn-secondary"><X /> Müraciəti bağla</button>
          </div>
        </>
      )}
    </div>
  );
}

// Dəstək müraciətləri (PDF §7, §9): mübahisəli əməliyyatlar daxil
export default function SupportTab() {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(null);
  const [creating, setCreating] = useState(Boolean(params.get('new')));
  const { data, loading, reload } = useApi('/support?limit=50');
  useEffect(() => { if (params.get('new')) setCreating(true); }, [params]);

  const done = (id) => { setCreating(false); setParams({}, { replace: true }); reload(); setOpen(id); };

  return (
    <div className="page-wrap max-w-[900px] flex-grow space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="icon-tile"><LifeBuoy size={28} /></div>
          <div><h2 className="title-page">Dəs<span className="text-pink">tək</span></h2><p className="text-sub mt-1">Ödəniş, çıxarış, döyüş və hesab problemləri.</p></div>
        </div>
        {!creating && !open && <button onClick={() => setCreating(true)} className="btn btn-primary"><Plus /> Yeni müraciət</button>}
      </div>

      {creating ? <NewTicket onDone={done} initialCat={params.get('new')} /> : open ? <Ticket id={open} onBack={() => { setOpen(null); reload(); }} /> : (
        loading ? <Empty loading /> : !data || data.items.length === 0 ? (
          <Empty Icon={LifeBuoy} title="Müraciət yoxdur" text="Problem yaşayırsınızsa, yeni müraciət yaradın. Əməliyyat ID-sini Pul kisəsi bölməsindən kopyalaya bilərsiniz." />
        ) : (
          <div className="space-y-2.5">
            {data.items.map((t) => {
              const [label, cls] = STATUS[t.status] || [t.status, 'badge-neutral'];
              return (
                <button key={t.id} onClick={() => setOpen(t.id)} className="card card-hover !p-4 w-full text-left flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0"><p className="text-[15px] font-bold truncate">{t.subject}</p><p className="text-[12px] text-tx3">{(CATS.find(([k]) => k === t.category) || [])[1]} · {fmtDate(t.lastMessageAt)} · {t.messageCount} mesaj</p></div>
                  <span className={`badge ${cls}`}>{label}</span>
                </button>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
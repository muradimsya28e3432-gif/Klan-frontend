import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Hourglass, Gavel, Loader2 } from 'lucide-react';
import { fetchDisputes, resolveDispute } from '../redux/adminSlice';
import { isUrl } from '../utils/clan';
import { fmtDate } from '../utils/money';

const STATUS = {
  open: ['Açıq', 'badge-warn'],
  upheld: ['Əsaslı', 'badge-ok'],
  rejected: ['Əsassız', 'badge-bad'],
};

function DisputeRow({ d, reload }) {
  const dispatch = useDispatch();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [label, cls] = STATUS[d.status] || [d.status, 'badge-neutral'];
  const id = d.id || d._id;

  const resolve = async (valid) => {
    setBusy(true);
    const r = await dispatch(resolveDispute({ id, valid, note: note.trim() }));
    setBusy(false);
    if (r.meta.requestStatus === 'fulfilled') reload();
  };

  return (
    <div className="card card-hover !p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[16px] font-bold inline-flex items-center gap-2"><Gavel size={16} className="text-danger" />
            {d.battleId ? <Link to={`/battles/${d.battleId}`} className="hover:underline">{d.battleTitle || 'Döyüş'}</Link> : (d.battleTitle || 'Döyüş')}
          </p>
          <p className="text-[12px] text-tx3">{d.user ? d.user.username : '—'} · {d.createdAt ? fmtDate(d.createdAt) : ''}</p>
        </div>
        <span className={`badge ${cls}`}>{label}</span>
      </div>

      <p className="text-[14px] text-tx whitespace-pre-wrap break-words">{d.reason}</p>
      {d.evidence && (
        <p className="text-[13px] text-tx2 break-all">
          Sübut: {isUrl(d.evidence) ? <a href={d.evidence} target="_blank" rel="noopener noreferrer" className="text-cyan hover:underline">{d.evidence}</a> : d.evidence}
        </p>
      )}

      {d.status === 'open' ? (
        <div className="flex flex-wrap gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Qərar qeydi (istəyə bağlı)" className="input !h-11 flex-1 min-w-[180px]" />
          <button disabled={busy} onClick={() => resolve(true)} className="btn btn-green">{busy && <Loader2 className="animate-spin" />} Əsaslıdır</button>
          <button disabled={busy} onClick={() => resolve(false)} className="btn btn-danger">Əsassızdır</button>
        </div>
      ) : d.note && <p className="text-[13px] text-tx3">Qərar qeydi: {d.note}</p>}
      {d.status === 'open' && <p className="hint">"Əsaslıdır" seçsəniz, xalı və qalibi "Döyüşlər" bölməsindən düzəldin.</p>}
    </div>
  );
}

export default function AdminDisputes() {
  const dispatch = useDispatch();
  const { disputes, missing } = useSelector((s) => s.admin);
  const [status, setStatus] = useState('open');

  useEffect(() => { dispatch(fetchDisputes(status)); }, [dispatch, status]);
  const reload = () => dispatch(fetchDisputes(status));

  if (missing.disputes) {
    return (
      <div className="card text-center py-12">
        <Hourglass size={56} className="mx-auto text-violet mb-4" />
        <p className="title-card">Etiraz bölməsi tezliklə aktiv olacaq</p>
        <p className="text-sub mt-1">Server tərəfi hələ hazır deyil.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-5">
        {[['open', 'Açıq'], ['upheld', 'Əsaslı'], ['rejected', 'Əsassız'], ['', 'Hamısı']].map(([v, l]) => (
          <button key={l} onClick={() => setStatus(v)} className={`pill ${status === v ? 'pill-on' : ''}`}>{l}</button>
        ))}
      </div>
      <div className="space-y-4">
        {disputes.map((d) => <DisputeRow key={`${d.id || d._id}-${d.status}`} d={d} reload={reload} />)}
        {disputes.length === 0 && <p className="text-[14px] text-tx3">Etiraz yoxdur.</p>}
      </div>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Gavel, Loader2 } from 'lucide-react';
import { fetchDisputes, resolveDispute } from '../redux/adminSlice';
import { DISPUTE_REASONS, winnerText } from '../utils/battle';
import { isUrl } from '../utils/clan';
import { azn, fmtDate } from '../utils/money';
import Empty from './Empty';

const REASON = Object.fromEntries(DISPUTE_REASONS);
const OUTCOME = { uphold: 'Nəticə saxlanıldı', override: 'Qalib dəyişdirildi', void: 'Döyüş ləğv edildi' };

// Döyüş nəticələrinə etiraz və moderator araşdırması (PDF §9). Bir döyüşə bir neçə etiraz ola bilər — qərar döyüş üzrə verilir
function DisputeRow({ d, reload }) {
  const dispatch = useDispatch();
  const [note, setNote] = useState('');
  const [winner, setWinner] = useState('');
  const [busy, setBusy] = useState(false);
  const b = d.duel;

  const resolve = async (action) => {
    if (action === 'override' && !winner) return;
    if (!window.confirm(action === 'void' ? 'Döyüş ləğv edilsin? Hədiyyələr qaytarılacaq.' : 'Qərar verilsin? Mükafatlar paylanacaq.')) return;
    setBusy(true);
    const r = await dispatch(resolveDispute({ duelId: d.duelId, action, winner, note: note.trim() }));
    setBusy(false);
    if (r.meta.requestStatus === 'fulfilled') reload();
  };

  return (
    <div className="card !p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[16px] font-bold inline-flex items-center gap-2"><Gavel size={16} className="text-danger" />
            {b ? <Link to={`/battles/${b.id}`} className="hover:underline">{b.nameA} {azn(b.scoreA)} : {azn(b.scoreB)} {b.nameB}</Link> : 'Döyüş'}
          </p>
          <p className="text-[12px] text-tx3">{d.user.username} ({d.side === 'A' && b ? b.nameA : d.side === 'B' && b ? b.nameB : '—'} tərəfi) · {fmtDate(d.createdAt)}</p>
        </div>
        <span className={`badge ${d.status === 'open' ? 'badge-warn' : 'badge-ok'}`}>{d.status === 'open' ? 'Açıq' : OUTCOME[d.outcome] || 'Baxılıb'}</span>
      </div>
      <p className="text-[14px]"><strong className="text-warn">{REASON[d.reason] || d.reason}</strong>{d.note ? ` — ${d.note}` : ''}</p>
      {d.evidenceUrl && isUrl(d.evidenceUrl) && <a href={d.evidenceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-[13px] text-cyan break-all hover:underline">Sübut: {d.evidenceUrl}</a>}
      {b && <p className="text-[13px] text-tx2">{winnerText(b)}</p>}
      {d.status === 'open' ? (
        <div className="space-y-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Qərar qeydi (iştirakçılara göndərilir)" className="input !h-10 !text-[13px]" />
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} onClick={() => resolve('uphold')} className="btn btn-green btn-sm">{busy && <Loader2 className="animate-spin" />} Nəticə düzgündür</button>
            <select value={winner} onChange={(e) => setWinner(e.target.value)} className="input !h-[38px] !w-auto !text-[13px]" aria-label="Yeni qalib">
              <option value="">Yeni qalib...</option>
              {b && <option value="A">{b.nameA}</option>}{b && <option value="B">{b.nameB}</option>}<option value="draw">Heç-heçə</option>
            </select>
            <button disabled={busy || !winner} onClick={() => resolve('override')} className="btn btn-secondary btn-sm">Qalibi dəyiş</button>
            <button disabled={busy} onClick={() => resolve('void')} className="btn btn-danger btn-sm">Ləğv et</button>
          </div>
        </div>
      ) : d.adminNote && <p className="text-[13px] text-tx3">Qərar qeydi: {d.adminNote}</p>}
    </div>
  );
}

export default function AdminDisputes() {
  const dispatch = useDispatch();
  const disputes = useSelector((s) => s.admin.disputes);
  const [status, setStatus] = useState('open');
  const reload = () => dispatch(fetchDisputes(status));
  useEffect(() => { dispatch(fetchDisputes(status)); }, [dispatch, status]);

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-5">{[['open', 'Açıq'], ['resolved', 'Baxılmış']].map(([v, l]) => <button key={v} onClick={() => setStatus(v)} className={`pill ${status === v ? 'pill-on' : ''}`}>{l}</button>)}</div>
      {disputes.length === 0 ? <Empty Icon={Gavel} title="Etiraz yoxdur" /> : <div className="space-y-4">{disputes.map((d) => <DisputeRow key={`${d.id}-${d.status}`} d={d} reload={reload} />)}</div>}
    </div>
  );
}
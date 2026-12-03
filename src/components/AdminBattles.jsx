import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Loader2, Swords } from 'lucide-react';
import { fetchAdminBattles, finishBattle } from '../redux/adminSlice';
import { FORMATS, KINDS, LIST_STATUS, STATUS, winnerText } from '../utils/battle';
import { azn, fmtDate } from '../utils/money';
import Empty from './Empty';

// Döyüşlərin idarəsi (PDF §9): dayandırma / ləğv, nəticənin dərhal yekunlaşdırılması. Etirazlar — "Etirazlar" bölməsində
function BattleRow({ b, reload }) {
  const dispatch = useDispatch();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [label, cls] = STATUS[b.status] || [b.status, 'badge-neutral'];
  const run = async (opts, q) => {
    if (q && !window.confirm(q)) return;
    setBusy(true);
    const r = await dispatch(finishBattle({ id: b.id, ...opts, reason: reason.trim() }));
    setBusy(false);
    if (r.meta.requestStatus === 'fulfilled') reload();
  };

  return (
    <div className="card !p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] text-pink font-bold">{FORMATS[b.format] || b.format}{b.tournament ? ' · turnir matçı' : ''}</p>
          <Link to={`/battles/${b.id}`} className="text-[17px] font-bold hover:underline">{b.nameA} {azn(b.scoreA)} : {azn(b.scoreB)} {b.nameB}</Link>
          <p className="text-[12px] text-tx3">{b.startedAt ? fmtDate(b.startedAt) : '—'} → {b.endsAt ? fmtDate(b.endsAt) : 'admin bitirir'}{b.review && b.review.disputes ? ` · ${b.review.disputes} etiraz` : ''}</p>
        </div>
        <span className={`badge ${cls}`}>{label}</span>
      </div>
      {winnerText(b) && <p className="text-[14px] font-semibold text-mint">{winnerText(b)}</p>}
      {['active', 'review', 'disputed', 'settling'].includes(b.status) && (
        <div className="flex flex-wrap gap-2">
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Səbəb (audit jurnalı üçün)" className="input !h-10 flex-1 min-w-[180px] !text-[13px]" />
          {b.status === 'active' && <button disabled={busy} onClick={() => run({}, 'Döyüş indi bitirilsin? Nəticə etiraz müddətinə keçəcək.')} className="btn btn-secondary btn-sm">{busy && <Loader2 className="animate-spin" />} Bitir</button>}
          {['active', 'review'].includes(b.status) && <button disabled={busy} onClick={() => run({ immediate: true }, 'Etiraz müddəti olmadan dərhal yekunlaşdırılsın?')} className="btn btn-green btn-sm">Dərhal yekunlaşdır</button>}
          <button disabled={busy} onClick={() => run({ void: true }, 'Döyüş ləğv edilsin? Bütün hədiyyələr göndərənlərə qaytarılacaq.')} className="btn btn-danger btn-sm">Ləğv et</button>
        </div>
      )}
    </div>
  );
}

export default function AdminBattles() {
  const dispatch = useDispatch();
  const battles = useSelector((s) => s.admin.battles);
  const [status, setStatus] = useState('active');
  const [kind, setKind] = useState('');
  const [loading, setLoading] = useState(false);
  const reload = () => { setLoading(true); dispatch(fetchAdminBattles({ status, kind })).finally(() => setLoading(false)); };
  useEffect(reload, [dispatch, status, kind]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">{LIST_STATUS.map(([v, l]) => <button key={v} onClick={() => setStatus(v)} className={`pill ${status === v ? 'pill-on' : ''}`}>{l}</button>)}</div>
      <div className="flex flex-wrap gap-2 mb-5">{KINDS.map(([v, l]) => <button key={l} onClick={() => setKind(v)} className={`pill !h-9 !text-[13px] ${kind === v ? 'pill-on' : ''}`}>{l}</button>)}{loading && <Loader2 className="animate-spin text-tx3" />}</div>
      {battles.length === 0 && !loading ? <Empty Icon={Swords} title="Döyüş yoxdur" /> : (
        <div className="space-y-4">{battles.map((b) => <BattleRow key={`${b.id}-${b.status}`} b={b} reload={reload} />)}</div>
      )}
    </div>
  );
}
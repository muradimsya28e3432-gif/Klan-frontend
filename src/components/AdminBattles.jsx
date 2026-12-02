import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Hourglass, Loader2 } from 'lucide-react';
import { fetchAdminBattles, confirmBattle, cancelBattle, adjustBattleScore } from '../redux/adminSlice';
import { showToast } from '../redux/uiSlice';
import { FORMATS, STATUS, winnerText } from '../utils/battle';
import { fmtDate } from '../utils/money';

const FILTERS = [['', 'Hamısı'], ['upcoming', 'Tezliklə'], ['active', 'Canlı'], ['finished', 'Bitib'], ['disputed', 'Mübahisədə']];
const err = (dispatch, text) => dispatch(showToast({ type: 'error', text }));

function BattleRow({ b, reload }) {
  const dispatch = useDispatch();
  const teams = b.teams || [];
  const [winner, setWinner] = useState(typeof b.winner === 'number' ? String(b.winner) : b.winner === 'draw' ? 'draw' : '');
  const [delta, setDelta] = useState({});
  const [busy, setBusy] = useState(false);
  const [label, cls] = STATUS[b.status] || [b.status, 'badge-neutral'];

  const run = async (action) => {
    setBusy(true);
    const r = await dispatch(action);
    setBusy(false);
    if (r.meta.requestStatus === 'fulfilled') reload();
  };

  const confirm = () => {
    if (winner === '') return err(dispatch, 'Əvvəl qalibi seçin');
    return run(confirmBattle({ id: b.id, winner: winner === 'draw' ? 'draw' : Number(winner) }));
  };
  const cancel = () => { if (window.confirm('Döyüş ləğv edilsin?')) run(cancelBattle(b.id)); };
  const adjust = async (i) => {
    const d = parseInt(delta[i], 10);
    if (!Number.isFinite(d) || d === 0) return err(dispatch, 'Xal dəyişikliyini yazın (məs: 5 və ya -3)');
    await run(adjustBattleScore({ id: b.id, team: i, delta: d }));
    return setDelta((x) => ({ ...x, [i]: '' }));
  };

  const canConfirm = b.status !== 'upcoming' && !b.confirmed;
  const canCancel = b.status !== 'finished';

  return (
    <div className="card card-hover !p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] text-pink font-bold">{FORMATS[b.format] || b.format}</p>
          <Link to={`/battles/${b.id}`} className="text-[18px] font-bold hover:underline break-words">{b.title}</Link>
          <p className="text-[12px] text-tx3 mt-0.5">{b.startsAt ? fmtDate(b.startsAt) : '—'} → {b.endsAt ? fmtDate(b.endsAt) : '—'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {b.confirmed && <span className="badge badge-ok">Təsdiqlənib</span>}
          <span className={`badge ${cls}`}>{label}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {teams.map((t, i) => (
          <div key={`${t.name}-${i}`} className="row-item space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className={`font-bold truncate ${i % 2 ? 'text-[#9b6cff]' : 'text-pink'}`}>{t.name}</span>
              <span className="text-[20px] font-extrabold">{t.score}</span>
            </div>
            <div className="flex gap-2">
              <input value={delta[i] || ''} onChange={(e) => setDelta((x) => ({ ...x, [i]: e.target.value }))} inputMode="numeric" placeholder="±xal" className="input !h-10 !text-[14px]" />
              <button disabled={busy} onClick={() => adjust(i)} className="btn btn-secondary btn-sm shrink-0">Tətbiq et</button>
            </div>
          </div>
        ))}
      </div>

      {winnerText(b) && <p className="text-[14px] font-semibold text-mint">{winnerText(b)}</p>}

      {(canConfirm || canCancel) && (
        <div className="flex flex-wrap items-center gap-2">
          {canConfirm && (
            <>
              <select value={winner} onChange={(e) => setWinner(e.target.value)} className="input !h-11 !w-auto min-w-[180px]">
                <option value="">Qalibi seçin</option>
                {teams.map((t, i) => <option key={i} value={String(i)}>{t.name}</option>)}
                <option value="draw">Bərabərlik</option>
              </select>
              <button disabled={busy} onClick={confirm} className="btn btn-green">{busy && <Loader2 className="animate-spin" />} Nəticəni təsdiqlə</button>
            </>
          )}
          {canCancel && <button disabled={busy} onClick={cancel} className="btn btn-danger">Ləğv et</button>}
        </div>
      )}
    </div>
  );
}

export default function AdminBattles() {
  const dispatch = useDispatch();
  const { battles, missing } = useSelector((s) => s.admin);
  const [status, setStatus] = useState('');

  useEffect(() => { dispatch(fetchAdminBattles(status)); }, [dispatch, status]);
  const reload = () => dispatch(fetchAdminBattles(status));

  if (missing.battles) {
    return (
      <div className="card text-center py-12">
        <Hourglass size={56} className="mx-auto text-violet mb-4" />
        <p className="title-card">Döyüş idarəsi tezliklə aktiv olacaq</p>
        <p className="text-sub mt-1">Server tərəfi hələ hazır deyil.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-5">
        {FILTERS.map(([v, l]) => (
          <button key={l} onClick={() => setStatus(v)} className={`pill ${status === v ? 'pill-on' : ''}`}>{l}</button>
        ))}
      </div>
      <div className="space-y-4">
        {battles.map((b) => <BattleRow key={`${b.id}-${b.status}-${b.confirmed}`} b={b} reload={reload} />)}
        {battles.length === 0 && <p className="text-[14px] text-tx3">Döyüş yoxdur.</p>}
      </div>
    </div>
  );
}
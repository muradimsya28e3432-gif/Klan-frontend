import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Medal, Loader2, Users, Coins, CalendarClock, SearchX, X, Trophy } from 'lucide-react';
import { fetchTournaments, fetchTournament, joinTournament, leaveTournament, closeTournament } from '../redux/tournamentsSlice';
import { azn, fmtDate } from '../utils/money';
import Empty from './Empty';

const PERIODS = [['', 'Hamısı'], ['daily', 'Gündəlik'], ['weekly', 'Həftəlik'], ['monthly', 'Aylıq'], ['season', 'Mövsümi'], ['once', 'Birdəfəlik']];
const PERIOD_LABEL = { daily: 'Gündəlik', weekly: 'Həftəlik', monthly: 'Aylıq', season: 'Mövsümi', once: 'Birdəfəlik' };
const STATUS = { registration: ['Qeydiyyat', 'badge-warn'], running: ['Davam edir', 'badge-ok'], finished: ['Bitib', 'badge-neutral'], cancelled: ['Ləğv edilib', 'badge-bad'] };
const STATES = [['registration', 'Qeydiyyat'], ['running', 'Davam edir'], ['finished', 'Bitib']];

// Olimpiya cədvəli: raundlar sütun-sütun
function Bracket({ t }) {
  const rounds = [];
  for (let r = 1; r <= t.rounds; r += 1) rounds.push(t.matches.filter((m) => m.round === r));
  const name = (i) => (i == null ? '—' : t.participants[i] ? t.participants[i].name : '—');
  if (!rounds.length) return <p className="text-[13px] text-tx3">Cədvəl turnir başlayanda (püşkdən sonra) görünəcək.</p>;
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {rounds.map((list, ri) => (
        <div key={ri} className="min-w-[190px] space-y-2">
          <p className="text-[12px] font-bold text-tx3">{ri === rounds.length - 1 ? 'Final' : ri === rounds.length - 2 ? 'Yarımfinal' : `${ri + 1}-ci raund`}</p>
          {list.map((m) => (
            <div key={`${m.round}-${m.slot}`} className="row-item !p-2 text-[12px] space-y-1">
              {[m.a, m.b].map((p, k) => (
                <p key={k} className={`flex justify-between gap-2 ${m.winner != null && m.winner === p ? 'text-mint font-bold' : 'text-tx2'}`}>
                  <span className="truncate">{name(p)}</span>
                  {m.duel && <span>{k === 0 ? azn(m.duel.scoreA) : azn(m.duel.scoreB)}</span>}
                </p>
              ))}
              {m.duel && <Link to={`/battles/${m.duel.id}`} className="text-[11px] text-pink">Matça bax →</Link>}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Detail() {
  const dispatch = useDispatch();
  const { current: t, curLoading } = useSelector((s) => s.tournaments);
  if (!t) return null;
  const reg = t.viewer && t.viewer.registered;
  const [label, cls] = STATUS[t.status] || [t.status, 'badge-neutral'];
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="card card-glow modal-card max-w-[900px] w-full !p-6 max-h-[92vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[12px] text-pink font-bold">{PERIOD_LABEL[t.period] || ''} · {t.kind === 'clan' ? 'Klan turniri' : 'Fərdi turnir'} · {t.size} iştirakçı</p>
            <h3 className="title-page">{t.name}</h3>
          </div>
          <button onClick={() => dispatch(closeTournament())} aria-label="Bağla" className="p-2 text-tx3 hover:text-white"><X /></button>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <span className={`badge ${cls}`}>{label}</span>
          {t.startsAt && <span className="badge badge-neutral"><CalendarClock size={13} /> {fmtDate(t.startsAt)}</span>}
          <span className="badge badge-neutral">Matç: {t.matchMinutes} dəq</span>
          {t.minLevel > 1 && <span className="badge badge-neutral">{t.minLevel}+ səviyyə</span>}
          {curLoading && <Loader2 size={16} className="animate-spin text-tx3" />}
        </div>
        <div className="card-inner !p-4 text-[13px] text-tx2 space-y-1">
          <p><strong className="text-white">Mükafat:</strong> qaliblərə {t.prizeXp} XP + medal{t.kind === 'clan' ? ', klana kubok' : ''}.{t.prize ? ` Sabit pul fondu ${azn(t.prize.pool)}: 1-ci yer ${azn(t.prize.first)}, 2-ci yer ${azn(t.prize.second)}, yarımfinalçılar ${azn(t.prize.thirdEach)}.` : ''}</p>
          <p><strong className="text-white">Qaydalar:</strong> giriş pulsuzdur. Püşk reytinqə görə aparılır, olimpiya sistemi. Hər matç {t.matchMinutes} dəqiqəlik döyüşdür; bərabərlikdə püşkdə yuxarı olan keçir.</p>
          <p><strong className="text-white">Fondun mənbəyi:</strong> mükafat platforma tərəfindən əvvəlcədən ayrılır; iştirakçıların pulu ilə formalaşmır.</p>
        </div>
        {t.status === 'registration' && (
          reg ? <button onClick={() => dispatch(leaveTournament(t.id))} className="btn btn-secondary w-full">Qeydiyyatdan çıx</button>
            : <button disabled={t.participantCount >= t.size} onClick={() => dispatch(joinTournament(t.id))} className="btn btn-primary w-full">{t.participantCount >= t.size ? 'Yer qalmayıb' : t.kind === 'clan' ? 'Klanımı yaz (lider / köməkçi)' : 'Turnirə yazıl'}</button>
        )}
        {t.winner && <p className="text-[15px] text-mint font-bold inline-flex items-center gap-2"><Trophy size={18} className="text-warn" /> Çempion: {t.winner.name}{t.runnerUp ? ` · 2-ci yer: ${t.runnerUp.name}` : ''}</p>}
        <div>
          <h4 className="text-[15px] font-bold mb-2">İştirakçılar ({t.participantCount}/{t.size})</h4>
          <div className="flex flex-wrap gap-1.5">
            {t.participants.length === 0 ? <span className="text-[13px] text-tx3">Hələ qeydiyyat yoxdur.</span>
              : t.participants.map((p) => <span key={p.index} className={`badge ${t.viewer && t.viewer.index === p.index ? 'badge-ok' : 'badge-neutral'}`}>{p.seed ? `#${p.seed} ` : ''}{p.name} · {p.rating}</span>)}
          </div>
        </div>
        <div><h4 className="text-[15px] font-bold mb-2">Cədvəl</h4><Bracket t={t} /></div>
      </div>
    </div>
  );
}

export default function TournamentsTab() {
  const dispatch = useDispatch();
  const { list, loading, current } = useSelector((s) => s.tournaments);
  const [period, setPeriod] = useState('');
  const [status, setStatus] = useState('registration');

  useEffect(() => { dispatch(fetchTournaments({ period, status })); }, [dispatch, period, status]);

  return (
    <div className="page-wrap max-w-[1100px] flex-grow">
      <div className="flex items-center gap-4 mb-6">
        <div className="icon-tile"><Medal size={28} /></div>
        <div>
          <h2 className="title-page">Tur<span className="text-pink">nirlər</span></h2>
          <p className="text-sub mt-1">Gündəlik, həftəlik, aylıq və mövsümi çempionatlar. Giriş pulsuzdur.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        {PERIODS.map(([v, l]) => <button key={l} onClick={() => setPeriod(v)} className={`pill !h-9 !text-[13px] ${period === v ? 'pill-on' : ''}`}>{l}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {STATES.map(([v, l]) => <button key={v} onClick={() => setStatus(v)} className={`pill !h-9 !text-[13px] ${status === v ? 'pill-on' : ''}`}>{l}</button>)}
        {loading && <Loader2 size={18} className="animate-spin text-tx3" />}
      </div>

      {!loading && list.length === 0 ? (
        <Empty Icon={SearchX} title="Turnir tapılmadı" text={status === 'registration' ? 'Hazırda qeydiyyatı açıq turnir yoxdur. Yeni turnirlər haqqında bildiriş alacaqsınız.' : 'Bu süzgəcə uyğun turnir yoxdur.'} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {list.map((t) => {
            const [label, cls] = STATUS[t.status] || [t.status, 'badge-neutral'];
            return (
              <button key={t.id} onClick={() => dispatch(fetchTournament(t.id))} className="card card-hover text-left">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <p className="text-[12px] text-pink font-bold uppercase tracking-wide">{PERIOD_LABEL[t.period] || ''} · {t.kind === 'clan' ? 'Klan' : 'Fərdi'}</p>
                    <p className="text-[20px] font-bold truncate">{t.name}</p>
                  </div>
                  <span className={`badge ${cls}`}>{label}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-[14px] text-tx2">
                  <span className="inline-flex items-center gap-2"><Coins size={16} className="text-warn" /> {t.prize ? <strong className="text-mint">{azn(t.prize.pool)}</strong> : `${t.prizeXp} XP + medal`}</span>
                  <span className="inline-flex items-center gap-2"><Users size={16} className="text-cyan" /> {t.participantCount} / {t.size}</span>
                  {t.startsAt && <span className="inline-flex items-center gap-2 col-span-2"><CalendarClock size={16} className="text-pink" /> {t.status === 'registration' ? 'Başlayır' : 'Başlayıb'}: {fmtDate(t.startsAt)}</span>}
                  {t.status === 'running' && <span className="col-span-2">{t.currentRound} / {t.rounds} raund</span>}
                  {t.winner && <span className="col-span-2 text-mint font-semibold">Çempion: {t.winner.name}</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}
      {current && <Detail />}
    </div>
  );
}
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Swords, Plus, Loader2, SearchX, Users, Clock, X } from 'lucide-react';
import { fetchBattles, fetchMyBattles, respondChallenge } from '../redux/battlesSlice';
import { openModal } from '../redux/uiSlice';
import { FORMATS, KINDS, LIST_STATUS, STATUS, winnerText } from '../utils/battle';
import { azn, fmtDate } from '../utils/money';
import Countdown from './Countdown';
import Empty from './Empty';

function BattleCard({ b, mine }) {
  const dispatch = useDispatch();
  const [label, cls] = STATUS[b.status] || [b.status, 'badge-neutral'];
  return (
    <div className={`card card-hover ${mine ? 'card-glow' : ''}`}>
      <Link to={`/battles/${b.id}`} className="block">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <p className="text-[12px] text-pink font-bold">{FORMATS[b.format] || b.format}{b.tournament ? ` · Turnir, ${b.round}-ci raund` : ''}</p>
            <p className="text-[18px] font-bold flex flex-wrap items-center gap-x-2">
              <span className="text-pink">{b.nameA}</span> <span className="text-tx3 text-[14px]">vs</span> <span className="text-[#9b6cff]">{b.nameB}</span>
            </p>
          </div>
          <span className={`badge ${cls}`}>{label}</span>
        </div>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-[20px] font-extrabold text-white">{azn(b.scoreA)}</span>
          <div className="flex-1 h-2 rounded-full bg-field overflow-hidden flex">
            <span className="bg-pink" style={{ width: `${b.pool ? (b.scoreA / b.pool) * 100 : 50}%` }} />
            <span className="bg-violet flex-1" />
          </div>
          <span className="text-[20px] font-extrabold text-white">{azn(b.scoreB)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-tx2">
          {b.status === 'active' && b.endsAt && <Countdown to={b.endsAt} label="Qalan:" />}
          {b.status === 'pending' && b.expiresAt && <Countdown to={b.expiresAt} label="Cavab üçün:" />}
          {['review', 'disputed'].includes(b.status) && b.review && b.review.until && <Countdown to={b.review.until} label="Etiraz müddəti:" />}
          {winnerText(b) && <span className="text-mint font-semibold">{winnerText(b)}</span>}
          {b.finishedAt && <span className="text-tx3">{fmtDate(b.finishedAt)}</span>}
          {b.durationMin && b.status === 'pending' && <span className="inline-flex items-center gap-1"><Clock size={14} /> {b.durationMin} dəq</span>}
        </div>
      </Link>
      {b.status === 'pending' && mine && (
        <button onClick={() => dispatch(respondChallenge({ id: b.id, action: 'cancel' }))} className="btn btn-secondary btn-sm w-full mt-3"><X /> Çağırışı geri götür</button>
      )}
    </div>
  );
}

export default function BattlesList() {
  const dispatch = useDispatch();
  const { list, loading, mine } = useSelector((s) => s.battles);
  const [view, setView] = useState('mine');
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('active');

  useEffect(() => { dispatch(fetchMyBattles()); }, [dispatch]);
  useEffect(() => { if (view === 'all') dispatch(fetchBattles({ kind, status })); }, [dispatch, view, kind, status]);

  const myAll = [...(mine.current || []), ...(mine.recent || [])];

  return (
    <div className="page-wrap max-w-[1100px] flex-grow">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="icon-tile"><Swords size={28} /></div>
          <div>
            <h2 className="title-page">Döyüş<span className="text-pink">lər</span></h2>
            <p className="text-sub mt-1">1 vs 1, 2 vs 2, 5 vs 5, klan və şəhərlərarası yarışlar.</p>
          </div>
        </div>
        <button onClick={() => dispatch(openModal('challenge'))} className="btn btn-primary"><Plus /> Döyüşə çağır</button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={() => setView('mine')} className={`pill ${view === 'mine' ? 'pill-on' : ''}`}><Users size={14} className="inline mr-1.5 -mt-0.5" />Mənim döyüşlərim</button>
        <button onClick={() => setView('all')} className={`pill ${view === 'all' ? 'pill-on' : ''}`}>Bütün döyüşlər</button>
      </div>

      {view === 'all' && (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {KINDS.map(([v, l]) => <button key={l} onClick={() => setKind(v)} className={`pill !h-9 !text-[13px] ${kind === v ? 'pill-on' : ''}`}>{l}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {LIST_STATUS.map(([v, l]) => <button key={v} onClick={() => setStatus(v)} className={`pill !h-9 !text-[13px] ${status === v ? 'pill-on' : ''}`}>{l}</button>)}
            {loading && <Loader2 size={18} className="animate-spin text-tx3" />}
          </div>
        </>
      )}

      {view === 'mine' ? (
        myAll.length === 0 ? (
          <Empty Icon={Swords} title="Hələ döyüşünüz yoxdur" text="Axtarışdan oyunçu tapıb və ya klan profilindən döyüşə çağırın. Gələn çağırışlar ekranın aşağısında görünür."
            action={<button onClick={() => dispatch(openModal('challenge'))} className="btn btn-primary"><Plus /> Döyüşə çağır</button>} />
        ) : (
          <div className="space-y-6">
            {(mine.current || []).length > 0 && (
              <section>
                <h3 className="title-section mb-3">Gedən və gözləyən</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{mine.current.map((b) => <BattleCard key={b.id} b={b} mine />)}</div>
              </section>
            )}
            {(mine.recent || []).length > 0 && (
              <section>
                <h3 className="title-section mb-3">Son nəticələr</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{mine.recent.map((b) => <BattleCard key={b.id} b={b} />)}</div>
              </section>
            )}
          </div>
        )
      ) : !loading && list.length === 0 ? (
        <Empty Icon={SearchX} title="Döyüş tapılmadı" text="Bu süzgəcə uyğun döyüş yoxdur. Başqa status və ya format seçin." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{list.map((b) => <BattleCard key={b.id} b={b} />)}</div>
      )}
    </div>
  );
}
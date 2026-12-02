import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Swords, Plus, Hourglass, Loader2, SearchX, Users, CalendarClock } from 'lucide-react';
import { fetchBattles } from '../redux/battlesSlice';
import { openModal } from '../redux/uiSlice';
import { FORMATS, STATUS, winnerText } from '../utils/battle';
import { fmtDate } from '../utils/money';
import Countdown from './Countdown';

const FILTERS = [['all', 'Hamısı'], ...Object.entries(FORMATS)];
const STATES = [['', 'Bütün statuslar'], ['active', 'Canlı'], ['upcoming', 'Tezliklə'], ['finished', 'Bitib'], ['disputed', 'Mübahisədə']];

export default function BattlesList() {
  const dispatch = useDispatch();
  const { list, loading, missing } = useSelector((s) => s.battles);
  const [format, setFormat] = useState('all');
  const [state, setState] = useState('');

  useEffect(() => { dispatch(fetchBattles(format)); }, [dispatch, format]);

  const shown = state ? list.filter((b) => b.status === state) : list;

  return (
    <div className="page-wrap max-w-[1100px] flex-grow">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="icon-tile"><Swords size={28} /></div>
          <div>
            <h2 className="title-page">Döyüş<span className="text-pink">lər</span></h2>
            <p className="text-sub mt-1">1 vs 1, komanda, klan və şəhərlərarası yarışlar.</p>
          </div>
        </div>
        {!missing && <button onClick={() => dispatch(openModal('createBattle'))} className="btn btn-primary"><Plus /> Yeni döyüş</button>}
      </div>

      {missing ? (
        <div className="card text-center py-12">
          <Hourglass size={56} className="mx-auto text-violet mb-4" />
          <p className="title-card">Döyüşlər tezliklə aktiv olacaq</p>
          <p className="text-sub mt-1">Server tərəfi hələ hazır deyil. Bir az sonra yenidən yoxlayın.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {FILTERS.map(([v, l]) => (
              <button key={v} onClick={() => setFormat(v)} className={`pill ${format === v ? 'pill-on' : ''}`}>{l}</button>
            ))}
            {loading && <Loader2 size={18} className="animate-spin text-tx3" />}
          </div>
          <div className="flex flex-wrap gap-2 mb-6">
            {STATES.map(([v, l]) => (
              <button key={l} onClick={() => setState(v)} className={`pill !h-9 !text-[13px] ${state === v ? 'pill-on' : ''}`}>{l}</button>
            ))}
          </div>

          {!loading && shown.length === 0 ? (
            <div className="card text-center py-12">
              <SearchX size={56} className="mx-auto text-violet mb-4" />
              <p className="title-card">Döyüş tapılmadı</p>
              <p className="text-sub mt-1">İlk döyüşü siz yaradın.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {shown.map((b) => {
                const [label, cls] = STATUS[b.status] || [b.status, 'badge-neutral'];
                const teams = b.teams || [];
                return (
                  <Link key={b.id} to={`/battles/${b.id}`} className={`card card-hover block ${b.joined ? 'card-glow' : ''}`}>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="min-w-0">
                        <p className="text-[12px] text-pink font-bold">{FORMATS[b.format] || b.format}</p>
                        <p className="text-[20px] font-bold truncate">{b.title}</p>
                      </div>
                      <span className={`badge ${cls}`}>{label}</span>
                    </div>

                    {teams.length >= 2 && (
                      <p className="text-[16px] font-bold mb-3 flex flex-wrap items-center gap-x-2">
                        <span className="text-pink">{teams[0].name}</span>
                        <span className="text-mint">{teams[0].score}</span>
                        <span className="text-tx3 font-semibold">vs</span>
                        <span className="text-[#9b6cff]">{teams[1].name}</span>
                        <span className="text-mint">{teams[1].score}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-tx2">
                      <span className="inline-flex items-center gap-1.5"><Users size={15} className="text-cyan" /> {(b.stats && b.stats.participants) ?? 0} iştirakçı</span>
                      {b.status === 'upcoming' && b.startsAt && <span className="inline-flex items-center gap-1.5"><CalendarClock size={15} className="text-warn" /> Başlayır: {fmtDate(b.startsAt)}</span>}
                      {b.status === 'active' && b.endsAt && <Countdown to={b.endsAt} label="Qalan:" />}
                      {b.status === 'finished' && <span className="text-mint font-semibold">{winnerText(b)}</span>}
                      {b.joined && <span className="badge badge-ok">Qoşulmusunuz</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
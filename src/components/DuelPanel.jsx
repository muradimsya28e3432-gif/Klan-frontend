import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Send, Swords, Activity, MapPin } from 'lucide-react';
import { fetchDuel } from '../redux/duelSlice';
import { openModal } from '../redux/uiSlice';
import { azn } from '../utils/money';
import { STATUS, winnerText } from '../utils/battle';
import GiftPanel from './GiftPanel';
import FundInfo from './FundInfo';
import Countdown from './Countdown';

const SIDES = {
  A: { box: 'team-a', text: 'text-pink', btn: 'bg-pink shadow-[0_8px_24px_-8px_rgba(255,0,102,.75)]' },
  B: { box: 'team-b', text: 'text-[#9b6cff]', btn: 'bg-violet shadow-[0_8px_24px_-8px_rgba(105,37,255,.8)]' },
};
const norm = (s) => String(s || '').trim().toLocaleLowerCase('az');

function Team({ side, name, score, disabled, mine, onSend }) {
  const c = SIDES[side];
  return (
    <div className={`team ${c.box} p-5 min-h-[190px] flex flex-col items-center justify-between text-center ${mine ? 'ring-2 ring-mint' : ''}`}>
      <h3 className={`font-extrabold text-[20px] uppercase tracking-wide ${c.text}`}>{name}</h3>
      <p className="text-[26px] md:text-[30px] font-bold text-white my-3">{azn(score)}</p>
      <button disabled={disabled} onClick={() => onSend(side)} className={`btn w-full h-12 rounded-[13px] ${c.btn}`}>
        <Send /> {name} tərəfini dəstəklə
      </button>
    </div>
  );
}

// Şəhər vs şəhər (PDF §4): yalnız profilində həmin şəhər seçilmiş sakinlər öz şəhərini dəstəkləyir
export default function DuelPanel() {
  const dispatch = useDispatch();
  const { duel, loaded } = useSelector((s) => s.duel);
  const myCity = useSelector((s) => s.users.me && s.users.me.city);

  useEffect(() => { dispatch(fetchDuel()); }, [dispatch]);

  // Duel bitibsə və ya yoxdursa, yenisi başlayana qədər 15 saniyədən bir yoxla
  const active = duel && duel.status === 'active';
  useEffect(() => {
    if (active) return undefined;
    const t = setInterval(() => dispatch(fetchDuel()), 15000);
    return () => clearInterval(t);
  }, [active, dispatch]);

  const mySide = duel && myCity ? (norm(myCity) === norm(duel.nameA) ? 'A' : norm(myCity) === norm(duel.nameB) ? 'B' : null) : null;
  const send = (side) => dispatch(openModal({ name: 'giftConfirm', props: { to: 'duel', duelId: duel.id, side } }));
  const [label, cls] = duel ? STATUS[duel.status] || [duel.status, 'badge-neutral'] : [];

  return (
    <div className="card card-glow flex flex-col gap-5">
      {!duel ? (
        <div className="text-center py-12">
          <Swords className="mx-auto text-violet mb-4" size={56} />
          <p className="title-card text-tx">{loaded ? 'Hazırda aktiv şəhər dueli yoxdur' : 'Yüklənir...'}</p>
          <p className="text-[13px] text-tx3 mt-1">Yeni duel başlayanda burada görünəcək. Bu arada <Link to="/battles" className="text-pink">digər döyüşlərə</Link> baxın.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            {active ? (
              <span className="inline-flex items-center gap-2 bg-pink text-white text-[14px] md:text-[16px] font-bold px-4 py-1.5 rounded-full shadow-[0_0_22px_-4px_rgba(255,0,102,.8)]">
                <span className="live-dot w-2.5 h-2.5 rounded-full bg-white" /> Canlı · Şəhər vs şəhər <Activity size={16} />
              </span>
            ) : <span className={`badge ${cls} !h-9 !text-[14px]`}>{label}</span>}
            {active && duel.endsAt && <Countdown to={duel.endsAt} label="Qalan:" />}
          </div>

          <h2 className="text-center text-[22px] font-bold">
            🏆 <span className="text-pink">{duel.nameA}</span> <span className="text-tx3 font-semibold">vs</span> <span className="text-[#9b6cff]">{duel.nameB}</span>
          </h2>
          {winnerText(duel) && <p className="text-center text-[16px] font-bold text-mint">{winnerText(duel)}</p>}

          {active && !mySide && (
            <p className="row-item text-[13px] text-warn inline-flex items-start gap-2">
              <MapPin size={16} className="shrink-0 mt-px" />
              {myCity ? `Bu dueldə yalnız ${duel.nameA} və ${duel.nameB} sakinləri iştirak edir (sizin şəhər: ${myCity}).` : 'Şəhər duelində iştirak üçün profilinizdə şəhərinizi seçin.'}
              <Link to="/profile?tab=edit" className="text-pink font-semibold shrink-0">Profil</Link>
            </p>
          )}

          <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Team side="A" name={duel.nameA} score={duel.scoreA} mine={mySide === 'A'} disabled={!active || mySide !== 'A'} onSend={send} />
            <Team side="B" name={duel.nameB} score={duel.scoreB} mine={mySide === 'B'} disabled={!active || mySide !== 'B'} onSend={send} />
            <span className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-bg2 border border-line2 items-center justify-center font-extrabold italic text-pink shadow-[0_0_20px_-4px_rgba(255,0,102,.6)]">VS</span>
          </div>

          <FundInfo fund={duel.rules && duel.rules.fund} pool={duel.pool} />
          <div className="flex flex-wrap justify-between gap-2 text-[12px] text-tx3">
            <span>Son yenilənmə: {duel.lastScoreAt ? new Date(duel.lastScoreAt).toLocaleTimeString('az-AZ') : '—'}</span>
            <Link to={`/battles/${duel.id}`} className="text-pink font-semibold">Qaydalar və statistika →</Link>
          </div>
        </div>
      )}
      <GiftPanel />
    </div>
  );
}
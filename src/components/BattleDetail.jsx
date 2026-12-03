import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Swords, Hourglass, Loader2, Trophy, ScrollText, Gavel, Clock, History, Crown, Send, CheckCircle2 } from 'lucide-react';
import { fetchBattle, confirmResult, respondChallenge } from '../redux/battlesSlice';
import { openModal } from '../redux/uiSlice';
import { getSocket } from '../api/socket';
import { FORMATS, STATUS, winnerText } from '../utils/battle';
import { azn, fmtDate } from '../utils/money';
import Countdown from './Countdown';
import DisputeForm from './DisputeForm';
import FundInfo from './FundInfo';
import GiftPanel from './GiftPanel';
import Avatar from './Avatar';

const TEAM_CLS = { A: 'text-pink', B: 'text-[#9b6cff]' };
const BOX_CLS = { A: 'team-a', B: 'team-b' };

function Side({ b, s, onSend, canSend }) {
  const name = s === 'A' ? b.nameA : b.nameB;
  const score = s === 'A' ? b.scoreA : b.scoreB;
  const roster = s === 'A' ? b.rosterA : b.rosterB;
  const st = b.stats && b.stats[s];
  const win = b.winner === s;
  const delta = s === 'A' ? b.ratingDeltaA : b.ratingDeltaB;
  return (
    <div className={`team ${BOX_CLS[s]} p-5 space-y-3 ${win ? 'ring-2 ring-mint' : ''} ${b.viewer && b.viewer.side === s ? 'outline outline-1 outline-mint/50' : ''}`}>
      <div className="flex items-center justify-between gap-3">
        <h4 className={`font-extrabold text-[20px] truncate ${TEAM_CLS[s]}`}>{win && <Crown size={18} className="inline mr-1.5 -mt-1 text-warn" />}{name}</h4>
        <span className="text-[26px] font-extrabold text-white">{azn(score)}</span>
      </div>
      {delta != null && <p className="text-[12px] text-tx2">Reytinq: <strong className={delta >= 0 ? 'text-mint' : 'text-danger'}>{delta >= 0 ? '+' : ''}{delta}</strong></p>}
      {roster && roster.length > 0 && (
        <div className="flex flex-wrap gap-1.5">{roster.map((p) => <Link key={p.id} to={`/users/${p.id}`} className="badge badge-neutral hover:text-white">{p.username}</Link>)}</div>
      )}
      {st && (
        <div className="text-[12px] text-tx2 space-y-1.5">
          <p>{st.backers} dəstəkçi · {st.gifts} hədiyyə</p>
          {st.topContributors.length > 0 && (
            <div className="space-y-1">
              {st.topContributors.slice(0, 3).map((c, i) => (
                <Link key={c.user.id} to={`/users/${c.user.id}`} className="flex items-center gap-2 hover:text-white">
                  <span className="w-4 text-tx3">{i + 1}.</span><Avatar name={c.user.username} url={c.user.avatarUrl} size={22} /><span className="truncate flex-1">{c.user.username}</span><strong className="text-mint">{azn(c.total)}</strong>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
      {canSend && <button onClick={() => onSend(s)} className="btn btn-primary btn-sm w-full"><Send /> {name} tərəfini dəstəklə</button>}
    </div>
  );
}

export default function BattleDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current: b, curMissing } = useSelector((s) => s.battles);
  const [busy, setBusy] = useState(false);

  // ilk yükləmə + canlı otaq (backend: duel:<id> otağına "duel:update")
  useEffect(() => {
    dispatch(fetchBattle(id));
    const s = getSocket();
    const join = () => s && s.emit('duel:join', id);
    join();
    if (s) s.on('connect', join);
    return () => { if (s) s.off('connect', join); };
  }, [dispatch, id]);

  // socket gec qalarsa ehtiyat: canlı döyüşdə 20 saniyədən bir statistika yenilənir
  const live = b && String(b.id) === String(id) && ['active', 'review', 'disputed'].includes(b.status);
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => dispatch(fetchBattle(id)), 20000);
    return () => clearInterval(t);
  }, [live, id, dispatch]);

  const back = <Link to="/battles" className="inline-flex items-center gap-2 text-[14px] text-tx2 hover:text-white transition mb-5"><ArrowLeft size={16} /> Bütün döyüşlər</Link>;

  if (curMissing) {
    return (
      <div className="page-wrap max-w-[1000px] flex-grow">{back}
        <div className="card text-center py-12"><Hourglass size={56} className="mx-auto text-violet mb-4" /><p className="title-card">Döyüş tapılmadı</p><p className="text-sub mt-1">Link səhvdir və ya döyüş silinib.</p></div>
      </div>
    );
  }
  if (!b || String(b.id) !== String(id)) return <div className="page-wrap max-w-[1000px] flex-grow">{back}<Loader2 className="animate-spin text-tx3" /></div>;

  const [label, cls] = STATUS[b.status] || [b.status, 'badge-neutral'];
  const r = b.rules || {};
  const v = b.viewer || {};
  const active = b.status === 'active';
  const send = (side) => dispatch(openModal({ name: 'giftConfirm', props: { to: 'duel', duelId: b.id, side } }));
  const confirm = async () => { setBusy(true); await dispatch(confirmResult(b.id)); setBusy(false); };
  const h2h = b.headToHead;

  return (
    <div className="page-wrap max-w-[1000px] flex-grow space-y-5">
      <div>
        {back}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] text-pink font-bold">{FORMATS[b.format] || b.format}{b.tournament ? ` · Turnir matçı, ${b.round}-ci raund` : ''}</p>
            <h2 className="title-page">{b.nameA} <span className="text-tx3">vs</span> {b.nameB}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${cls}`}>{label}</span>
            {active && b.endsAt && <Countdown to={b.endsAt} label="Qalan:" />}
            {b.status === 'pending' && b.expiresAt && <Countdown to={b.expiresAt} label="Cavab üçün:" />}
            {b.status === 'review' && b.review && b.review.until && <Countdown to={b.review.until} label="Etiraz müddəti:" />}
          </div>
        </div>
      </div>

      {/* Canlı xal tablosu */}
      <div className="card card-glow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="title-card inline-flex items-center gap-2"><Swords size={20} className="text-pink" /> Xal tablosu</h3>
          <span className="hint inline-flex items-center gap-1.5"><Clock size={13} /> Son yenilənmə: {b.lastScoreAt ? fmtDate(b.lastScoreAt) : b.updatedAt ? fmtDate(b.updatedAt) : '—'}</span>
        </div>
        {winnerText(b) && <p className="text-center text-[17px] font-bold text-mint">{winnerText(b)}</p>}
        {b.resolution && <p className="text-center text-[13px] text-warn">Admin qərarı: {b.resolution.action === 'uphold' ? 'nəticə saxlanıldı' : b.resolution.action === 'override' ? 'qalib dəyişdirildi' : 'döyüş ləğv edildi'}{b.resolution.note ? ` — ${b.resolution.note}` : ''}</p>}
        {b.stats && (
          <div className="h-3 rounded-full bg-field overflow-hidden flex" title={`${b.stats.shareA}% / ${b.stats.shareB}%`}>
            <span className="bg-pink transition-all" style={{ width: `${b.stats.shareA}%` }} /><span className="bg-violet flex-1" />
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Side b={b} s="A" onSend={send} canSend={active} />
          <Side b={b} s="B" onSend={send} canSend={active} />
        </div>
        <FundInfo fund={r.fund} pool={b.pool} />

        {b.status === 'pending' && v.side === 'B' && (
          <div className="flex gap-2">
            <button onClick={() => dispatch(respondChallenge({ id: b.id, action: 'accept' }))} className="btn btn-green flex-1">Qəbul et</button>
            <button onClick={() => dispatch(respondChallenge({ id: b.id, action: 'decline' }))} className="btn btn-danger flex-1">Rədd et</button>
          </div>
        )}
        {v.canConfirm && (
          <button disabled={busy} onClick={confirm} className="btn btn-green w-full">{busy ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Nəticəni təsdiqləyirəm</button>
        )}
        {b.review && (b.review.confirmedA || b.review.confirmedB) && b.status === 'review' && (
          <p className="hint text-center">Təsdiqləyib: {[b.review.confirmedA && b.nameA, b.review.confirmedB && b.nameB].filter(Boolean).join(', ')}. İki tərəf təsdiqləyəndə nəticə dərhal yekunlaşır.</p>
        )}
      </div>

      {active && <div className="card"><GiftPanel title="Dəstək üçün hədiyyə seçin" /></div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card space-y-3">
          <h3 className="title-card inline-flex items-center gap-2"><ScrollText size={20} className="text-warn" /> Qaydalar</h3>
          <dl className="space-y-2.5 text-[14px]">
            {[
              ['Format', r.formatLabel], ['Kim iştirak edir', r.participation], ['Xal hesablanması', r.scoring], ['Qalibin müəyyənləşməsi', r.winnerRule],
              ['Bərabərlik', r.tieRule], ['Reytinq', r.rating], ['Mükafat', r.rewards], ['Nəticənin təsdiqi', r.review],
            ].filter(([, x]) => x).map(([k, x]) => <div key={k}><dt className="text-tx3 text-[12px]">{k}</dt><dd className="text-tx2">{x}</dd></div>)}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div><dt className="text-tx3 text-[12px]">Başlayıb</dt><dd className="text-tx2">{b.startedAt ? fmtDate(b.startedAt) : '—'}</dd></div>
              <div><dt className="text-tx3 text-[12px]">Bitir / bitib</dt><dd className="text-tx2">{b.endedAt ? fmtDate(b.endedAt) : b.endsAt ? fmtDate(b.endsAt) : 'Admin bitirir'}</dd></div>
            </div>
          </dl>
        </div>

        <div className="card space-y-4">
          <h3 className="title-card inline-flex items-center gap-2"><Trophy size={20} className="text-pink" /> Statistika</h3>
          {b.stats && (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="card-inner !p-3"><p className="text-[20px] font-extrabold">{b.stats.A.backers + b.stats.B.backers}</p><p className="text-[12px] text-tx2">Dəstəkçi</p></div>
              <div className="card-inner !p-3"><p className="text-[20px] font-extrabold">{b.stats.A.gifts + b.stats.B.gifts}</p><p className="text-[12px] text-tx2">Hədiyyə</p></div>
              <div className="card-inner !p-3"><p className="text-[20px] font-extrabold text-mint">{azn(b.stats.margin)}</p><p className="text-[12px] text-tx2">Fərq</p></div>
            </div>
          )}
          <div>
            <h4 className="text-[15px] font-bold inline-flex items-center gap-2 mb-2"><History size={16} className="text-violet" /> Əvvəlki qarşılaşmalar</h4>
            {!h2h || h2h.matches.length === 0 ? <p className="text-[13px] text-tx3">Bu tərəflər əvvəl qarşılaşmayıb.</p> : (
              <>
                <p className="text-[13px] text-tx2 mb-2">{b.nameA} <strong className="text-mint">{h2h.summary.winsA}</strong> — <strong className="text-tx3">{h2h.summary.draws}</strong> — <strong className="text-mint">{h2h.summary.winsB}</strong> {b.nameB}</p>
                <div className="space-y-2">
                  {h2h.matches.map((p) => (
                    <Link key={p.id} to={`/battles/${p.id}`} className="row-item !py-2 flex items-center justify-between gap-2 text-[13px] hover:border-line2 transition">
                      <span className="truncate">{p.nameA} {azn(p.scoreA)} : {azn(p.scoreB)} {p.nameB}</span>
                      <span className="text-mint shrink-0">{p.winnerName || 'Bərabərlik'}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Etiraz (PDF §4: nəticəyə etiraz və mübahisəyə baxılma mexanizmi) */}
      {(v.canDispute || v.myDispute || b.status === 'disputed') && (
        <div className="card">
          <h3 className="title-card inline-flex items-center gap-2 mb-3"><Gavel size={20} className="text-danger" /> Nəticəyə etiraz</h3>
          {v.myDispute && (
            <p className="text-[14px] text-tx2 mb-3">Etirazınız: <strong>{v.myDispute.status === 'open' ? 'baxılır' : 'baxılıb'}</strong>{v.myDispute.adminNote ? ` · Qeyd: ${v.myDispute.adminNote}` : ''}</p>
          )}
          {b.status === 'disputed' && !v.myDispute && <p className="text-[14px] text-warn mb-3">Bu döyüş üzrə etiraza moderator baxır. Qərara qədər mükafatlar dayandırılıb.</p>}
          {v.canDispute && !v.myDispute && <DisputeForm battleId={b.id} />}
        </div>
      )}
    </div>
  );
}
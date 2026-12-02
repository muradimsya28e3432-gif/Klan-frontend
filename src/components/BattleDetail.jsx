import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Swords, Hourglass, Loader2, Users, Trophy, ScrollText, Gavel, Clock, History, Crown } from 'lucide-react';
import { fetchBattle, joinBattle } from '../redux/battlesSlice';
import { getSocket } from '../api/socket';
import { FORMATS, TEAM_SIZE, STATUS, SCORING, winnerText } from '../utils/battle';
import { fmtDate } from '../utils/money';
import Countdown from './Countdown';
import DisputeForm from './DisputeForm';

const TEAM_CLS = ['text-pink', 'text-[#9b6cff]'];
const BOX_CLS = ['team-a', 'team-b'];

export default function BattleDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current: b, curLoading, curMissing } = useSelector((s) => s.battles);
  const meId = useSelector((s) => s.auth.user && s.auth.user.id);
  const [busy, setBusy] = useState(null);

  // ilk yükləmə + canlı otağa qoşulma (socket: battle:update)
  useEffect(() => {
    dispatch(fetchBattle(id));
    const s = getSocket();
    const join = () => s && s.emit('battle:join', id);
    join();
    if (s) s.on('connect', join);
    return () => { if (s) { s.off('connect', join); s.emit('battle:leave', id); } };
  }, [dispatch, id]);

  // socket gec qalarsa ehtiyat: canlı döyüşdə 15 saniyədən bir yenilə
  const live = b && String(b.id) === String(id) && b.status === 'active';
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => dispatch(fetchBattle(id)), 15000);
    return () => clearInterval(t);
  }, [live, id, dispatch]);

  const back = <Link to="/battles" className="inline-flex items-center gap-2 text-[14px] text-tx2 hover:text-white transition mb-5"><ArrowLeft size={16} /> Bütün döyüşlər</Link>;

  if (curMissing) {
    return (
      <div className="page-wrap max-w-[1000px] flex-grow">
        {back}
        <div className="card text-center py-12">
          <Hourglass size={56} className="mx-auto text-violet mb-4" />
          <p className="title-card">Döyüş tapılmadı</p>
          <p className="text-sub mt-1">Silinib və ya hələ mövcud deyil.</p>
        </div>
      </div>
    );
  }
  if (!b || String(b.id) !== String(id)) {
    return <div className="page-wrap max-w-[1000px] flex-grow">{back}<Loader2 className="animate-spin text-tx3" /></div>;
  }

  const [label, cls] = STATUS[b.status] || [b.status, 'badge-neutral'];
  const teams = b.teams || [];
  const size = TEAM_SIZE[b.format];
  const canJoin = !b.joined && (b.status === 'upcoming' || b.status === 'active');
  const winnerIdx = typeof b.winner === 'number' ? b.winner : null;

  const join = async (team) => { setBusy(team ?? 'x'); await dispatch(joinBattle({ id: b.id, team })); setBusy(null); };

  return (
    <div className="page-wrap max-w-[1000px] flex-grow space-y-5">
      <div>
        {back}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] text-pink font-bold">{FORMATS[b.format] || b.format}</p>
            <h2 className="title-page">{b.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${cls}`}>{label}</span>
            {b.status === 'active' && b.endsAt && <Countdown to={b.endsAt} label="Qalan:" />}
          </div>
        </div>
      </div>

      {/* Canlı xal tablosu */}
      <div className="card card-glow">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="title-card inline-flex items-center gap-2"><Swords size={20} className="text-pink" /> Xal tablosu</h3>
          <span className="hint inline-flex items-center gap-1.5"><Clock size={13} /> Son yenilənmə: {b.updatedAt ? fmtDate(b.updatedAt) : '—'}</span>
        </div>

        {(b.status === 'finished' || b.status === 'disputed') && winnerText(b) && (
          <p className="text-center text-[17px] font-bold text-mint mb-4">
            {winnerText(b)}{b.status === 'finished' && !b.confirmed ? ' (təsdiq gözləyir)' : ''}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {teams.map((t, i) => (
            <div key={`${t.name}-${i}`} className={`team ${BOX_CLS[i % 2]} p-5 ${winnerIdx === i ? 'ring-2 ring-mint' : ''}`}>
              <div className="flex items-center justify-between gap-3 mb-3">
                <h4 className={`font-extrabold text-[20px] truncate ${TEAM_CLS[i % 2]}`}>
                  {winnerIdx === i && <Crown size={18} className="inline mr-1.5 -mt-1 text-warn" />}{t.name}
                </h4>
                <span className="text-[28px] font-extrabold text-white">{t.score}</span>
              </div>

              {(t.members || []).length === 0 ? <p className="text-[13px] text-tx3">Hələ üzv yoxdur.</p> : (
                <div className="space-y-1.5">
                  {t.members.map((m) => (
                    <div key={m.id} className={`row-item !py-2 flex items-center justify-between text-[14px] ${String(m.id) === String(meId) ? '!border-mint' : ''}`}>
                      <span className="font-semibold truncate">{m.username}</span>
                      <span className="text-mint font-bold">{m.score}</span>
                    </div>
                  ))}
                </div>
              )}
              {size && <p className="hint mt-2">{(t.members || []).length} / {size} oyunçu</p>}

              {canJoin && b.format !== 'clan' && (
                <button
                  disabled={busy !== null || (size && (t.members || []).length >= size)}
                  onClick={() => join(i)}
                  className="btn btn-primary btn-sm w-full mt-4">
                  {busy === i && <Loader2 className="animate-spin" />} {t.name} tərəfinə qoşul
                </button>
              )}
              {b.joined && b.myTeam === i && <span className="badge badge-ok mt-4">Sizin tərəf</span>}
            </div>
          ))}
        </div>

        {canJoin && b.format === 'clan' && (
          <button disabled={busy !== null} onClick={() => join()} className="btn btn-primary w-full mt-4">
            {busy === 'x' && <Loader2 className="animate-spin" />} Klanımla qoşul
          </button>
        )}
      </div>

      {/* Qaydalar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card space-y-4">
          <h3 className="title-card inline-flex items-center gap-2"><ScrollText size={20} className="text-warn" /> Qaydalar</h3>
          <p className="text-[14px] text-tx whitespace-pre-wrap break-words">{b.rules || 'Qayda qeyd olunmayıb.'}</p>
          <div className="space-y-2 text-[14px]">
            <p><span className="text-tx3">Xal hesablanması:</span> <span className="text-tx2">{SCORING[b.scoring] || b.scoring || '—'}</span></p>
            <p><span className="text-tx3">Qalibin müəyyənləşməsi:</span> <span className="text-tx2">{b.winnerRule || '—'}</span></p>
            <p><span className="text-tx3">Başlayır:</span> <span className="text-tx2">{b.startsAt ? fmtDate(b.startsAt) : '—'}</span></p>
            <p><span className="text-tx3">Bitir:</span> <span className="text-tx2">{b.endsAt ? fmtDate(b.endsAt) : '—'}</span></p>
            <p><span className="text-tx3">Nəticə:</span> <span className={b.confirmed ? 'text-mint font-semibold' : 'text-warn font-semibold'}>{b.confirmed ? 'Təsdiqlənib' : 'Hələ təsdiqlənməyib'}</span></p>
          </div>
        </div>

        <div className="card space-y-4">
          <h3 className="title-card inline-flex items-center gap-2"><Trophy size={20} className="text-pink" /> Statistika</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="card-inner !p-4 text-center">
              <Users size={20} className="mx-auto text-cyan mb-1" />
              <p className="text-[22px] font-extrabold">{(b.stats && b.stats.participants) ?? 0}</p>
              <p className="text-[12px] text-tx2">İştirakçı</p>
            </div>
            <div className="card-inner !p-4 text-center">
              <Trophy size={20} className="mx-auto text-warn mb-1" />
              <p className="text-[22px] font-extrabold">{(b.stats && b.stats.totalPoints) ?? 0}</p>
              <p className="text-[12px] text-tx2">Ümumi xal</p>
            </div>
          </div>

          <div>
            <h4 className="text-[15px] font-bold inline-flex items-center gap-2 mb-2"><History size={16} className="text-violet" /> Əvvəlki qarşılaşmalar</h4>
            {!b.previous || b.previous.length === 0 ? <p className="text-[13px] text-tx3">Əvvəlki qarşılaşma yoxdur.</p> : (
              <div className="space-y-2">
                {b.previous.map((p) => (
                  <Link key={p.id} to={`/battles/${p.id}`} className="row-item !py-2 flex items-center justify-between gap-2 text-[14px] hover:border-line2 transition">
                    <span className="font-semibold truncate">{p.title}</span>
                    <span className="text-mint text-[13px] shrink-0">{p.winnerName || '—'}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Etiraz */}
      {(b.canDispute || b.status === 'disputed') && (
        <div className="card">
          <h3 className="title-card inline-flex items-center gap-2 mb-3"><Gavel size={20} className="text-danger" /> Nəticəyə etiraz</h3>
          {b.status === 'disputed' && <p className="text-[14px] text-warn mb-3">Bu döyüş üzrə mübahisə admin tərəfindən baxılır.</p>}
          {b.canDispute && <DisputeForm battleId={b.id} />}
        </div>
      )}
    </div>
  );
}
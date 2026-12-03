import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { House, Wallet, Star, Trophy, Bell, Swords, ArrowRight, Heart, Shield, Crown, Newspaper, Medal, MapPin, Users } from 'lucide-react';
import useApi from '../hooks/useApi';
import { azn, fmtDate } from '../utils/money';
import { FORMATS } from '../utils/battle';
import Avatar from './Avatar';
import Empty from './Empty';

const MEDAL = ['🥇', '🥈', '🥉'];
const NEWS_CAT = { update: 'Yenilik', event: 'Tədbir', tournament: 'Turnir', maintenance: 'Texniki iş', other: 'Digər' };

function Stat({ Icon, label, value, tint, color = 'text-white' }) {
  return (
    <div className="card-inner !p-4 flex items-center gap-3">
      <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${tint}`}><Icon size={20} /></div>
      <div className="min-w-0">
        <p className="text-[12px] text-tx2">{label}</p>
        <p className={`text-[18px] md:text-[22px] font-extrabold leading-tight truncate ${color}`}>{value}</p>
      </div>
    </div>
  );
}

// Ana səhifə (PDF §2): yeniliklər, aktiv yarışlar, bildirişlər və ümumi göstəricilər — backend GET /api/home (bir sorğu)
export default function HomeTab() {
  const username = useSelector((s) => s.auth.user && s.auth.user.username);
  const balance = useSelector((s) => s.wallet.balance);
  const unread = useSelector((s) => s.notifications.unread);
  const { data: h, loading, error, reload } = useApi('/home');

  if (loading && !h) return <div className="page-wrap max-w-[1100px] flex-grow"><Empty loading /></div>;
  if (error && !h) return <div className="page-wrap max-w-[1100px] flex-grow"><Empty error={error} onRetry={reload} /></div>;
  const me = h.me || {};
  const n = h.notifications || {};
  const notices = [
    n.battleInvites && { to: '/battles', Icon: Swords, text: `${n.battleInvites} döyüş çağırışı` },
    n.friendRequests && { to: '/profile', Icon: Heart, text: `${n.friendRequests} dostluq istəyi` },
    n.clanRequests && { to: '/klans', Icon: Shield, text: `${n.clanRequests} klan müraciəti` },
  ].filter(Boolean);
  const pct = me.nextLevelXp > me.currentLevelXp ? Math.min(100, ((me.xp - me.currentLevelXp) / (me.nextLevelXp - me.currentLevelXp)) * 100) : 0;
  const duel = h.activeDuel;

  return (
    <div className="page-wrap max-w-[1100px] flex-grow space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="icon-tile"><House size={28} /></div>
          <div>
            <h2 className="title-page">Xoş gəldin, <span className="text-pink">{username || 'oyunçu'}</span></h2>
            <p className="text-sub mt-1">Mövsüm {h.season.number} · {h.stats.totalUsers} oyunçu</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat Icon={Wallet} label="Real balans" value={azn(balance)} color="text-mint" tint="bg-mint/15 text-mint" />
        <Stat Icon={Star} label={`Səviyyə ${me.level}`} value={`${me.xp} XP`} tint="bg-warn/15 text-warn" />
        <Stat Icon={Trophy} label="Mövsüm xalı" value={`${me.seasonPoints} (#${me.seasonRank})`} tint="bg-cyan/15 text-cyan" />
        <Stat Icon={Crown} label="Reytinq · seriya" value={`${me.rating} · ${me.winStreak}🔥`} color="text-pink" tint="bg-pink/15 text-pink" />
      </div>
      <div className="h-2 rounded-full bg-field overflow-hidden -mt-2" title={`${me.xp} / ${me.nextLevelXp} XP`}><div className="h-full bg-gradient-to-r from-pink to-violet" style={{ width: `${pct}%` }} /></div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card card-glow">
          <h3 className="title-card inline-flex items-center gap-2 mb-4"><Swords size={20} className="text-pink" /> Aktiv yarışlar</h3>
          {duel && duel.status === 'active' && (
            <Link to="/duel" className="row-item block mb-2.5 hover:border-line2">
              <p className="text-[12px] text-pink font-bold">Şəhər vs şəhər · canlı</p>
              <p className="text-[16px] font-bold"><span className="text-pink">{duel.nameA}</span> {azn(duel.scoreA)} : {azn(duel.scoreB)} <span className="text-[#9b6cff]">{duel.nameB}</span></p>
            </Link>
          )}
          {[...h.myBattles, ...h.liveBattles.filter((b) => !h.myBattles.some((m) => m.id === b.id))].slice(0, 4).map((b) => (
            <Link key={b.id} to={`/battles/${b.id}`} className="row-item block mb-2.5 hover:border-line2">
              <p className="text-[12px] text-tx3">{FORMATS[b.format] || b.format}{h.myBattles.some((m) => m.id === b.id) ? ' · sizin döyüş' : ''}</p>
              <p className="text-[15px] font-bold">{b.nameA} {azn(b.scoreA)} : {azn(b.scoreB)} {b.nameB}</p>
            </Link>
          ))}
          {!(duel && duel.status === 'active') && h.liveBattles.length === 0 && h.myBattles.length === 0 && (
            <p className="text-[14px] text-tx3 mb-3">Hazırda canlı döyüş yoxdur. Birini çağırın!</p>
          )}
          <Link to="/battles" className="btn btn-primary btn-sm mt-1">Döyüşlər <ArrowRight /></Link>
        </div>

        <div className="card">
          <h3 className="title-card inline-flex items-center gap-2 mb-4"><Bell size={20} className="text-warn" /> Bildirişlər {unread > 0 && <span className="badge badge-bad">{unread} oxunmamış</span>}</h3>
          {notices.length === 0 ? <p className="text-[14px] text-tx3">Gözləyən istək və ya çağırış yoxdur. Bütün bildirişlər yuxarıdakı zəng ikonundadır.</p> : (
            <div className="space-y-2.5">
              {notices.map((x) => (
                <Link key={x.to} to={x.to} className="row-item flex items-center justify-between gap-3 text-[14px] hover:border-line2 transition">
                  <span className="inline-flex items-center gap-2"><x.Icon size={16} className="text-pink" /> {x.text}</span><ArrowRight size={16} className="text-tx3" />
                </Link>
              ))}
            </div>
          )}
          {h.tournaments.length > 0 && (
            <div className="mt-5">
              <p className="text-[14px] font-bold inline-flex items-center gap-2 mb-2"><Medal size={16} className="text-warn" /> Turnirlər</p>
              {h.tournaments.map((t) => (
                <Link key={t.id} to="/tournaments" className="row-item flex justify-between gap-2 mb-2 text-[13px] hover:border-line2">
                  <span className="font-semibold truncate">{t.name}</span><span className="text-tx3 shrink-0">{t.participantCount}/{t.size} · {t.status === 'registration' ? 'qeydiyyat' : `${t.currentRound}-ci raund`}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {h.news.length > 0 && (
        <div className="card">
          <h3 className="title-card inline-flex items-center gap-2 mb-4"><Newspaper size={20} className="text-cyan" /> Yeniliklər</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {h.news.map((x) => (
              <div key={x.id} className="card-inner !p-4">
                <p className="text-[11px] text-pink font-bold">{x.pinned ? '📌 ' : ''}{NEWS_CAT[x.category] || ''} · {fmtDate(x.publishedAt)}</p>
                <p className="text-[15px] font-bold mt-1">{x.title}</p>
                <p className="text-[13px] text-tx2 mt-1 line-clamp-3 whitespace-pre-wrap">{x.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="card">
          <div className="flex justify-between mb-3"><h3 className="title-card inline-flex items-center gap-2"><Users size={18} className="text-warn" /> Oyunçular</h3><Link to="/rank" className="text-[13px] text-pink">Hamısı</Link></div>
          {h.topPlayers.length === 0 ? <p className="text-[13px] text-tx3">Hələ boşdur.</p> : h.topPlayers.map((u, i) => (
            <Link key={u.id} to={`/users/${u.id}`} className="row-item flex items-center gap-2 mb-2 hover:border-line2"><span>{MEDAL[i]}</span><Avatar name={u.username} size={30} /><span className="flex-1 truncate text-[14px] font-bold">{u.username}</span><span className="text-mint font-bold text-[13px]">{u.points}</span></Link>
          ))}
        </div>
        <div className="card">
          <div className="flex justify-between mb-3"><h3 className="title-card inline-flex items-center gap-2"><Shield size={18} className="text-pink" /> Klanlar</h3><Link to="/rank" className="text-[13px] text-pink">Hamısı</Link></div>
          {h.topClans.length === 0 ? <p className="text-[13px] text-tx3">Hələ boşdur.</p> : h.topClans.map((c, i) => (
            <Link key={c.id} to={`/klans/${c.id}`} className="row-item flex items-center gap-2 mb-2 hover:border-line2"><span>{MEDAL[i]}</span><Avatar name={c.name} size={30} square /><span className="flex-1 truncate text-[14px] font-bold">{c.name}</span><span className="text-mint font-bold text-[13px]">{c.points}</span></Link>
          ))}
        </div>
        <div className="card">
          <div className="flex justify-between mb-3"><h3 className="title-card inline-flex items-center gap-2"><MapPin size={18} className="text-cyan" /> Şəhərlər</h3><Link to="/rank" className="text-[13px] text-pink">Hamısı</Link></div>
          {h.topCities.length === 0 ? <p className="text-[13px] text-tx3">Hələ şəhər dueli bitməyib.</p> : h.topCities.map((c, i) => (
            <div key={c.name} className="row-item flex items-center gap-2 mb-2"><span>{MEDAL[i]}</span><span className="flex-1 truncate text-[14px] font-bold">{c.name}</span><span className="text-mint font-bold text-[13px]">{c.wins} qələbə</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
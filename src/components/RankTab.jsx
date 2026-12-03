import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Trophy, Users, Shield, Crown, MapPin, UsersRound, Swords, Archive } from 'lucide-react';
import { fetchSeason } from '../redux/progressSlice';
import { openModal } from '../redux/uiSlice';
import useApi from '../hooks/useApi';
import { azn, fmtDate } from '../utils/money';
import Avatar from './Avatar';
import Empty from './Empty';

// PDF §6: fərdi, klan, komanda, şəhər reytinqi — ayrı-ayrı; gündəlik / həftəlik / aylıq / mövsümi cədvəllər
const VIEWS = [['users', 'Oyunçular', Users], ['clans', 'Klanlar', Shield], ['teams', 'Komandalar', UsersRound], ['cities', 'Şəhərlər', MapPin], ['seasons', 'Mövsüm arxivi', Archive]];
const PERIODS = [['all', 'Ümumi'], ['day', 'Gündəlik'], ['week', 'Həftəlik'], ['month', 'Aylıq']];
const SORTS = {
  users: [['season', 'Mövsüm xalı'], ['rating', 'Reytinq (Elo)'], ['level', 'XP'], ['battles', 'Qələbələr'], ['streak', 'Ən uzun seriya'], ['gifted', 'Dəstək']],
  clans: [['season', 'Mövsüm xalı'], ['total', 'Ümumi xal'], ['rating', 'Reytinq'], ['streak', 'Seriya'], ['fund', 'Klan fondu']],
  teams: [['rating', 'Reytinq'], ['wins', 'Qələbələr']],
  cities: [['wins', 'Qələbələr'], ['points', 'Toplanan xal'], ['players', 'Oyunçu sayı'], ['season', 'Mövsüm xalı']],
};
const MEDAL = ['🥇', '🥈', '🥉'];
const fmtVal = (by, v) => (['gifted', 'fund', 'points'].includes(by) ? azn(v) : v);

function Place({ i }) {
  return <span className="w-9 text-center text-[18px] font-extrabold shrink-0">{i < 3 ? MEDAL[i] : <span className="text-[15px] text-tx3">{i + 1}</span>}</span>;
}

function pathOf(view, by, period) {
  if (view === 'seasons') return '/progress/seasons?limit=20';
  if (period !== 'all') {
    if (view === 'cities') return `/progress/leaderboard/cities?period=${period}&by=${['wins', 'points'].includes(by) ? by : 'wins'}&limit=50`;
    return `/progress/leaderboard/period?type=${view === 'users' ? 'user' : view === 'clans' ? 'clan' : 'team'}&period=${period}&limit=50`;
  }
  return `/progress/leaderboard/${view}?by=${by}&limit=50`;
}

export default function RankTab() {
  const dispatch = useDispatch();
  const season = useSelector((s) => s.progress.season);
  const meId = useSelector((s) => s.auth.user && s.auth.user.id);
  const myClanId = useSelector((s) => s.users.me && s.users.me.clan && s.users.me.clan.id);
  const [view, setView] = useState('users');
  const [by, setBy] = useState('season');
  const [period, setPeriod] = useState('all');

  useEffect(() => { dispatch(fetchSeason()); }, [dispatch]);
  const changeView = (v) => { setView(v); setBy(SORTS[v] ? SORTS[v][0][0] : ''); setPeriod('all'); };
  const { data, loading, error, reload } = useApi(pathOf(view, by, period));
  const rows = period !== 'all' && view !== 'cities' ? (data && data.items) || [] : view === 'seasons' ? (data && data.items) || [] : Array.isArray(data) ? data : [];
  const active = season && season.active;

  return (
    <div className="page-wrap max-w-[1000px] flex-grow">
      <div className="flex items-center gap-4 mb-6">
        <div className="icon-tile"><Trophy size={28} /></div>
        <div>
          <h2 className="title-page">Reytinq <span className="text-pink">cədvəli</span></h2>
          <p className="text-sub mt-1">Hər yarış növü ayrıca sayılır: fərdi, klan, komanda və şəhər.</p>
        </div>
      </div>

      {active && (
        <div className="card-balance mb-6 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-[13px] text-tx2">Aktiv mövsüm</p><p className="text-[22px] font-extrabold">Mövsüm {active.number}</p></div>
          <span className="badge badge-warn !h-9">Başlayıb: {fmtDate(active.startedAt)}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-3">
        {VIEWS.map(([v, l, Icon]) => <button key={v} onClick={() => changeView(v)} className={`pill inline-flex items-center gap-1.5 ${view === v ? 'pill-on' : ''}`}><Icon size={14} /> {l}</button>)}
      </div>
      {view !== 'seasons' && (
        <>
          <div className="flex flex-wrap gap-2 mb-2">
            {PERIODS.map(([v, l]) => <button key={v} onClick={() => setPeriod(v)} className={`pill !h-9 !text-[13px] ${period === v ? 'pill-on' : ''}`}>{l}</button>)}
          </div>
          {(period === 'all' || view === 'cities') && (
            <div className="flex flex-wrap gap-2 mb-6">
              {(SORTS[view] || []).filter(([v]) => period === 'all' || ['wins', 'points'].includes(v)).map(([v, l]) => (
                <button key={v} onClick={() => setBy(v)} className={`pill !h-8 !text-[12px] ${by === v ? 'pill-on' : ''}`}>{l}</button>
              ))}
            </div>
          )}
          {period !== 'all' && view !== 'cities' && <p className="hint mb-6">Seçilmiş dövrdə toplanan xal (Bakı vaxtı ilə). {view === 'users' ? 'Mövsüm xalı' : view === 'clans' ? 'Klan xalı' : 'Reytinq dəyişikliyi'} üzrə.</p>}
        </>
      )}

      {loading ? <Empty loading /> : error ? <Empty error={error} onRetry={reload} /> : rows.length === 0 ? (
        <Empty Icon={Trophy} title="Cədvəl hələ boşdur" text={view === 'cities' ? 'Şəhər duelləri bitdikcə cədvəl dolacaq.' : 'Döyüşlərdə iştirak edin və xal toplayın.'} />
      ) : view === 'seasons' ? (
        <div className="space-y-2.5">
          {rows.map((s) => (
            <div key={s.number} className="card !p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[16px] font-bold">Mövsüm {s.number}</p>
              <span className="text-[13px] text-tx2">{fmtDate(s.startedAt)} – {s.endedAt ? fmtDate(s.endedAt) : '...'}</span>
              <span className="text-[13px]">🏆 {s.champion ? s.champion.username : '—'} · 🛡️ {s.topClan ? s.topClan.name : '—'}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((r, i) => {
            const mine = (view === 'users' && String(r.id) === String(meId)) || (view === 'clans' && String(r.id) === String(myClanId));
            const value = period !== 'all' && view !== 'cities' ? r.points : r.value;
            const name = r.username || r.name;
            const link = view === 'users' ? `/users/${r.id}` : view === 'clans' ? `/klans/${r.id}` : null;
            const inner = (
              <>
                <Place i={i} />
                <Avatar name={name} url={r.avatarUrl || r.logoUrl} size={42} square={view !== 'users'} />
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-bold truncate">{name} {mine && <span className="badge badge-bad !bg-pink/15 !text-pink ml-1">Siz</span>}</p>
                  <p className="text-[12px] text-tx3 truncate">
                    {view === 'users' && `${r.clan || 'Klansız'}${r.level ? ` · Səviyyə ${r.level}` : ''}${r.rating ? ` · ${r.rating}` : ''}`}
                    {view === 'clans' && (r.leader ? <><Crown size={11} className="inline text-warn" /> {r.leader} · {r.memberCount} üzv</> : '')}
                    {view === 'teams' && r.memberCount != null && `${r.memberCount} üzv · ${r.wins}Q ${r.losses}M ${r.draws}H`}
                    {view === 'cities' && `${r.duels} duel · ${r.wins} qələbə · ${r.winRate}% · ${r.players ?? 0} oyunçu`}
                  </p>
                </div>
                <span className="text-[17px] font-extrabold text-mint">{fmtVal(period === 'all' ? by : 'x', value ?? 0)}</span>
              </>
            );
            return (
              <div key={r.id || r.name} className={`card !p-4 flex items-center gap-3 ${mine ? 'card-glow' : ''}`}>
                {link ? <Link to={link} className="flex items-center gap-3 flex-1 min-w-0">{inner}</Link> : <div className="flex items-center gap-3 flex-1 min-w-0">{inner}</div>}
                {view === 'teams' && <button onClick={() => dispatch(openModal({ name: 'challenge', props: { type: 'team', targetId: r.id, name: r.name } }))} className="btn btn-secondary btn-sm shrink-0" aria-label="Komandanı çağır"><Swords /></button>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Star, Trophy, Medal, Lock, Swords, Flame } from 'lucide-react';
import { fetchProgress, fetchAchievements } from '../redux/progressSlice';
import useApi from '../hooks/useApi';
import { fmtDate } from '../utils/money';

const clamp = (n) => Math.max(0, Math.min(100, n));
const REASON = {
  gift: 'Hədiyyə', battle_gift: 'Döyüşə hədiyyə', user_gift: 'İstifadəçiyə hədiyyə', clan_gift: 'Klan fondu', supporter_win: 'Qalib tərəfi dəstəklədiniz',
  battle_win: 'Döyüş qələbəsi', battle_draw: 'Heç-heçə', battle_loss: 'Məğlubiyyət', battle: 'Döyüş', team_win: 'Komanda qələbəsi', team_draw: 'Komanda heç-heçə', team_loss: 'Komanda məğlubiyyəti',
};
const KIND = { xp: 'XP', season: 'Mövsüm xalı', rating: 'Reytinq' };
const reasonText = (r) => REASON[r] || REASON[String(r).replace('+streak', '')] || (String(r).startsWith('achievement:') ? 'Nailiyyət' : r);

// Profil: səviyyə, XP, mövsüm xalı, reytinq, seriya, nailiyyətlər, medallar və xal dəyişikliklərinin tarixçəsi (PDF §6)
export default function ProgressCard() {
  const dispatch = useDispatch();
  const { me, achievements, medals } = useSelector((s) => s.progress);
  const tMedals = useApi('/progress/achievements');
  const history = useApi('/progress/history?limit=15');

  useEffect(() => { dispatch(fetchProgress()); dispatch(fetchAchievements()); }, [dispatch]);

  const level = (me && me.level) || 1;
  const xp = (me && me.xp) || 0;
  const cur = (me && me.currentLevelXp) || 0;
  const next = me && me.nextLevelXp;
  const pct = next && next > cur ? clamp(((xp - cur) / (next - cur)) * 100) : 0;
  const b = (me && me.battles) || { wins: 0, losses: 0, draws: 0 };
  const done = achievements.filter((a) => a.unlockedAt).length;
  const tournamentMedals = (tMedals.data && tMedals.data.tournamentMedals) || [];

  return (
    <div className="mt-5 card-inner text-left !p-5 md:!p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-violet/25 border border-violet/50 flex items-center justify-center text-[22px] font-extrabold text-[#c9b6ff]">{level}</div>
          <div><p className="text-[13px] text-tx2">Səviyyə</p><p className="title-card inline-flex items-center gap-2"><Star size={18} className="text-warn" /> Səviyyə {level}</p></div>
        </div>
        <div className="flex flex-wrap gap-6 text-right">
          <div><p className="text-[13px] text-tx2">Mövsüm xalı</p><p className="text-[20px] font-extrabold text-mint leading-tight">{me ? me.seasonPoints : 0}{me && me.seasonRank ? <span className="text-[13px] text-tx3"> #{me.seasonRank}</span> : ''}</p></div>
          <div><p className="text-[13px] text-tx2">Reytinq</p><p className="text-[20px] font-extrabold text-pink leading-tight">{me ? me.rating : 1000}{me && me.ratingRank ? <span className="text-[13px] text-tx3"> #{me.ratingRank}</span> : ''}</p></div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-[12px] text-tx3 mb-1.5"><span>{xp} XP</span><span>{next ? `${next} XP` : 'Maks.'}</span></div>
        <div className="h-3 rounded-full bg-field border border-line overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-pink to-violet transition-all" style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        {[['Qələbə', b.wins, 'text-mint'], ['Məğlubiyyət', b.losses, 'text-danger'], ['Heç-heçə', b.draws, 'text-tx2'], ['Turnir qələbəsi', me ? me.tournamentWins : 0, 'text-warn']].map(([l, v, c]) => (
          <div key={l} className="row-item !py-2"><p className={`text-[18px] font-extrabold ${c}`}>{v}</p><p className="text-[11px] text-tx3">{l}</p></div>
        ))}
      </div>
      {me && (me.winStreak > 0 || me.bestWinStreak > 0) && <p className="text-[13px] text-tx2 inline-flex items-center gap-2"><Flame size={16} className="text-warn" /> Ardıcıl qələbə: {me.winStreak} (ən yaxşı: {me.bestWinStreak})</p>}

      <div>
        <h4 className="text-[16px] font-bold inline-flex items-center gap-2 mb-3"><Trophy size={18} className="text-warn" /> Nailiyyətlər <span className="text-[13px] text-tx3 font-semibold">({done}/{achievements.length})</span></h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {achievements.map((a) => {
            const on = Boolean(a.unlockedAt);
            return (
              <div key={a.code} className={`row-item flex items-center gap-3 ${on ? '' : 'opacity-50'}`}>
                <div className="w-10 h-10 rounded-xl bg-field border border-line2 flex items-center justify-center text-[20px] shrink-0">{on ? '🏆' : <Lock size={16} className="text-tx3" />}</div>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold truncate">{a.name} <span className="text-[11px] text-warn font-semibold">+{a.xp} XP</span></p>
                  <p className="text-[12px] text-tx3 line-clamp-2">{a.description}{on ? ` · ${fmtDate(a.unlockedAt)}` : ''}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h4 className="text-[16px] font-bold inline-flex items-center gap-2 mb-3"><Medal size={18} className="text-pink" /> Medallar</h4>
        {medals.length === 0 && tournamentMedals.length === 0 ? <p className="text-[14px] text-tx3">Hələ medalınız yoxdur. Mövsümü ilk 3-də bitirin və ya turnirdə finala çıxın.</p> : (
          <div className="flex flex-wrap gap-2.5">
            {medals.map((m) => <span key={m.code} className="badge badge-warn !h-9 !text-[13px]">{m.place === 1 ? '🥇' : m.place === 2 ? '🥈' : '🥉'} Mövsüm {m.season} · {m.place}-ci yer</span>)}
            {tournamentMedals.map((m) => <span key={m.code} className="badge badge-ok !h-9 !text-[13px]">🏆 {m.tournamentName || 'Turnir'} · {m.place}-ci yer</span>)}
          </div>
        )}
      </div>

      <div>
        <h4 className="text-[16px] font-bold inline-flex items-center gap-2 mb-3"><Swords size={18} className="text-cyan" /> Xal tarixçəsi</h4>
        {!history.data || history.data.items.length === 0 ? <p className="text-[14px] text-tx3">Hələ xal dəyişikliyi yoxdur.</p> : (
          <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
            {history.data.items.map((x) => (
              <div key={x.id} className="row-item !py-2 flex justify-between gap-3 text-[13px]">
                <span className="text-tx2">{reasonText(x.reason)} · <span className="text-tx3">{KIND[x.kind] || x.kind}</span></span>
                <span className="text-tx3">{fmtDate(x.createdAt)}</span>
                <strong className={x.delta >= 0 ? 'text-mint' : 'text-danger'}>{x.delta >= 0 ? '+' : ''}{x.delta}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
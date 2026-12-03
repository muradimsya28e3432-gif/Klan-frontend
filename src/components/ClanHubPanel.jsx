import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Users, Trophy, MessageCircle, Shield, Star, ArrowRight } from 'lucide-react';
import { fetchClanStats, fetchClanMembers } from '../redux/clanHubSlice';
import { setChatMode } from '../redux/chatSlice';
import Avatar from './Avatar';

function Stat({ Icon, label, value, tint }) {
  return (
    <div className="card-inner !p-4 flex items-center gap-3">
      <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${tint}`}><Icon size={20} /></div>
      <div className="min-w-0">
        <p className="text-[12px] text-tx2">{label}</p>
        <p className="text-[18px] md:text-[20px] font-extrabold leading-tight truncate">{value}</p>
      </div>
    </div>
  );
}

// Klan mərkəzi: yalnız klanı olan istifadəçiyə (statistika + üzvlər + klan çatı). Backend: /api/clan-hub
export default function ClanHubPanel() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);
  const { stats, members, missing } = useSelector((s) => s.clanHub);
  const clanId = myClan && myClan.id;

  useEffect(() => {
    if (!clanId) return;
    dispatch(fetchClanStats());
    dispatch(fetchClanMembers());
  }, [dispatch, clanId]);

  if (!myClan) return null;
  if (missing.stats && missing.members) return null;

  const openChat = () => { dispatch(setChatMode('clan')); navigate('/messages'); };

  return (
    <div className="card card-glow mb-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="title-card inline-flex items-center gap-2"><Shield size={22} className="text-pink" /> {myClan.name} <span className="text-tx3 text-[14px] font-semibold">· Klan mərkəzi</span></h3>
        <div className="flex gap-2">
          <Link to={`/klans/${myClan.id}`} className="btn btn-secondary btn-sm">Profil və idarə <ArrowRight /></Link>
          <button onClick={openChat} className="btn btn-primary btn-sm"><MessageCircle /> Klan çatı</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat Icon={Users} label="Üzvlər" value={(stats && stats.memberCount) ?? members.length} tint="bg-cyan/15 text-cyan" />
        <Stat Icon={Trophy} label="Mövsüm xalı" value={stats ? stats.points : '—'} tint="bg-warn/15 text-warn" />
        <Stat Icon={Crown} label="Mövsüm sırası" value={stats && stats.rank ? `#${stats.rank}` : '—'} tint="bg-pink/15 text-pink" />
        <Stat Icon={Star} label="Reytinq" value={stats ? `${stats.rating}${stats.ratingRank ? ` (#${stats.ratingRank})` : ''}` : '—'} tint="bg-mint/15 text-mint" />
      </div>
      {stats && stats.games > 0 && <p className="text-[13px] text-tx2">Döyüşlər: {stats.wins} qələbə · {stats.losses} məğlubiyyət · {stats.draws} heç-heçə ({stats.winRate}% qələbə)</p>}

      <div>
        <h4 className="text-[16px] font-bold mb-3">Üzvlər ({members.length})</h4>
        {members.length === 0 ? <p className="text-[14px] text-tx3">Üzv tapılmadı.</p> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
            {members.map((m) => (
              <Link key={m.id} to={`/users/${m.id}`} className="row-item flex items-center justify-between gap-3 hover:border-line2">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={m.username} url={m.avatarUrl} size={40} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold truncate inline-flex items-center gap-1.5">{m.username} {m.isLeader && <Crown size={14} className="text-warn" />}</p>
                    <p className="text-[12px] text-tx3">Səviyyə {m.level || 1}</p>
                  </div>
                </div>
                <span className="text-[13px] font-bold text-mint">{m.seasonPoints ?? 0} xal</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
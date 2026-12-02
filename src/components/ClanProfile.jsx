import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Shield, Users, Trophy, Swords, Crown, Star, Hourglass, Loader2, MessageCircle, Megaphone, Settings, Medal, Lock, Unlock, UserMinus, ChevronUp, ChevronDown } from 'lucide-react';
import { fetchClanProfile, fetchClanBattles, setMemberRole, kickMember, clearClanProfile } from '../redux/clanProfileSlice';
import { joinClan } from '../redux/clansSlice';
import { setChatMode } from '../redux/chatSlice';
import { ROLES, ROLE_CLS, canManage, isUrl } from '../utils/clan';
import { fmtDate, initial } from '../utils/money';
import ClanAnnouncements from './ClanAnnouncements';
import ClanSettings from './ClanSettings';

const RESULT = { win: ['Qələbə', 'badge-ok'], loss: ['Məğlubiyyət', 'badge-bad'], draw: ['Bərabərlik', 'badge-neutral'] };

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

function Members({ clan }) {
  const dispatch = useDispatch();
  const meId = useSelector((s) => s.auth.user && s.auth.user.id);
  const isLeader = clan.myRole === 'leader';
  const manage = canManage(clan.myRole);
  const members = clan.members || [];

  const kick = (m) => { if (window.confirm(`${m.username} klandan çıxarılsın?`)) dispatch(kickMember({ id: clan.id, userId: m.id })); };
  const setRole = (m, role) => dispatch(setMemberRole({ id: clan.id, userId: m.id, role }));

  if (members.length === 0) return <p className="text-[14px] text-tx3">Üzv tapılmadı.</p>;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {members.map((m) => {
        const me = String(m.id) === String(meId);
        const [rl] = [ROLES[m.role] || 'Üzv'];
        return (
          <div key={m.id} className="row-item space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-pink border-2 border-pink2 font-bold flex items-center justify-center shrink-0">{initial(m.username)}</div>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold truncate inline-flex items-center gap-1.5">
                    {m.username} {m.role === 'leader' && <Crown size={14} className="text-warn" />}
                    {me && <span className="badge badge-bad !h-5 !px-2 !text-[10px] !bg-pink/15 !text-pink">Siz</span>}
                  </p>
                  <p className="text-[12px] text-tx3">{m.level ? `Səviyyə ${m.level}` : 'Səviyyə 1'}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className={`badge ${ROLE_CLS[m.role] || 'badge-neutral'}`}>{rl}</span>
                <p className="text-[13px] font-bold text-mint mt-1">{m.points ?? 0} xal</p>
              </div>
            </div>

            {manage && !me && m.role !== 'leader' && (
              <div className="flex flex-wrap gap-2">
                {isLeader && (m.role === 'member'
                  ? <button onClick={() => setRole(m, 'deputy')} className="btn btn-secondary btn-sm"><ChevronUp /> Köməkçi et</button>
                  : <button onClick={() => setRole(m, 'member')} className="btn btn-secondary btn-sm"><ChevronDown /> Üzv et</button>)}
                {(isLeader || m.role === 'member') && <button onClick={() => kick(m)} className="btn btn-danger btn-sm"><UserMinus /> Çıxar</button>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Battles({ id }) {
  const dispatch = useDispatch();
  const battles = useSelector((s) => s.clanProfile.battles);
  useEffect(() => { dispatch(fetchClanBattles(id)); }, [dispatch, id]);

  if (battles.length === 0) return <p className="text-[14px] text-tx3">Klanın hələ döyüşü olmayıb.</p>;
  return (
    <div className="space-y-2.5">
      {battles.map((b) => {
        const [label, cls] = RESULT[b.result] || [b.result || '—', 'badge-neutral'];
        return (
          <Link key={b.id} to={`/battles/${b.id}`} className="row-item flex flex-wrap items-center justify-between gap-2 text-[14px] hover:border-line2 transition">
            <div className="min-w-0">
              <p className="font-bold truncate">{b.title}</p>
              <p className="text-[12px] text-tx3">{b.opponent ? `Rəqib: ${b.opponent}` : ''}</p>
            </div>
            <span className="font-extrabold text-[16px]">{b.scoreFor ?? 0} : {b.scoreAgainst ?? 0}</span>
            <span className="text-tx3">{b.endedAt ? fmtDate(b.endedAt) : ''}</span>
            <span className={`badge ${cls}`}>{label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function Trophies({ clan }) {
  const list = clan.trophies || [];
  if (list.length === 0) return <p className="text-[14px] text-tx3">Hələ kubok qazanılmayıb.</p>;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {list.map((t) => (
        <div key={t.id} className="card-inner !p-4 text-center">
          <div className="text-[36px] leading-none mb-2">{t.icon || '🏆'}</div>
          <p className="text-[14px] font-bold truncate">{t.name}</p>
          {t.date && <p className="text-[12px] text-tx3 mt-1">{fmtDate(t.date)}</p>}
        </div>
      ))}
    </div>
  );
}

export default function ClanProfile() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { clan, loading, missing } = useSelector((s) => s.clanProfile);
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);
  const pendingNames = useSelector((s) => s.clans.sent);
  const [tab, setTab] = useState('members');

  useEffect(() => {
    dispatch(fetchClanProfile(id));
    return () => { dispatch(clearClanProfile()); };
  }, [dispatch, id]);

  const back = <Link to="/klans" className="inline-flex items-center gap-2 text-[14px] text-tx2 hover:text-white transition mb-5"><ArrowLeft size={16} /> Klanlar</Link>;

  if (missing) {
    return (
      <div className="page-wrap max-w-[1100px] flex-grow">
        {back}
        <div className="card text-center py-12">
          <Hourglass size={56} className="mx-auto text-violet mb-4" />
          <p className="title-card">Klan tapılmadı</p>
          <p className="text-sub mt-1">Silinib və ya server tərəfi hələ hazır deyil.</p>
        </div>
      </div>
    );
  }
  if (!clan || String(clan.id) !== String(id)) {
    return <div className="page-wrap max-w-[1100px] flex-grow">{back}{loading && <Loader2 className="animate-spin text-tx3" />}</div>;
  }

  const mine = Boolean(clan.myRole) || (myClan && String(myClan.id) === String(clan.id));
  const manage = canManage(clan.myRole);
  const pending = pendingNames.some((r) => r.status === 'pending' && r.clanName === clan.name);
  const open = clan.joinMode !== 'closed';

  const TABS = [
    ['members', 'Üzvlər', Users],
    ['announcements', 'Elanlar', Megaphone],
    ['battles', 'Döyüşlər', Swords],
    ['trophies', 'Kuboklar', Medal],
    ...(manage ? [['settings', 'Parametrlər', Settings]] : []),
  ];
  const activeTab = TABS.some(([v]) => v === tab) ? tab : 'members';

  const openChat = () => { dispatch(setChatMode('clan')); navigate('/duel'); };

  return (
    <div className="page-wrap max-w-[1100px] flex-grow space-y-5">
      <div>{back}</div>

      <div className="card card-glow !p-0 overflow-hidden">
        <div className="h-[120px] md:h-[170px] bg-gradient-to-r from-deep via-violet/60 to-pink/50 relative">
          {isUrl(clan.cover) && <img src={clan.cover} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        </div>
        <div className="p-5 md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-14 md:-mt-16">
            <div className="flex items-end gap-4 min-w-0">
              <div className="w-[88px] h-[88px] md:w-[104px] md:h-[104px] rounded-2xl bg-card border-4 border-card overflow-hidden shrink-0 flex items-center justify-center bg-violet/30 text-[#c9b6ff] font-extrabold text-[36px]">
                {isUrl(clan.logo) ? <img src={clan.logo} alt="" className="w-full h-full object-cover" /> : (clan.name || '?').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 pb-1">
                <h2 className="title-page truncate">{clan.name}</h2>
                <p className="text-[13px] text-tx3 inline-flex flex-wrap items-center gap-x-3">
                  <span>ID: {String(clan.id).slice(-6)}</span>
                  <span className="inline-flex items-center gap-1">{open ? <Unlock size={13} /> : <Lock size={13} />} {open ? 'Açıq klan' : 'Qapalı klan'}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {mine ? (
                <button onClick={openChat} className="btn btn-primary"><MessageCircle /> Klan çatı</button>
              ) : myClan ? (
                <button disabled className="btn btn-secondary">Artıq klandasınız</button>
              ) : pending ? (
                <button disabled className="btn btn-secondary">İstək göndərilib</button>
              ) : (
                <button onClick={() => dispatch(joinClan(clan.id)).then(() => dispatch(fetchClanProfile(id)))} className="btn btn-primary">{open ? 'Klana qoşul' : 'Müraciət et'}</button>
              )}
            </div>
          </div>

          {clan.description && <p className="text-[15px] text-tx2 mt-5 whitespace-pre-wrap break-words">{clan.description}</p>}

          {(clan.rules || clan.requirements) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5">
              {clan.rules && (
                <div className="card-inner !p-4">
                  <p className="text-[13px] font-bold text-warn mb-1">Qaydalar</p>
                  <p className="text-[14px] text-tx2 whitespace-pre-wrap break-words">{clan.rules}</p>
                </div>
              )}
              {clan.requirements && (
                <div className="card-inner !p-4">
                  <p className="text-[13px] font-bold text-cyan mb-1">Qəbul şərtləri</p>
                  <p className="text-[14px] text-tx2 whitespace-pre-wrap break-words">{clan.requirements}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Stat Icon={Users} label="Üzvlər" value={clan.memberCount ?? (clan.members || []).length} tint="bg-cyan/15 text-cyan" />
        <Stat Icon={Trophy} label="Ümumi xal" value={clan.points ?? 0} tint="bg-warn/15 text-warn" />
        <Stat Icon={Crown} label="Reytinq" value={clan.rank ? `#${clan.rank}` : '—'} tint="bg-pink/15 text-pink" />
        <Stat Icon={Star} label="Səviyyə" value={clan.level ?? 1} tint="bg-violet/20 text-[#b9a0ff]" />
        <Stat Icon={Shield} label="Qələbə / Məğlubiyyət" value={`${clan.wins ?? 0} / ${clan.losses ?? 0}`} tint="bg-mint/15 text-mint" />
      </div>

      <div className="card">
        <div className="flex flex-wrap gap-2 mb-5">
          {TABS.map(([v, l, Icon]) => (
            <button key={v} onClick={() => setTab(v)} className={`pill inline-flex items-center gap-2 ${activeTab === v ? 'pill-on' : ''}`}><Icon size={15} /> {l}</button>
          ))}
        </div>

        {activeTab === 'members' && <Members clan={clan} />}
        {activeTab === 'announcements' && <ClanAnnouncements clan={clan} />}
        {activeTab === 'battles' && <Battles id={clan.id} />}
        {activeTab === 'trophies' && <Trophies clan={clan} />}
        {activeTab === 'settings' && manage && <ClanSettings key={clan.id} clan={clan} />}
      </div>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Shield, Users, Trophy, Swords, Crown, Star, Loader2, MessageCircle, Megaphone, Settings, Medal, Lock, Unlock, UserMinus, Flag, History, Gift, Award, KeyRound } from 'lucide-react';
import { fetchClanProfile, fetchClanMembersList, fetchClanBattles, fetchClanHistory, fetchClanTournaments, setMemberRole, kickMember, transferLeadership, clearClanProfile } from '../redux/clanProfileSlice';
import { joinClan } from '../redux/clansSlice';
import { setChatMode } from '../redux/chatSlice';
import { openModal } from '../redux/uiSlice';
import { ROLES, ROLE_CLS, JOIN_POLICY, isUrl } from '../utils/clan';
import { FORMATS } from '../utils/battle';
import { azn, fmtDate } from '../utils/money';
import ClanAnnouncements from './ClanAnnouncements';
import ClanSettings from './ClanSettings';
import Avatar from './Avatar';
import Empty from './Empty';

const RESULT = { win: ['Qələbə', 'badge-ok'], loss: ['Məğlubiyyət', 'badge-bad'], draw: ['Bərabərlik', 'badge-neutral'] };
const RANK = { leader: 3, deputy: 2, officer: 1, member: 0 };

function Stat({ Icon, label, value, tint }) {
  return (
    <div className="card-inner !p-4 flex items-center gap-3">
      <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${tint}`}><Icon size={20} /></div>
      <div className="min-w-0">
        <p className="text-[12px] text-tx2">{label}</p>
        <p className="text-[17px] md:text-[19px] font-extrabold leading-tight truncate">{value}</p>
      </div>
    </div>
  );
}

function Members({ clan }) {
  const dispatch = useDispatch();
  const members = useSelector((s) => s.clanProfile.members);
  const meId = useSelector((s) => s.auth.user && s.auth.user.id);
  const v = clan.viewer || {};
  const perms = v.permissions || {};

  const kick = (m) => { if (window.confirm(`${m.username} klandan çıxarılsın?`)) dispatch(kickMember({ id: clan.id, userId: m.id })); };
  const transfer = (m) => { if (window.confirm(`Liderlik ${m.username} oyunçusuna ötürülsün? Siz köməkçi olacaqsınız.`)) dispatch(transferLeadership({ id: clan.id, userId: m.id })); };

  if (members.length === 0) return <Empty compact Icon={Users} title="Üzv tapılmadı" />;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {members.map((m) => {
        const me = String(m.id) === String(meId);
        const canKick = perms.kick && !me && RANK[v.role] > RANK[m.role];
        return (
          <div key={m.id} className="row-item space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Link to={`/users/${m.id}`} className="flex items-center gap-3 min-w-0 group">
                <Avatar name={m.username} url={m.avatarUrl} size={40} />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold truncate group-hover:underline">{m.username} {me && <span className="text-pink text-[12px]">(siz)</span>}</p>
                  <p className="text-[12px] text-tx3">Səviyyə {m.level} · reytinq {m.rating} · {m.battleWins} qələbə{m.joinedAt ? ` · ${fmtDate(m.joinedAt)}` : ''}</p>
                </div>
              </Link>
              <div className="text-right shrink-0">
                <span className={`badge ${ROLE_CLS[m.role] || 'badge-neutral'}`}>{ROLES[m.role] || 'Üzv'}</span>
                <p className="text-[12px] font-bold text-mint mt-1">{m.seasonPoints ?? 0} xal</p>
              </div>
            </div>
            {!me && m.role !== 'leader' && (perms.setRoles || canKick) && (
              <div className="flex flex-wrap gap-2">
                {perms.setRoles && (
                  <select value={m.role} onChange={(e) => dispatch(setMemberRole({ id: clan.id, userId: m.id, role: e.target.value }))} className="input !h-9 !w-auto !text-[13px] !px-2" aria-label="Rol">
                    <option value="member">Üzv</option><option value="officer">Zabit</option><option value="deputy">Köməkçi</option>
                  </select>
                )}
                {perms.setRoles && <button onClick={() => transfer(m)} className="btn btn-secondary btn-sm"><Crown /> Lider et</button>}
                {canKick && <button onClick={() => kick(m)} className="btn btn-danger btn-sm"><UserMinus /> Çıxar</button>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Battles({ clan }) {
  const dispatch = useDispatch();
  const battles = useSelector((s) => s.clanProfile.battles);
  const [status, setStatus] = useState('active');
  const isMember = clan.viewer && clan.viewer.isMember;
  useEffect(() => { dispatch(fetchClanBattles({ id: clan.id, status })); }, [dispatch, clan.id, status]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[['active', 'Gedən'], ...(isMember ? [['pending', 'Gözləyən çağırışlar']] : []), ['finished', 'Bitən']].map(([k, l]) => (
          <button key={k} onClick={() => setStatus(k)} className={`pill !h-9 !text-[13px] ${status === k ? 'pill-on' : ''}`}>{l}</button>
        ))}
      </div>
      {battles.length === 0 ? <Empty compact Icon={Swords} title="Döyüş yoxdur" text={status === 'finished' ? 'Klanın hələ bitmiş döyüşü yoxdur.' : 'Hazırda gedən döyüş yoxdur.'} /> : (
        <div className="space-y-2.5">
          {battles.map((b) => {
            const [label, cls] = RESULT[b.result] || [b.status === 'active' ? 'Canlı' : b.status === 'pending' ? 'Çağırış' : 'Nəticə gözləyir', 'badge-warn'];
            const mineScore = b.mySide === 'A' ? b.scoreA : b.scoreB;
            const theirs = b.mySide === 'A' ? b.scoreB : b.scoreA;
            return (
              <Link key={b.id} to={`/battles/${b.id}`} className="row-item flex flex-wrap items-center justify-between gap-2 text-[14px] hover:border-line2 transition">
                <div className="min-w-0">
                  <p className="font-bold truncate">Rəqib: {b.opponent}</p>
                  <p className="text-[12px] text-tx3">{FORMATS[b.format] || b.format}{b.ratingDelta != null ? ` · reytinq ${b.ratingDelta >= 0 ? '+' : ''}${b.ratingDelta}` : ''}</p>
                </div>
                <span className="font-extrabold">{azn(mineScore)} : {azn(theirs)}</span>
                <span className="text-tx3 text-[12px]">{b.finishedAt ? fmtDate(b.finishedAt) : b.endsAt ? `Bitir: ${fmtDate(b.endsAt)}` : ''}</span>
                <span className={`badge ${cls}`}>{label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Tournaments({ clan }) {
  const dispatch = useDispatch();
  const list = useSelector((s) => s.clanProfile.tournaments);
  const [status, setStatus] = useState('active');
  useEffect(() => { dispatch(fetchClanTournaments({ id: clan.id, status })); }, [dispatch, clan.id, status]);
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {[['active', 'Aktiv'], ['finished', 'Bitən']].map(([k, l]) => <button key={k} onClick={() => setStatus(k)} className={`pill !h-9 !text-[13px] ${status === k ? 'pill-on' : ''}`}>{l}</button>)}
      </div>
      {list.length === 0 ? <Empty compact Icon={Medal} title="Turnir yoxdur" text="Klan turnirlərinə lider və ya köməkçi Turnirlər bölməsindən yazıla bilər." /> : (
        <div className="space-y-2">
          {list.map((t) => (
            <Link key={t.id} to="/tournaments" className="row-item flex flex-wrap items-center justify-between gap-2 text-[14px]">
              <span className="font-bold">{t.name}</span>
              <span className="text-tx3 text-[12px]">{t.participantCount}/{t.size} · {t.status === 'running' ? `${t.currentRound}-ci raund` : t.status === 'registration' ? 'qeydiyyat' : 'bitib'}</span>
              {t.place && <span className="badge badge-warn">{t.place}-ci yer</span>}
              {t.winner && !t.place && <span className="text-mint text-[12px]">Qalib: {t.winner}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function HistoryTab({ clan }) {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.clanProfile.history);
  useEffect(() => { dispatch(fetchClanHistory(clan.id)); }, [dispatch, clan.id]);
  if (items.length === 0) return <Empty compact Icon={History} title="Tarixçə boşdur" text="Döyüş, turnir və mövsüm nəticələri burada görünəcək." />;
  return (
    <div className="space-y-2">
      {items.map((h) => {
        const [label, cls] = RESULT[h.result] || [h.type === 'season' ? `${h.data && h.data.place}-ci yer` : 'Hadisə', 'badge-neutral'];
        return (
          <div key={h.id} className="row-item flex flex-wrap items-center justify-between gap-2 text-[14px]">
            <span className="font-semibold">{h.title}</span>
            <span className="text-tx3 text-[12px]">{fmtDate(h.createdAt)}</span>
            <span className={`badge ${cls}`}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function Trophies({ clan }) {
  const list = clan.trophies || [];
  const ach = clan.achievements || [];
  return (
    <div className="space-y-5">
      {list.length === 0 ? <p className="text-[14px] text-tx3">Hələ kubok qazanılmayıb. Mövsümü ilk 3-də bitirin və ya turnir finalına çıxın.</p> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {list.map((t, i) => (
            <div key={`${t.name}-${i}`} className="card-inner !p-4 text-center">
              <div className="text-[36px] leading-none mb-2">{t.place === 1 ? '🏆' : t.place === 2 ? '🥈' : '🥉'}</div>
              <p className="text-[13px] font-bold">{t.name}</p>
              <p className="text-[11px] text-tx3 mt-1">{t.kind === 'tournament' ? 'Turnir' : 'Mövsüm'} · {fmtDate(t.earnedAt)}</p>
            </div>
          ))}
        </div>
      )}
      <div>
        <h4 className="text-[15px] font-bold mb-2 inline-flex items-center gap-2"><Award size={16} className="text-warn" /> Nailiyyətlər ({ach.filter((a) => a.unlocked).length}/{ach.length})</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ach.map((a) => (
            <div key={a.code} className={`row-item !py-2 ${a.unlocked ? '' : 'opacity-45'}`}>
              <p className="text-[13px] font-bold">{a.unlocked ? '🏅' : '🔒'} {a.name}</p>
              <p className="text-[12px] text-tx3">{a.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ClanProfile() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { clan, loading, missing } = useSelector((s) => s.clanProfile);
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);
  const [tab, setTab] = useState('members');

  useEffect(() => {
    dispatch(fetchClanProfile(id));
    dispatch(fetchClanMembersList(id));
    return () => { dispatch(clearClanProfile()); };
  }, [dispatch, id]);

  const back = <Link to="/klans" className="inline-flex items-center gap-2 text-[14px] text-tx2 hover:text-white transition mb-5"><ArrowLeft size={16} /> Klanlar</Link>;

  if (missing) return <div className="page-wrap max-w-[1100px] flex-grow">{back}<Empty Icon={Shield} title="Klan tapılmadı" text="Klan dağıdılıb və ya link səhvdir." /></div>;
  if (!clan || String(clan.id) !== String(id)) return <div className="page-wrap max-w-[1100px] flex-grow">{back}{loading && <Loader2 className="animate-spin text-tx3" />}</div>;

  const v = clan.viewer || {};
  const perms = v.permissions || {};
  const st = clan.stats || {};
  const jb = clan.joinButton || {};
  const [policy] = JOIN_POLICY[clan.joinPolicy] || ['—'];
  const pct = clan.levelTo > clan.levelFrom ? Math.min(100, ((st.totalPoints - clan.levelFrom) / (clan.levelTo - clan.levelFrom)) * 100) : 0;

  const TABS = [
    ['members', 'Üzvlər', Users],
    ...(v.isMember ? [['announcements', 'Elanlar', Megaphone]] : []),
    ['battles', 'Döyüşlər', Swords],
    ['tournaments', 'Turnirlər', Medal],
    ['history', 'Tarixçə', History],
    ['trophies', 'Kuboklar', Trophy],
    ...(perms.editSettings || perms.invite ? [['settings', 'Parametrlər', Settings]] : []),
  ];
  const activeTab = TABS.some(([k]) => k === tab) ? tab : 'members';

  const openChat = () => { dispatch(setChatMode('clan')); navigate('/messages'); };
  const join = async () => { await dispatch(joinClan(clan.id)); dispatch(fetchClanProfile(id)); };

  return (
    <div className="page-wrap max-w-[1100px] flex-grow space-y-5">
      <div>{back}</div>

      <div className="card card-glow !p-0 overflow-hidden">
        <div className="h-[120px] md:h-[170px] bg-gradient-to-r from-deep via-violet/60 to-pink/50 relative">
          {isUrl(clan.coverUrl) && <img src={clan.coverUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        </div>
        <div className="p-5 md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-14 md:-mt-16">
            <div className="flex items-end gap-4 min-w-0">
              <div className="border-4 border-card rounded-2xl"><Avatar name={clan.name} url={clan.logoUrl} size={96} square /></div>
              <div className="min-w-0 pb-1">
                <h2 className="title-page truncate">{clan.name}</h2>
                <p className="text-[13px] text-tx3 inline-flex flex-wrap items-center gap-x-3">
                  <span>ID: {clan.publicId}</span>
                  <span className="inline-flex items-center gap-1">{clan.joinPolicy === 'closed' ? <Lock size={13} /> : <Unlock size={13} />} {policy}</span>
                  <span className="inline-flex items-center gap-1"><Crown size={13} className="text-warn" /> {clan.leader}</span>
                  {clan.minLevel > 1 && <span>Ən az {clan.minLevel}-ci səviyyə</span>}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {v.isMember ? (
                <>
                  <button onClick={openChat} className="btn btn-primary"><MessageCircle /> Klan çatı</button>
                  <button onClick={() => dispatch(openModal({ name: 'giftConfirm', props: { to: 'clan', clanId: clan.id } }))} className="btn btn-secondary"><Gift /> Klan fonduna hədiyyə</button>
                </>
              ) : (
                <>
                  {jb.visible && (jb.action === 'code'
                    ? <Link to="/klans" className="btn btn-secondary"><KeyRound /> Dəvət kodu ilə</Link>
                    : <button disabled={!jb.enabled} onClick={join} className="btn btn-primary" title={jb.reason || ''}>{jb.reason && !jb.enabled ? jb.reason : jb.action === 'join' ? 'Klana qoşul' : 'Müraciət et'}</button>)}
                  {myClan && ['leader', 'deputy'].includes(myClan.role) &&<button onClick={() => dispatch(openModal({ name: 'challenge', props: { type: 'clan', targetId: clan.id, name: clan.name } }))} className="btn btn-secondary"><Swords /> Döyüşə çağır</button>}
                  <button onClick={() => dispatch(openModal({ name: 'report', props: { targetType: 'clan', targetId: clan.id, label: clan.name } }))} aria-label="Klanı şikayət et" className="btn btn-secondary !px-3"><Flag /></button>
                </>
              )}
            </div>
          </div>

          {clan.description && <p className="text-[15px] text-tx2 mt-5 whitespace-pre-wrap break-words">{clan.description}</p>}
          {clan.rules && (
            <div className="card-inner !p-4 mt-4">
              <p className="text-[13px] font-bold text-warn mb-1">Klan qaydaları və qəbul şərtləri</p>
              <p className="text-[14px] text-tx2 whitespace-pre-wrap break-words">{clan.rules}</p>
            </div>
          )}

          <div className="mt-5">
            <div className="flex justify-between text-[12px] text-tx3 mb-1"><span>Səviyyə {clan.level}</span><span>{st.totalPoints} / {clan.levelTo} xal</span></div>
            <div className="h-2.5 rounded-full bg-field overflow-hidden"><div className="h-full bg-gradient-to-r from-pink to-violet" style={{ width: `${pct}%` }} /></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Stat Icon={Users} label="Üzvlər" value={`${clan.memberCount} / ${clan.maxMembers}`} tint="bg-cyan/15 text-cyan" />
        <Stat Icon={Trophy} label="Mövsüm xalı (sıra)" value={`${st.points} (#${st.rank})`} tint="bg-warn/15 text-warn" />
        <Stat Icon={Star} label="Reytinq" value={`${st.rating}${st.ratingRank ? ` (#${st.ratingRank})` : ''}`} tint="bg-pink/15 text-pink" />
        <Stat Icon={Shield} label="Q / M / H" value={`${st.wins} / ${st.losses} / ${st.draws}`} tint="bg-mint/15 text-mint" />
        <Stat Icon={Gift} label="Klan fondu" value={azn(clan.fund ? clan.fund.total : 0)} tint="bg-violet/20 text-[#b9a0ff]" />
      </div>
      {st.games > 0 && <p className="text-[13px] text-tx2 -mt-2">Qələbə faizi {st.winRate}% · ardıcıl qələbə {st.winStreak} (ən yaxşı {st.bestWinStreak}) · {clan.badges ? `${clan.badges.championships} çempionluq` : ''}</p>}

      <div className="card">
        <div className="flex flex-wrap gap-2 mb-5">
          {TABS.map(([k, l, Icon]) => (
            <button key={k} onClick={() => setTab(k)} className={`pill inline-flex items-center gap-2 ${activeTab === k ? 'pill-on' : ''}`}><Icon size={15} /> {l}</button>
          ))}
        </div>
        {activeTab === 'members' && <Members clan={clan} />}
        {activeTab === 'announcements' && <ClanAnnouncements clan={clan} />}
        {activeTab === 'battles' && <Battles clan={clan} />}
        {activeTab === 'tournaments' && <Tournaments clan={clan} />}
        {activeTab === 'history' && <HistoryTab clan={clan} />}
        {activeTab === 'trophies' && <Trophies clan={clan} />}
        {activeTab === 'settings' && <ClanSettings key={clan.id} clan={clan} />}
      </div>
    </div>
  );
}
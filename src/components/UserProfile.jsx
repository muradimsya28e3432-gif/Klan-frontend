import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, UserPlus, UserCheck, MessageSquare, Swords, Gift, Flag, Ban, Heart, Crown, MapPin, Trophy, Star, Medal, Users } from 'lucide-react';
import { toggleFollow } from '../redux/usersSlice';
import { sendFriendRequest } from '../redux/friendsSlice';
import { openPrivate } from '../redux/chatSlice';
import { openModal } from '../redux/uiSlice';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { ROLES } from '../utils/clan';
import { azn, fmtDate } from '../utils/money';
import GiftPanel from './GiftPanel';
import Avatar from './Avatar';
import Empty from './Empty';

// Başqa istifadəçinin profili (PDF §5): şəkil, ad, ID, ölkə/şəhər (icazə varsa), klan + rol + qoşulma tarixi,
// izləyicilər / dostlar, xal, səviyyə, reytinq, statistika, nailiyyət və medallar, hədiyyə kolleksiyası, sosial hərəkətlər
export default function UserProfile() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const meId = useSelector((s) => s.auth.user && s.auth.user.id);
  const { data: u, loading, error, reload } = useApi(`/users/${id}`);
  const perms = (u && u.permissions) || {};
  const ach = useApi(u && perms.viewAchievements ? `/users/${id}/achievements` : null);
  const gifts = useApi(u && perms.viewGifts ? `/gifts/users/${id}/collection` : null);
  const friends = useApi(u && perms.viewFriends ? `/users/${id}/friends` : null);

  useEffect(() => { if (params.get('gift') && u) document.getElementById('gift-box')?.scrollIntoView({ behavior: 'smooth' }); }, [params, u]);

  if (String(id) === String(meId)) return <Navigate to="/profile" replace />;
  const back = <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-[14px] text-tx2 hover:text-white mb-5"><ArrowLeft size={16} /> Geri</button>;
  if (loading && !u) return <div className="page-wrap max-w-[1000px] flex-grow">{back}<Empty loading /></div>;
  if (error || !u) return <div className="page-wrap max-w-[1000px] flex-grow">{back}<Empty Icon={Users} title="İstifadəçi tapılmadı" text={error} /></div>;

  const st = u.stats || {};
  const follow = async () => { await dispatch(toggleFollow(u.id)); reload(); };
  const addFriend = async () => { await dispatch(sendFriendRequest(u.id)); reload(); };
  const block = async () => {
    if (!window.confirm(u.blockedByMe ? `${u.username} blokdan çıxarılsın?` : `${u.username} bloklansın?`)) return;
    const r = await apiAction(dispatch, `/blocks/${u.id}`, { method: u.blockedByMe ? 'DELETE' : 'POST' }, u.blockedByMe ? 'Blokdan çıxarıldı' : 'Bloklandı');
    if (r.ok) reload();
  };

  return (
    <div className="page-wrap max-w-[1000px] flex-grow space-y-5">
      {back}
      <div className="card card-glow !p-6 md:!p-8">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={u.username} url={u.avatarUrl} size={110} />
          <div className="min-w-0 flex-1">
            <h2 className="title-page">{u.username}</h2>
            <p className="text-[13px] text-tx3 mt-1">ID: {u.publicId}</p>
            {u.bio && <p className="text-[14px] text-tx2 mt-2 whitespace-pre-wrap">{u.bio}</p>}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-tx2 mt-3">
              {(u.city || u.country) && <span className="inline-flex items-center gap-1"><MapPin size={14} className="text-cyan" /> {[u.city, u.country].filter(Boolean).join(', ')}</span>}
              {u.clan && <Link to={`/klans/${u.clan.id}`} className="inline-flex items-center gap-1 hover:text-white"><Crown size={14} className="text-warn" /> {u.clan.name} · {ROLES[u.clan.role] || 'Üzv'}{u.clan.joinedAt ? ` · ${fmtDate(u.clan.joinedAt)}` : ''}</Link>}
              <span>{u.followersCount} izləyici · {u.followingCount} izləyir · {u.friendsCount} dost</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-5">
          <button onClick={follow} disabled={u.blockedByMe} className={`btn btn-sm ${u.followed ? 'btn-secondary' : 'btn-primary'}`}>{u.followed ? <><UserCheck /> İzlənilir</> : <><UserPlus /> İzlə</>}</button>
          {u.friend.status === 'friends' ? <span className="badge badge-ok !h-[38px] !px-3"><Heart size={14} /> Dostsunuz</span>
            : u.friend.status === 'none' ? <button disabled={u.blockedByMe} onClick={addFriend} className="btn btn-secondary btn-sm"><Heart /> Dost ol</button>
              : <span className="badge badge-warn !h-[38px] !px-3">{u.friend.status === 'outgoing' ? 'İstək göndərilib' : 'Sizə istək göndərib — Profil → Dostlar'}</span>}
          <button disabled={!perms.message || u.blockedByMe} onClick={() => { dispatch(openPrivate({ id: u.id, username: u.username })); navigate('/messages'); }} className="btn btn-secondary btn-sm"><MessageSquare /> Mesaj</button>
          <button disabled={!perms.challenge || u.blockedByMe} onClick={() => dispatch(openModal({ name: 'challenge', props: { type: 'user', targetId: u.id, name: u.username } }))} className="btn btn-secondary btn-sm"><Swords /> Döyüşə çağır</button>
          <button onClick={() => dispatch(openModal({ name: 'report', props: { targetType: 'user', targetId: u.id, label: u.username } }))} className="btn btn-secondary btn-sm"><Flag /> Şikayət</button>
          <button onClick={block} className="btn btn-secondary btn-sm"><Ban /> {u.blockedByMe ? 'Blokdan çıxar' : 'Blokla'}</button>
        </div>
        {(!perms.message || !perms.challenge || !perms.gift) && !u.blockedByMe && (
          <p className="hint mt-2">Məxfilik: {[!perms.message && 'mesaj', !perms.challenge && 'çağırış', !perms.gift && 'hədiyyə'].filter(Boolean).join(', ')} qəbul etmir{u.friend.status !== 'friends' ? ' (və ya yalnız dostlardan)' : ''}.</p>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Səviyyə', u.level, Star, 'text-warn'], ['Mövsüm xalı', u.seasonPoints, Trophy, 'text-cyan'], ['Reytinq', u.rating, Crown, 'text-pink'], ['Qələbə / M / H', `${st.battleWins} / ${st.battleLosses} / ${st.battleDraws}`, Swords, 'text-mint']].map(([l, v, Icon, c]) => (
          <div key={l} className="card-inner !p-4"><p className="text-[12px] text-tx2 inline-flex items-center gap-1"><Icon size={13} className={c} /> {l}</p><p className="text-[20px] font-extrabold">{v}</p></div>
        ))}
      </div>
      <p className="text-[13px] text-tx2 -mt-2">{st.battles} döyüş · {st.winRate}% qələbə · seriya {st.winStreak} (ən yaxşı {st.bestWinStreak}) · {st.tournamentWins} turnir qələbəsi · {st.duelWins} duel qələbəsi</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <h3 className="title-card inline-flex items-center gap-2 mb-3"><Medal size={20} className="text-warn" /> Nailiyyət və medallar</h3>
          {!perms.viewAchievements ? <p className="text-[14px] text-tx3">Gizlidir.</p> : !ach.data ? <Empty loading compact /> : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {ach.data.medals.map((m) => <span key={`${m.season}-${m.place}`} className="badge badge-warn">🏅 Mövsüm {m.season} · {m.place}-ci yer</span>)}
                {ach.data.tournamentMedals.map((m) => <span key={`${m.tournamentId}-${m.place}`} className="badge badge-ok">🏆 Turnir · {m.place}-ci yer</span>)}
              </div>
              {ach.data.achievements.length === 0 ? <p className="text-[13px] text-tx3">Hələ nailiyyət yoxdur.</p> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{ach.data.achievements.map((a) => <div key={a.code} className="row-item !py-2 text-[13px]"><strong>🏅 {a.name}</strong><p className="text-[12px] text-tx3">{a.description}</p></div>)}</div>
              )}
              <p className="hint">{ach.data.achievements.length} / {ach.data.total} nailiyyət</p>
            </div>
          )}
        </div>
        <div className="card">
          <h3 className="title-card inline-flex items-center gap-2 mb-3"><Gift size={20} className="text-pink" /> Hədiyyə kolleksiyası</h3>
          {!perms.viewGifts ? <p className="text-[14px] text-tx3">Gizlidir.</p> : !gifts.data ? <Empty loading compact /> : gifts.data.items.length === 0 ? <p className="text-[14px] text-tx3">Hələ hədiyyə almayıb.</p> : (
            <>
              <p className="text-[13px] text-tx2 mb-2">{gifts.data.total} hədiyyə · {azn(gifts.data.totalValue)}</p>
              <div className="flex flex-wrap gap-2">{gifts.data.items.map((g) => <span key={`${g.category}-${g.sub}`} className="badge badge-neutral !h-9 !text-[13px]">{g.icon} × {g.count}</span>)}</div>
            </>
          )}
        </div>
      </div>

      {perms.viewFriends && friends.data && friends.data.length > 0 && (
        <div className="card">
          <h3 className="title-card mb-3">Dostlar ({friends.data.length})</h3>
          <div className="flex flex-wrap gap-2">{friends.data.map((f) => <Link key={f.id} to={`/users/${f.id}`} className="row-item !py-1.5 flex items-center gap-2 text-[13px]"><Avatar name={f.username} url={f.avatarUrl} size={26} /> {f.username}</Link>)}</div>
        </div>
      )}

      {perms.gift && !u.blockedByMe && (
        <div id="gift-box" className="card space-y-4">
          <GiftPanel title={`${u.username} üçün hədiyyə`} />
          <button onClick={() => dispatch(openModal({ name: 'giftConfirm', props: { to: 'user', userId: u.id } }))} className="btn btn-primary w-full"><Gift /> Davam et — təsdiq pəncərəsi</button>
        </div>
      )}
    </div>
  );
}
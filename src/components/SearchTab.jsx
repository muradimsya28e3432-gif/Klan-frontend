import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Users, Shield, MessageSquare, UserPlus, UserCheck, Loader2, SearchX, Crown, Heart, Ban, Swords, Gift, Flag, Clock } from 'lucide-react';
import { searchAll, toggleFollow } from '../redux/usersSlice';
import { joinClan } from '../redux/clansSlice';
import { sendFriendRequest } from '../redux/friendsSlice';
import { openPrivate } from '../redux/chatSlice';
import { openModal } from '../redux/uiSlice';
import { apiAction } from '../utils/apiAction';
import Avatar from './Avatar';
import Empty from './Empty';

const FILTERS = [['all', 'Hamısı'], ['users', 'İstifadəçilər'], ['clans', 'Klanlar']];
const FRIEND_LABEL = { friends: 'Dostunuz', outgoing: 'İstək göndərilib', incoming: 'Sizə istək göndərib' };

// PDF §10 "Axtarış": profil şəkli, ad, ID, klan, izləyici sayı və əsas hərəkətlər ardıcıl göstərilir.
// Ad, görünən ID (U.../K...) və ya daxili ID ilə axtarılır. Hərəkətlər backend-in "actions" sahəsinə (məxfilik) görə aktivdir.
export default function SearchTab() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { results, searching } = useSelector((s) => s.users);
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);
  const sent = useSelector((s) => s.friends.sent);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');

  const term = q.trim();
  const valid = term.length === 0 || term.length >= 2;

  useEffect(() => {
    if (!valid) return undefined;
    const t = setTimeout(() => dispatch(searchAll({ q: term, type: 'all' })), term ? 400 : 0);
    return () => clearTimeout(t);
  }, [term, valid, dispatch]);

  const run = () => { if (valid) dispatch(searchAll({ q: term, type: 'all' })); };
  const message = (u) => { dispatch(openPrivate({ id: u.id, username: u.username })); navigate('/messages'); };
  const join = async (id) => { await dispatch(joinClan(id)); run(); };
  const block = async (u) => {
    if (!window.confirm(`${u.username} bloklansın? Dostluq və izləmə silinəcək, bir-birinizə yaza bilməyəcəksiniz.`)) return;
    const r = await apiAction(dispatch, `/blocks/${u.id}`, { method: 'POST' }, `${u.username} bloklandı`);
    if (r.ok) run();
  };
  const friend = async (u) => { await dispatch(sendFriendRequest(u.id)); run(); };

  const allUsers = results ? results.users : [];
  const allClans = results ? results.clans : [];
  const users = type === 'clans' ? [] : allUsers;
  const clans = type === 'users' ? [] : allClans;
  const none = results && users.length === 0 && clans.length === 0;
  const countOf = (v) => (!results ? '' : v === 'users' ? ` (${allUsers.length})` : v === 'clans' ? ` (${allClans.length})` : ` (${allUsers.length + allClans.length})`);

  return (
    <div className="page-wrap flex-grow">
      <div className="max-w-[1000px] mx-auto">
        <div className="flex items-center gap-4 mb-2">
          <div className="icon-tile hidden sm:flex"><Search size={28} /></div>
          <div>
            <h2 className="title-page">İstifadəçi və <span className="text-pink">klan axtarışı</span></h2>
            <p className="text-sub mt-1">Ad və ya ID ilə axtarın (istifadəçi: U..., klan: K...).</p>
          </div>
        </div>

        <div className="card !p-[10px] !rounded-[22px] flex items-center gap-2 h-[72px] md:h-[84px] mt-6 mb-4 focus-within:border-violet focus-within:shadow-[0_0_0_4px_rgba(105,37,255,.2)]">
          <Users size={22} className="text-tx3 ml-3 md:ml-4 shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} maxLength={30} placeholder="Ad, U1234567 və ya K123456..." aria-label="Axtarış"
            className="flex-1 min-w-0 bg-transparent text-[16px] md:text-[17px] text-white outline-none px-2 placeholder:text-tx3" />
          <button onClick={run} disabled={searching || !valid} className="btn btn-primary h-[52px] md:h-[64px] w-[56px] md:w-[150px] !rounded-[16px] text-[17px] !px-0 shrink-0">
            {searching ? <Loader2 className="animate-spin" /> : <Search />} <span className="hidden md:inline">Axtar</span>
          </button>
        </div>
        {!valid && <p className="hint mb-3">Ən az 2 simvol yazın.</p>}

        <div className="flex flex-wrap items-center gap-2 mb-8">
          {FILTERS.map(([v, l]) => <button key={v} onClick={() => setType(v)} className={`pill ${type === v ? 'pill-on' : ''}`}>{l}{countOf(v)}</button>)}
          {searching && <Loader2 size={18} className="animate-spin text-tx3 ml-1" />}
        </div>

        {!results ? <Empty loading={searching} Icon={Search} title="Axtarışa başlayın" text="İstifadəçi və ya klan adını yazın." />
          : none ? <Empty Icon={SearchX} title="Nəticə tapılmadı" text={term ? 'Başqa ad və ya ID ilə yoxlayın. Gizli profillər yalnız ID ilə tapılır.' : 'Hələ heç nə yoxdur.'} /> : (
            <div className="space-y-8">
              {users.length > 0 && (
                <section>
                  <h3 className="title-section inline-flex items-center gap-2 mb-4"><Users size={22} className="text-cyan" /> İstifadəçilər <span className="text-[14px] text-tx3 font-semibold">({users.length})</span></h3>
                  <div className="space-y-3">
                    {users.map((u) => {
                      const a = u.actions || {};
                      const fs = a.friend ? a.friend.status : 'none';
                      const pendingSent = fs === 'outgoing' || sent.includes(u.id);
                      return (
                        <div key={u.id} className="card card-hover !p-4 md:!p-5 flex flex-wrap items-center justify-between gap-3">
                          <Link to={`/users/${u.id}`} className="flex items-center gap-4 min-w-0 group">
                            <Avatar name={u.username} url={u.avatarUrl} size={52} />
                            <div className="min-w-0">
                              <p className="text-[16px] font-bold truncate group-hover:underline">{u.username} <span className="text-[12px] text-tx3 font-normal">· Səviyyə {u.level}</span></p>
                              <p className="text-[13px] text-tx2">{u.clan ? u.clan.name : 'Klansız'} · {u.followersCount} izləyici · reytinq {u.rating}</p>
                              <p className="text-[12px] text-tx3">ID: {u.publicId || '—'}{fs !== 'none' ? ` · ${FRIEND_LABEL[fs]}` : ''}</p>
                            </div>
                          </Link>
                          <div className="flex flex-wrap gap-2">
                            <button onClick={() => dispatch(toggleFollow(u.id))} className={`btn btn-sm !h-10 ${u.followed ? 'btn-secondary' : 'btn-primary'}`}>{u.followed ? <><UserCheck /> İzlənilir</> : <><UserPlus /> İzlə</>}</button>
                            {fs === 'friends' ? <span className="badge badge-ok !h-10 !px-3"><Heart size={14} /> Dost</span>
                              : fs === 'incoming' ? <Link to="/profile" className="btn btn-green btn-sm !h-10"><Heart /> Cavab ver</Link>
                                : <button disabled={pendingSent} onClick={() => friend(u)} className="btn btn-secondary btn-sm !h-10">{pendingSent ? <><Clock /> Göndərilib</> : <><Heart /> Dost ol</>}</button>}
                            <button disabled={a.canMessage === false} title={a.canMessage === false ? 'Bu istifadəçi mesaj qəbul etmir' : ''} onClick={() => message(u)} className="btn btn-secondary btn-sm !h-10"><MessageSquare /> Mesaj</button>
                            <button disabled={a.canChallenge === false} title={a.canChallenge === false ? 'Çağırış qəbul etmir' : 'Döyüşə çağır'} onClick={() => dispatch(openModal({ name: 'challenge', props: { type: 'user', targetId: u.id, name: u.username } }))} className="btn btn-secondary btn-sm !h-10 !px-3" aria-label="Döyüşə çağır"><Swords /></button>
                            <button disabled={a.canGift === false} title={a.canGift === false ? 'Hədiyyə qəbul etmir' : 'Hədiyyə göndər'} onClick={() => navigate(`/users/${u.id}?gift=1`)} className="btn btn-secondary btn-sm !h-10 !px-3" aria-label="Hədiyyə göndər"><Gift /></button>
                            <button onClick={() => dispatch(openModal({ name: 'report', props: { targetType: 'user', targetId: u.id, label: u.username } }))} aria-label="Şikayət et" className="btn btn-secondary btn-sm !h-10 !px-3"><Flag /></button>
                            <button onClick={() => block(u)} aria-label="Blokla" className="btn btn-secondary btn-sm !h-10 !px-3"><Ban /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {clans.length > 0 && (
                <section>
                  <h3 className="title-section inline-flex items-center gap-2 mb-4"><Shield size={22} className="text-pink" /> Klanlar <span className="text-[14px] text-tx3 font-semibold">({clans.length})</span></h3>
                  <div className="space-y-3">
                    {clans.map((c) => (
                      <div key={c.id} className={`card card-hover !p-4 md:!p-5 flex flex-wrap items-center justify-between gap-3 ${c.joined ? 'card-glow' : ''}`}>
                        <Link to={`/klans/${c.id}`} className="flex items-center gap-4 min-w-0 group">
                          <Avatar name={c.name} url={c.logoUrl} size={52} square />
                          <div className="min-w-0">
                            <p className="text-[16px] font-bold truncate group-hover:underline">{c.name}</p>
                            <p className="text-[13px] text-tx2 inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span className="inline-flex items-center gap-1"><Crown size={14} className="text-warn" /> {c.leader || '—'}</span>
                              <span className="inline-flex items-center gap-1"><Users size={14} className="text-cyan" /> {c.memberCount} üzv</span>
                              <span>Reytinq {c.rating}</span>
                            </p>
                            <p className="text-[12px] text-tx3">ID: {c.publicId || '—'}</p>
                          </div>
                        </Link>
                        {c.joined ? <span className="badge badge-bad !bg-pink/15 !text-pink">Klanınızdır</span>
                          : !myClan && (c.joinPolicy === 'closed'
                            ? <Link to={`/klans/${c.id}`} className="btn btn-secondary btn-sm !h-10">Yalnız dəvətlə</Link>
                            : <button onClick={() => join(c.id)} className="btn btn-primary btn-sm !h-10">{c.joinPolicy === 'open' ? 'Klana qoşul' : 'Müraciət et'}</button>)}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
      </div>
    </div>
  );
}
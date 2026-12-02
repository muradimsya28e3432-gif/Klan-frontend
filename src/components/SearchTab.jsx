import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Search, Users, Shield, MessageSquare, UserPlus, UserCheck, Loader2, SearchX, Crown, Heart } from 'lucide-react';
import { searchAll, toggleFollow } from '../redux/usersSlice';
import { joinClan } from '../redux/clansSlice';
import { sendFriendRequest, fetchFriends } from '../redux/friendsSlice';
import { openPrivate } from '../redux/chatSlice';
import { initial } from '../utils/money';
import { Link } from 'react-router-dom'; // mövcud useNavigate import-u ilə birləşdirin
import { Ban } from 'lucide-react';       // mövcud lucide siyahısına əlavə edin
import { api } from '../api/client';
import { showToast } from '../redux/uiSlice';


const FILTERS = [['all', 'Hamısı'], ['users', 'İstifadəçilər'], ['clans', 'Klanlar']];

export default function SearchTab() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { results, searching } = useSelector((s) => s.users);
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);
  const meId = useSelector((s) => s.auth.user && s.auth.user.id);
  const { list: friends, sent } = useSelector((s) => s.friends);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');

  useEffect(() => { dispatch(fetchFriends()); }, [dispatch]);

  const term = q.trim();
  // boş = hamısı, 2+ simvol = axtarış; yalnız 1 simvol gözləyir
  const valid = term.length === 0 || term.length >= 2;

  // Həmişə "all" çəkilir, düymələr nəticəni client-də süzür (keçid ani olur)
  useEffect(() => {
    if (!valid) return undefined;
    // boş olanda dərhal, yazanda 400ms gözləyib axtarır
    const t = setTimeout(() => dispatch(searchAll({ q: term, type: 'all' })), term ? 400 : 0);
    return () => clearTimeout(t);
  }, [term, valid, dispatch]);

  const run = () => { if (valid) dispatch(searchAll({ q: term, type: 'all' })); };
  const message = (u) => { dispatch(openPrivate({ id: u.id, username: u.username })); navigate('/duel'); };
  const join = async (id) => { await dispatch(joinClan(id)); run(); }; // qoşulandan sonra nəticələr təzələnir
  const block = async (u) => {
  if (!window.confirm(`${u.username} bloklansın?`)) return;
  try { await api(`/users/${u.id}/block`, { method: 'POST' }); dispatch(showToast({ type: 'success', text: `${u.username} bloklandı` })); run(); }
  catch (e) { dispatch(showToast({ type: 'error', text: e.message })); }
};

  const allUsers = results ? results.users : [];
  const allClans = results ? results.clans : [];

  // seçilmiş düyməyə görə göstərilənlər
  const users = type === 'clans' ? [] : allUsers;
  const clans = type === 'users' ? [] : allClans;
  const none = results && users.length === 0 && clans.length === 0;

  const countOf = (v) => {
    if (!results) return '';
    if (v === 'users') return ` (${allUsers.length})`;
    if (v === 'clans') return ` (${allClans.length})`;
    return ` (${allUsers.length + allClans.length})`;
  };

  return (
    <div className="page-wrap flex-grow">
      <div className="max-w-[1000px] mx-auto">
        <div className="flex items-center gap-4 mb-2">
          <div className="icon-tile hidden sm:flex"><Search size={28} /></div>
          <div>
            <h2 className="title-page">İstifadəçi və <span className="text-pink">Klan Axtarışı</span></h2>
            <p className="text-sub mt-1">İstifadəçi adı və ya klan adı ilə axtarış et.</p>
          </div>
        </div>

        <div className="card !p-[10px] !rounded-[22px] flex items-center gap-2 h-[72px] md:h-[88px] mt-6 mb-4 focus-within:border-violet focus-within:shadow-[0_0_0_4px_rgba(105,37,255,.2)]">
          <Users size={22} className="text-tx3 ml-3 md:ml-4 shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} maxLength={30} placeholder="Ad və ya klan yazın..."
            className="flex-1 min-w-0 bg-transparent text-[16px] md:text-[17px] text-white outline-none px-2 placeholder:text-tx3" />
          <button onClick={run} disabled={searching || !valid} className="btn btn-primary h-[52px] md:h-[68px] w-[56px] md:w-[155px] !rounded-[16px] text-[17px] !px-0 shrink-0">
            {searching ? <Loader2 className="animate-spin" /> : <Search />} <span className="hidden md:inline">Axtar</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-8">
          {FILTERS.map(([v, l]) => (
            <button key={v} onClick={() => setType(v)} className={`pill ${type === v ? 'pill-on' : ''}`}>
              {l}{countOf(v)}
            </button>
          ))}
          {searching && <Loader2 size={18} className="animate-spin text-tx3 ml-1" />}
        </div>

        {!results ? (
          <div className="card text-center py-12">
            {searching ? <Loader2 size={56} className="mx-auto text-violet mb-4 animate-spin" /> : <Search size={56} className="mx-auto text-violet mb-4" />}
            <p className="text-sub">{searching ? 'Yüklənir...' : 'Axtarış üçün ən az 2 simvol daxil edin.'}</p>
          </div>
        ) : none ? (
          <div className="card text-center py-12">
            <SearchX size={56} className="mx-auto text-violet mb-4" />
            <p className="title-card">Nəticə tapılmadı</p>
            <p className="text-sub mt-1">{term ? 'Başqa ad ilə yenidən yoxlayın.' : 'Hələ heç nə yoxdur.'}</p>
          </div>
        ) : (
          <div className="space-y-8">
            {users.length > 0 && (
              <section>
                <h3 className="title-section inline-flex items-center gap-2 mb-4"><Users size={22} className="text-cyan" /> İstifadəçilər <span className="text-[14px] text-tx3 font-semibold">({users.length})</span></h3>
                <div className="space-y-3">
                  {users.map((u) => (
                    <div key={u.id} className="card card-hover !p-4 md:!p-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-12 h-12 rounded-full bg-pink border-2 border-pink2 font-bold flex items-center justify-center shrink-0">{initial(u.username)}</div>
                        <div className="min-w-0">
                          <p className="text-[16px] font-bold truncate">{u.username}</p>
                          <p className="text-[13px] text-tx2">{u.clan ? u.clan.name : 'Klansız'} · {u.followersCount} izləyici</p>
                          <p className="text-[12px] text-tx3">ID: {String(u.id).slice(-6)}</p>
                        </div>
                      </div>
                      {u.id !== meId && (
                        <div className="flex gap-2">
                          <button onClick={() => message(u)} className="btn btn-secondary btn-sm !h-11"><MessageSquare /> Mesaj</button>
                          {friends.some((f) => String(f.id) === String(u.id)) ? (
                            <span className="badge badge-ok !h-11 !px-4"><Heart size={14} /> Dostunuz</span>
                          ) : (
                            <button disabled={sent.includes(u.id)} onClick={() => dispatch(sendFriendRequest(u.id))} className="btn btn-secondary btn-sm !h-11"><Heart /> {sent.includes(u.id) ? 'İstək göndərilib' : 'Dost ol'}</button>
                          )}
                          <button onClick={() => dispatch(toggleFollow(u.id))}
                            className={`btn btn-sm !h-11 ${u.followed ? 'btn-secondary' : 'btn-primary'}`}>{u.followed ? <><UserCheck /> İzlənilir</> : <><UserPlus /> İzlə</>}</button>
                            <button onClick={() => block(u)} aria-label="Blokla" className="btn btn-secondary btn-sm !h-11 !px-3"><Ban /></button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {clans.length > 0 && (
              <section>
                <h3 className="title-section inline-flex items-center gap-2 mb-4"><Shield size={22} className="text-pink" /> Klanlar <span className="text-[14px] text-tx3 font-semibold">({clans.length})</span></h3>
                <div className="space-y-3">
                  {clans.map((c) => (
                    <div key={c.id} className={`card card-hover !p-4 md:!p-5 flex flex-wrap items-center justify-between gap-3 ${c.joined ? 'card-glow' : ''}`}>
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-violet/25 border border-violet/50 text-[#c9b6ff] font-extrabold text-[20px] flex items-center justify-center shrink-0">{(c.name || '?').charAt(0).toUpperCase()}</div>
                        <div className="min-w-0">
                          <p className="text-[16px] font-bold truncate">{c.name}</p>
                          <p className="text-[13px] text-tx2 inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center gap-1"><Crown size={14} className="text-warn" /> {c.leader || '—'}</span>
                            <span className="inline-flex items-center gap-1"><Users size={14} className="text-cyan" /> {c.memberCount} üzv</span>
                          </p>
                          <p className="text-[12px] text-tx3">ID: {String(c.id).slice(-6)}</p>
                        </div>
                      </div>
                      {c.joined ? (
                        <span className="badge badge-bad !bg-pink/15 !text-pink">Klanınızdır</span>
                      ) : (
                        !myClan && <button onClick={() => join(c.id)} className="btn btn-primary btn-sm !h-11">Klana qoşul</button>
                      )}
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
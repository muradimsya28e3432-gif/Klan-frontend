import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, UserPlus, Gift, Crown, Wallet, Coins, Loader2, X, MapPin, User, Settings, ShieldCheck, Pencil, Copy } from 'lucide-react';
import { fetchProfile } from '../redux/usersSlice';
import { openModal, showToast } from '../redux/uiSlice';
import { api } from '../api/client';
import ProgressCard from './ProgressCard';
import FriendsPanel from './FriendsPanel';
import ProfileSettings from './ProfileSettings';
import ProfileEdit from './ProfileEdit';
import SecurityPanel from './SecurityPanel';
import Avatar from './Avatar';
import { ROLES } from '../utils/clan';
import { azn, fmtDate } from '../utils/money';

const TITLES = { followers: 'İzləyicilər', following: 'İzlədiklərim', gifts: 'Döyüşlərə atdığım hədiyyələr' };
const TABS = [['overview', 'Profil', User], ['edit', 'Redaktə', Pencil], ['settings', 'Parametrlər', Settings], ['security', 'Təhlükəsizlik', ShieldCheck]];

function Stat({ Icon, label, value, color = 'text-white', tint, active, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`card-inner min-h-[96px] flex items-center gap-4 !p-[18px] text-left w-full transition hover:-translate-y-0.5 hover:border-line2 ${active ? '!border-pink shadow-[0_0_24px_-6px_rgba(255,0,102,.6)]' : ''}`}>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${tint}`}><Icon size={24} /></div>
      <div className="min-w-0">
        <p className="text-[14px] text-tx2">{label}</p>
        <p className={`text-[22px] md:text-[26px] font-extrabold leading-tight truncate ${color}`}>{value}</p>
      </div>
    </button>
  );
}

function DetailPanel({ view, onClose }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    setItems(null); setError('');
    api(`/users/me/${view}`).then((d) => { if (!cancelled) setItems(Array.isArray(d) ? d : []); }).catch((e) => { if (!cancelled) { setError(e.message); setItems([]); } });
    return () => { cancelled = true; };
  }, [view]);

  return (
    <div className="mt-5 card-inner text-left !p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="title-card">{TITLES[view]} {items && !error && <span className="text-[14px] text-tx3 font-semibold">({items.length})</span>}</h3>
        <button onClick={onClose} aria-label="Bağla" className="text-tx3 hover:text-white transition p-1"><X size={20} /></button>
      </div>
      {items === null && <div className="flex justify-center py-6"><Loader2 className="animate-spin text-tx3" /></div>}
      {error && <p className="text-[14px] text-danger">{error}</p>}
      {items && !error && items.length === 0 && <p className="text-[14px] text-tx3">{view === 'followers' ? 'Hələ izləyiciniz yoxdur.' : view === 'following' ? 'Hələ heç kimi izləmirsiniz.' : 'Hələ hədiyyə atmamısınız.'}</p>}
      {items && items.length > 0 && (
        <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
          {view !== 'gifts' && items.map((u) => (
            <Link key={u.id} to={`/users/${u.id}`} className="row-item flex items-center gap-3 hover:border-line2">
              <Avatar name={u.username} url={u.avatarUrl} size={40} />
              <div className="min-w-0"><p className="text-[15px] font-bold truncate">{u.username}</p><p className="text-[12px] text-tx3">{u.clan ? u.clan.name : 'Klansız'} · Səviyyə {u.level}</p></div>
            </Link>
          ))}
          {view === 'gifts' && items.map((t) => (
            <div key={t.id} className="row-item flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[14px]">
              <div className="min-w-0"><p className="font-semibold inline-flex items-center gap-2"><Gift size={16} className="text-pink shrink-0" /> {t.giftName || 'Hədiyyə'}</p>{t.sideName && <p className="text-[12px] text-tx3 mt-0.5">{t.sideName} tərəfinə</p>}</div>
              <span className="text-tx3">{fmtDate(t.createdAt)}</span>
              <span className="font-bold text-mint">{azn(t.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Öz profilim (PDF §5): şəxsi məlumatlar, statistika, nailiyyətlər, dostlar və parametrlər
export default function ProfileTab() {
  const dispatch = useDispatch();
  const me = useSelector((s) => s.users.me);
  const balance = useSelector((s) => s.wallet.balance);
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview';
  const [view, setView] = useState(null);

  useEffect(() => { dispatch(fetchProfile()); }, [dispatch]);
  const setTab = (k) => setParams(k === 'overview' ? {} : { tab: k }, { replace: true });
  const copyId = async () => { try { await navigator.clipboard.writeText(me.publicId); dispatch(showToast({ type: 'success', text: 'ID kopyalandı' })); } catch { /* keç */ } };

  if (!me) return <div className="page-wrap flex-grow"><Loader2 className="animate-spin text-tx3" /></div>;
  const st = me.stats || {};

  return (
    <div className="page-wrap flex-grow">
      <div className="card card-glow max-w-[1050px] mx-auto !p-5 sm:!p-8 !rounded-[26px] bg-gradient-to-b from-[#161b4a] to-[#101632]">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <Avatar name={me.username} url={me.avatarUrl} size={128} className="shadow-[0_0_44px_-4px_rgba(255,0,102,.7)]" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[26px] md:text-[32px] font-extrabold">{me.username}</h2>
            <button onClick={copyId} className="text-[13px] text-tx3 inline-flex items-center gap-1.5 hover:text-white">ID: {me.publicId} <Copy size={13} /></button>
            {me.bio && <p className="text-[14px] text-tx2 mt-2 whitespace-pre-wrap">{me.bio}</p>}
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
              <span className="badge badge-neutral !h-8"><Crown size={14} className="text-warn" /> {me.clan ? `${me.clan.name} · ${ROLES[me.clan.role] || 'Üzv'}` : 'Klansız'}</span>
              {(me.city || me.country) && <span className="badge badge-neutral !h-8"><MapPin size={14} className="text-cyan" /> {[me.city, me.country].filter(Boolean).join(', ')}{me.locationHidden ? ' (gizli)' : ''}</span>}
              <span className="badge badge-neutral !h-8">Reytinq {me.rating} · {st.battles} döyüş · {st.winRate}%</span>
              {!me.city && <button onClick={() => setTab('edit')} className="badge badge-warn !h-8">Şəhərinizi seçin →</button>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-6 border-t border-line pt-5">
          {TABS.map(([k, l, Icon]) => <button key={k} onClick={() => setTab(k)} className={`pill inline-flex items-center gap-2 ${tab === k ? 'pill-on' : ''}`}><Icon size={15} /> {l}</button>)}
        </div>

        {tab === 'overview' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <Stat Icon={Users} label="İzləyicilər" value={me.followersCount} tint="bg-cyan/15 text-cyan" active={view === 'followers'} onClick={() => setView(view === 'followers' ? null : 'followers')} />
              <Stat Icon={UserPlus} label="İzlədiklərim" value={me.followingCount} tint="bg-violet/20 text-[#b9a0ff]" active={view === 'following'} onClick={() => setView(view === 'following' ? null : 'following')} />
              <Stat Icon={Gift} label="Atılan hədiyyələr" value={azn(me.totalGifted)} color="text-mint" tint="bg-mint/15 text-mint" active={view === 'gifts'} onClick={() => setView(view === 'gifts' ? null : 'gifts')} />
            </div>
            {view && <DetailPanel view={view} onClose={() => setView(null)} />}
            <ProgressCard />
            <FriendsPanel />
            <div className="mt-5 card-balance flex flex-wrap items-center justify-between gap-4 text-left">
              <div className="flex items-center gap-4">
                <Coins size={40} className="text-warn" />
                <div><p className="text-[15px] text-tx2">Real balans</p><p className="text-[24px] md:text-[28px] font-extrabold text-mint leading-tight">{azn(balance)}</p></div>
              </div>
              <button onClick={() => dispatch(openModal('topUp'))} className="btn btn-primary h-[52px] w-full sm:w-auto sm:min-w-[240px]"><Wallet /> Balans artır</button>
            </div>
          </>
        )}
        {tab === 'edit' && <ProfileEdit me={me} />}
        {tab === 'settings' && <ProfileSettings />}
        {tab === 'security' && <SecurityPanel />}
      </div>
    </div>
  );
}
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink, Link } from 'react-router-dom';
import { House, Zap, Swords, Shield, Medal, Trophy, Search, MessageCircle, Users, Gift, ShoppingBag, Wallet, User, Settings, LogOut, Plus, LifeBuoy, LayoutGrid, X } from 'lucide-react';
import { logoutServer } from '../redux/authSlice';
import { openModal } from '../redux/uiSlice';
import { azn } from '../utils/money';
import Avatar from './Avatar';
import NotificationBell from './NotificationBell';

export const TABS = [
  { id: 'home', label: 'Ana səhifə', short: 'Ana', Icon: House, main: true },
  { id: 'duel', label: 'Canlı duel', short: 'Duel', Icon: Zap },
  { id: 'battles', label: 'Döyüşlər', short: 'Döyüş', Icon: Swords, main: true },
  { id: 'klans', label: 'Klanlar', short: 'Klanlar', Icon: Shield, main: true },
  { id: 'tournaments', label: 'Turnirlər', short: 'Turnir', Icon: Medal },
  { id: 'rank', label: 'Reytinq', short: 'Reytinq', Icon: Trophy },
  { id: 'search', label: 'Axtarış', short: 'Axtarış', Icon: Search },
  { id: 'messages', label: 'Mesajlar', short: 'Mesaj', Icon: MessageCircle, main: true },
  { id: 'community', label: 'İcma', short: 'İcma', Icon: Users },
  { id: 'gifts', label: 'Hədiyyələr', short: 'Hədiyyə', Icon: Gift },
  { id: 'shop', label: 'Mağaza', short: 'Mağaza', Icon: ShoppingBag },
  { id: 'wallet', label: 'Pul kisəsi', short: 'Pul', Icon: Wallet },
  { id: 'profile', label: 'Profil', short: 'Profil', Icon: User },
  { id: 'support', label: 'Dəstək', short: 'Dəstək', Icon: LifeBuoy },
  { id: 'admin', label: 'Admin', short: 'Admin', Icon: Settings, staff: true },
];

const isStaff = (u) => u && (u.role === 'admin' || u.role === 'moderator');

export default function Header() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const balance = useSelector((s) => s.wallet.balance);
  const unreadChat = useSelector((s) => s.chat.unread.total || 0);
  const [menu, setMenu] = useState(false); // mobil: "Hamısı" paneli
  const tabs = TABS.filter((t) => !t.staff || isStaff(user));
  const mainTabs = tabs.filter((t) => t.main);

  const desktopCls = ({ isActive }) => `nav-pill shrink-0 !px-3 2xl:!px-4 relative ${isActive ? 'on' : ''}`;
  const mobileCls = ({ isActive }) => `relative flex flex-col items-center justify-center gap-1 flex-1 min-w-0 py-1.5 rounded-xl text-[11px] font-semibold transition ${isActive ? 'text-pink' : 'text-tx3'}`;
  const badge = (t) => (t.id === 'messages' && unreadChat > 0
    ? <span className="absolute -top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-pink text-white text-[10px] font-bold flex items-center justify-center">{unreadChat > 99 ? '99+' : unreadChat}</span> : null);

  return (
    <>
      {/* PDF §10: loqo ilə balans arasında məsafə; dar ekranda menyu üfüqi sürüşür, elementlər üst-üstə düşmür */}
      <header className="sticky top-0 z-40 h-[64px] md:h-[84px] px-3 md:px-6 flex items-center gap-3 md:gap-6 bg-bg2/95 backdrop-blur border-b border-line">
        <Link to="/home" className="text-[24px] md:text-[32px] font-extrabold tracking-tight leading-none text-pink shrink-0 mr-auto md:mr-0">
          KLAN<span className="text-white">.AZ</span>
        </Link>

        <nav className="hidden md:flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto py-1" aria-label="Əsas menyu">
          {tabs.map((t) => (
            <NavLink key={t.id} to={`/${t.id}`} className={desktopCls} title={t.label}>
              <t.Icon />
              <span className="hidden 2xl:inline">{t.label}</span>
              {badge(t)}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 md:gap-3 shrink-0 pl-2 md:pl-4 border-l border-line">
          <Link to="/wallet" className="hidden sm:flex flex-col items-end leading-tight" title="Real balans (AZN)">
            <span className="text-[11px] text-tx3">Balans</span>
            <strong className="text-mint font-bold text-[14px] md:text-[17px] whitespace-nowrap">{azn(balance)}</strong>
          </Link>
          <button onClick={() => dispatch(openModal('topUp'))} className="btn btn-green !h-[38px] md:!h-[42px] !px-3 md:!px-4 !rounded-[12px]" aria-label="Balans artır">
            <Plus /> <span className="hidden md:inline">Artır</span>
          </button>
          <NotificationBell />
          <Link to="/profile" className="hidden sm:block" title={user?.username}><Avatar name={user?.username} url={user?.avatarUrl} size={42} /></Link>
          <button onClick={() => dispatch(logoutServer())} className="hidden md:flex items-center gap-1.5 text-[14px] font-semibold text-pink hover:brightness-125 transition p-1" aria-label="Çıxış">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Mobil alt menyu: 4 əsas bölmə + "Hamısı" (PDF §10: bütün bölmələr əlçatan, məzmunu örtmür — Home.jsx-də pb var) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 flex px-1 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] bg-bg2/95 backdrop-blur border-t border-line" aria-label="Mobil menyu">
        {mainTabs.map((t) => (
          <NavLink key={t.id} to={`/${t.id}`} className={mobileCls} onClick={() => setMenu(false)}>
            <t.Icon size={21} />
            {t.short}
            {badge(t)}
          </NavLink>
        ))}
        <button onClick={() => setMenu(!menu)} className={`flex flex-col items-center justify-center gap-1 flex-1 py-1.5 text-[11px] font-semibold ${menu ? 'text-pink' : 'text-tx3'}`} aria-expanded={menu}>
          {menu ? <X size={21} /> : <LayoutGrid size={21} />} Hamısı
        </button>
      </nav>

      {menu && (
        <div className="md:hidden fixed inset-0 z-30 bg-bg/80 backdrop-blur-sm" onClick={() => setMenu(false)}>
          <div className="absolute bottom-[68px] inset-x-2 card modal-card !p-3 grid grid-cols-4 gap-2" onClick={(e) => e.stopPropagation()}>
            <div className="col-span-4 flex items-center justify-between px-1 pb-1">
              <span className="text-[13px] text-tx2">Balans: <strong className="text-mint">{azn(balance)}</strong></span>
              <button onClick={() => dispatch(logoutServer())} className="text-[13px] font-semibold text-pink inline-flex items-center gap-1"><LogOut size={15} /> Çıxış</button>
            </div>
            {tabs.map((t) => (
              <NavLink key={t.id} to={`/${t.id}`} onClick={() => setMenu(false)}
                className={({ isActive }) => `flex flex-col items-center gap-1 rounded-xl py-2.5 text-[11px] font-semibold ${isActive ? 'bg-pink/15 text-pink' : 'bg-field text-tx2'}`}>
                <t.Icon size={20} /> {t.short}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, X, Settings2 } from 'lucide-react';
import { fetchNotifications, markNotificationsRead, removeNotification, clearNotifications } from '../redux/notificationsSlice';
import { CATEGORIES } from '../utils/notifyPrefs';
import { fmtDate } from '../utils/money';
import Empty from './Empty';

// Bildirişə klikləyəndə hara aparılsın (data backend-dən gəlir)
function targetOf(n) {
  const d = n.data || {};
  if (n.category === 'message' && d.userId) return { to: '/messages', userId: d.userId };
  if (d.duelId) return { to: `/battles/${d.duelId}` };
  if (d.tournamentId) return { to: '/tournaments' };
  if (d.postId) return { to: '/community' };
  if (d.clanId) return { to: `/klans/${d.clanId}` };
  if (d.ticketId) return { to: '/support' };
  if (n.category === 'transaction' || d.payoutId || d.orderId) return { to: '/wallet' };
  if (n.category === 'invite') return { to: '/profile' };
  if (n.category === 'security') return { to: '/profile?tab=security' };
  if (d.userId) return { to: `/users/${d.userId}` };
  return null;
}

// PDF §10: bildirişlər ayrı kateqoriyalarda — başlıqdakı zəng ikonu + açılan panel
export default function NotificationBell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, unread, byCategory, category, loading } = useSelector((s) => s.notifications);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => { if (open) dispatch(fetchNotifications({ category })); }, [open, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const pick = (c) => dispatch(fetchNotifications({ category: c }));
  const go = (n) => {
    if (!n.read) dispatch(markNotificationsRead({ ids: [n.id] }));
    const t = targetOf(n);
    setOpen(false);
    if (t) navigate(t.to);
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-label={`Bildirişlər${unread ? ` (${unread} oxunmamış)` : ''}`} aria-expanded={open}
        className="relative w-[38px] h-[38px] md:w-[44px] md:h-[44px] rounded-xl bg-field border border-line2 flex items-center justify-center text-tx2 hover:text-white transition">
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-pink text-white text-[11px] font-bold flex items-center justify-center">{unread > 99 ? '99+' : unread}</span>
        )}
      </button>

      {open && (
        <div className="fixed md:absolute inset-x-2 md:inset-x-auto top-[70px] md:top-[54px] md:right-0 z-50 md:w-[420px] card modal-card !p-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-line">
            <p className="font-bold text-[16px]">Bildirişlər {unread > 0 && <span className="text-pink text-[13px]">· {unread} yeni</span>}</p>
            <div className="flex items-center gap-1">
              <button onClick={() => dispatch(markNotificationsRead(category ? { category } : { all: true }))} title="Hamısını oxunmuş et" className="p-2 text-tx3 hover:text-mint"><CheckCheck size={18} /></button>
              <button onClick={() => { if (window.confirm('Oxunmuş bildirişlər silinsin?')) dispatch(clearNotifications(false)); }} title="Oxunmuşları sil" className="p-2 text-tx3 hover:text-danger"><Trash2 size={18} /></button>
              <button onClick={() => { setOpen(false); navigate('/profile?tab=settings'); }} title="Bildiriş parametrləri" className="p-2 text-tx3 hover:text-white"><Settings2 size={18} /></button>
              <button onClick={() => setOpen(false)} aria-label="Bağla" className="p-2 text-tx3 hover:text-white"><X size={18} /></button>
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto px-3 py-2.5 border-b border-line">
            <button onClick={() => pick('')} className={`pill shrink-0 !h-8 !px-3 !text-[12px] ${!category ? 'pill-on' : ''}`}>Hamısı</button>
            {CATEGORIES.map(([k, l]) => (
              <button key={k} onClick={() => pick(k)} className={`pill shrink-0 !h-8 !px-3 !text-[12px] ${category === k ? 'pill-on' : ''}`}>
                {l}{byCategory[k] ? ` (${byCategory[k]})` : ''}
              </button>
            ))}
          </div>

          <div className="max-h-[60vh] md:max-h-[440px] overflow-y-auto p-2 space-y-1.5">
            {loading && items.length === 0 ? <Empty loading compact /> : items.length === 0 ? (
              <Empty compact Icon={Bell} title="Bildiriş yoxdur" text="Mesaj, dəvət, döyüş və əməliyyat bildirişləri burada görünəcək." />
            ) : items.map((n) => (
              <div key={n.id} className={`rounded-xl px-3 py-2.5 flex gap-3 items-start transition ${n.read ? 'bg-transparent' : 'bg-pink/10 border border-pink/25'}`}>
                <button onClick={() => go(n)} className="flex-1 min-w-0 text-left">
                  <p className="text-[14px] font-semibold leading-snug break-words">{n.title}{n.count > 1 ? ` (${n.count})` : ''}</p>
                  {n.body && <p className="text-[12px] text-tx2 mt-0.5 line-clamp-2 break-words">{n.body}</p>}
                  <p className="text-[11px] text-tx3 mt-1">{fmtDate(n.updatedAt || n.createdAt)}</p>
                </button>
                <button onClick={() => dispatch(removeNotification(n.id))} aria-label="Sil" className="p-1 text-tx3 hover:text-danger shrink-0"><X size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
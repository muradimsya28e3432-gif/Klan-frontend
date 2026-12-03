import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MessageCircle } from 'lucide-react';
import { fetchFriends } from '../redux/friendsSlice';
import { openPrivate, loadConversations } from '../redux/chatSlice';
import ChatPanel from './ChatPanel';
import Avatar from './Avatar';

// Mesajlar (PDF §8): söhbətlər siyahısı (son mesaj + oxunmamış say) + ümumi / klan / qrup / şəxsi çat
export default function MessagesTab() {
  const dispatch = useDispatch();
  const friends = useSelector((s) => s.friends.list);
  const { target, conversations, unread } = useSelector((s) => s.chat);

  useEffect(() => { dispatch(fetchFriends()); dispatch(loadConversations()); }, [dispatch]);
  useEffect(() => { dispatch(loadConversations()); }, [dispatch, unread.total]); // yeni mesaj gələndə sıra yenilənir

  // söhbət olmayan dostlar da siyahıya düşsün
  const convIds = new Set(conversations.map((c) => String(c.userId)));
  const rows = [
    ...conversations.map((c) => ({ id: String(c.userId), username: c.username, avatarUrl: c.avatarUrl, last: c.lastMessage, unread: c.unread })),
    ...friends.filter((f) => !convIds.has(String(f.id))).map((f) => ({ id: String(f.id), username: f.username, avatarUrl: f.avatarUrl, last: null, unread: 0 })),
  ];

  return (
    <div className="page-wrap max-w-[1200px] flex-grow">
      <div className="flex items-center gap-4 mb-5">
        <div className="icon-tile"><MessageCircle size={28} /></div>
        <div>
          <h2 className="title-page">Mesaj<span className="text-pink">lar</span></h2>
          <p className="text-sub mt-1">Şəxsi, qrup, klan və ümumi çatlar.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 items-start">
        <div className="card !p-3 lg:max-h-[640px] overflow-y-auto">
          <p className="text-[13px] font-semibold text-tx2 px-2 py-1">Söhbətlər</p>
          {rows.length === 0 ? <p className="text-[13px] text-tx3 px-2 py-3">Hələ söhbət yoxdur. Axtarışdan istifadəçi tapıb "Mesaj" düyməsini basın.</p> : (
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
              {rows.map((c) => {
                const on = target && String(target.id) === c.id;
                return (
                  <button key={c.id} onClick={() => dispatch(openPrivate({ id: c.id, username: c.username }))}
                    className={`shrink-0 lg:w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${on ? 'bg-pink/15 border border-pink/40' : 'hover:bg-field border border-transparent'}`}>
                    <Avatar name={c.username} url={c.avatarUrl} size={38} />
                    <span className="min-w-0 flex-1 hidden lg:block">
                      <span className="block text-[14px] font-bold truncate">{c.username}</span>
                      <span className="block text-[12px] text-tx3 truncate">{c.last ? c.last.text : 'Dost · söhbətə başlayın'}</span>
                    </span>
                    <span className="lg:hidden text-[13px] font-semibold">{c.username}</span>
                    {c.unread > 0 && <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-pink text-[11px] font-bold flex items-center justify-center">{c.unread}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <ChatPanel full />
      </div>
    </div>
  );
}
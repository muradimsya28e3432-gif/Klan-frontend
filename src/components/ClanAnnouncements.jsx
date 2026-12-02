import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Send, Loader2, Trash2, Megaphone } from 'lucide-react';
import { fetchAnnouncements, postAnnouncement, deleteAnnouncement } from '../redux/clanProfileSlice';
import { canManage } from '../utils/clan';
import { fmtDate } from '../utils/money';

const authorOf = (a) => (a.author && a.author.username) || a.authorName || a.username || 'Klan';

// Klan elanları: hamı oxuyur, yalnız lider və köməkçi yazır/silir
export default function ClanAnnouncements({ clan }) {
  const dispatch = useDispatch();
  const list = useSelector((s) => s.clanProfile.announcements);
  const manage = canManage(clan.myRole);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { dispatch(fetchAnnouncements(clan.id)); }, [dispatch, clan.id]);

  const post = async () => {
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    const r = await dispatch(postAnnouncement({ id: clan.id, text: t }));
    setBusy(false);
    if (postAnnouncement.fulfilled.match(r)) setText('');
  };
  const remove = (a) => { if (window.confirm('Elan silinsin?')) dispatch(deleteAnnouncement({ id: clan.id, annId: a.id })); };

  return (
    <div className="space-y-4">
      {manage && (
        <div className="space-y-3">
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Üzvlər üçün elan yazın..." className="input !h-24 py-3 resize-none" />
          <div className="flex items-center justify-between gap-3">
            <span className="hint">{text.length}/500</span>
            <button onClick={post} disabled={busy || !text.trim()} className="btn btn-primary">
              {busy ? <Loader2 className="animate-spin" /> : <Send />} Elan yerləşdir
            </button>
          </div>
        </div>
      )}

      {list.length === 0 ? (
        <div className="text-center py-8">
          <Megaphone size={40} className="mx-auto text-violet mb-3" />
          <p className="text-[14px] text-tx3">{manage ? 'Hələ elan yoxdur. İlk elanı siz yazın.' : 'Klan rəhbərliyi hələ elan yazmayıb.'}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {list.map((a) => (
            <div key={a.id} className="row-item space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] text-tx3"><strong className="text-pink">{authorOf(a)}</strong> · {a.createdAt ? fmtDate(a.createdAt) : ''}</p>
                {manage && <button onClick={() => remove(a)} aria-label="Sil" className="text-tx3 hover:text-danger transition p-1"><Trash2 size={16} /></button>}
              </div>
              <p className="text-[14px] text-tx whitespace-pre-wrap break-words">{a.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Megaphone, Send, Trash2, Loader2 } from 'lucide-react';
import { fetchAnnouncements, postAnnouncement, deleteAnnouncement } from '../redux/clanProfileSlice';
import { canManage } from '../utils/clan';
import { fmtDate } from '../utils/money';

const authorOf = (a) => (a.author && a.author.username) || a.authorName || a.username || 'Rəhbər';

// Klan elanları: hamı oxuya bilir, yalnız lider və köməkçi yaza/silə bilir
export default function ClanAnnouncements({ clan }) {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.clanProfile.announcements);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const manage = canManage(clan.myRole);

  useEffect(() => { dispatch(fetchAnnouncements(clan.id)); }, [dispatch, clan.id]);

  const publish = async () => {
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    const r = await dispatch(postAnnouncement({ id: clan.id, text: t }));
    setBusy(false);
    if (postAnnouncement.fulfilled.match(r)) setText('');
  };
  const remove = (annId) => { if (window.confirm('Elan silinsin?')) dispatch(deleteAnnouncement({ id: clan.id, annId })); };

  return (
    <div className="space-y-4">
      {manage && (
        <div className="card-inner !p-4 space-y-3">
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Klan üzvlərinə elan yazın..." className="input !h-24 py-3 resize-none" />
          <div className="flex items-center justify-between gap-3">
            <span className="hint">{text.length}/500</span>
            <button onClick={publish} disabled={busy || !text.trim()} className="btn btn-primary btn-sm">
              {busy ? <Loader2 className="animate-spin" /> : <Send />} Elan yaz
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-8">
          <Megaphone size={44} className="mx-auto text-violet mb-3" />
          <p className="text-[14px] text-tx3">Hələ elan yoxdur.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((a) => (
            <div key={a.id} className="row-item space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="font-bold text-pink">{authorOf(a)}</span>
                <span className="flex items-center gap-3">
                  <span className="text-tx3">{fmtDate(a.createdAt)}</span>
                  {manage && <button onClick={() => remove(a.id)} aria-label="Elanı sil" className="text-tx3 hover:text-danger transition"><Trash2 size={16} /></button>}
                </span>
              </div>
              <p className="text-[14px] text-tx whitespace-pre-wrap break-words">{a.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
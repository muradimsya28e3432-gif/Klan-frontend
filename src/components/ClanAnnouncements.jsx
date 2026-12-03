import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Send, Loader2, Trash2, Megaphone, Pin, PinOff } from 'lucide-react';
import { fetchAnnouncements, postAnnouncement, deleteAnnouncement, pinAnnouncement } from '../redux/clanProfileSlice';
import { fmtDate } from '../utils/money';
import Empty from './Empty';

// Klan elanları: üzvlər oxuyur; lider/köməkçi/zabit yazır; sancmaq və başqasının elanını silmək — lider/köməkçi
export default function ClanAnnouncements({ clan }) {
  const dispatch = useDispatch();
  const list = useSelector((s) => s.clanProfile.announcements);
  const meId = useSelector((s) => s.auth.user && s.auth.user.id);
  const perms = (clan.viewer && clan.viewer.permissions) || {};
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { dispatch(fetchAnnouncements()); }, [dispatch, clan.id]);

  const post = async () => {
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    const r = await dispatch(postAnnouncement({ title: title.trim(), text: t, pinned }));
    setBusy(false);
    if (postAnnouncement.fulfilled.match(r)) { setText(''); setTitle(''); setPinned(false); }
  };

  return (
    <div className="space-y-4">
      {perms.announce && (
        <div className="space-y-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Başlıq (istəyə bağlı)" className="input !h-11" />
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Üzvlər üçün elan yazın..." className="input !h-24 py-3 resize-none" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="hint">{text.length}/1000</span>
            {perms.pin && <label className="inline-flex items-center gap-2 text-[13px] text-tx2"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> Sanc (ən çox 3)</label>}
            <button onClick={post} disabled={busy || !text.trim()} className="btn btn-primary">{busy ? <Loader2 className="animate-spin" /> : <Send />} Elan yerləşdir</button>
          </div>
        </div>
      )}

      {list.length === 0 ? <Empty compact Icon={Megaphone} title="Elan yoxdur" text={perms.announce ? 'İlk elanı siz yazın.' : 'Klan rəhbərliyi hələ elan yazmayıb.'} /> : (
        <div className="space-y-2.5">
          {list.map((a) => {
            const canDel = perms.pin || String(a.authorId) === String(meId);
            return (
              <div key={a.id} className={`row-item space-y-1.5 ${a.pinned ? '!border-warn/50' : ''}`}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] text-tx3">{a.pinned && <Pin size={13} className="inline mr-1 text-warn" />}<strong className="text-pink">{a.authorName}</strong> · {fmtDate(a.createdAt)}</p>
                  <div className="flex gap-1">
                    {perms.pin && <button onClick={() => dispatch(pinAnnouncement({ annId: a.id, pinned: !a.pinned }))} aria-label={a.pinned ? 'Sancmanı götür' : 'Sanc'} className="text-tx3 hover:text-warn p-1">{a.pinned ? <PinOff size={15} /> : <Pin size={15} />}</button>}
                    {canDel && <button onClick={() => { if (window.confirm('Elan silinsin?')) dispatch(deleteAnnouncement({ annId: a.id })); }} aria-label="Sil" className="text-tx3 hover:text-danger p-1"><Trash2 size={15} /></button>}
                  </div>
                </div>
                {a.title && <p className="text-[15px] font-bold">{a.title}</p>}
                <p className="text-[14px] text-tx whitespace-pre-wrap break-words">{a.text}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
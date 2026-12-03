import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Users, Loader2, Send, MessageSquare, Trash2, Flag, Globe, UserCheck, Image as ImageIcon } from 'lucide-react';
import { fetchPosts, createPost, deletePost, reactPost, fetchComments, addComment, deleteComment } from '../redux/communitySlice';
import { openModal, showToast } from '../redux/uiSlice';
import { fmtDate } from '../utils/money';
import { isUrl } from '../utils/clan';
import Avatar from './Avatar';
import Empty from './Empty';

const REACTIONS = [['like', '👍'], ['love', '❤️'], ['fire', '🔥'], ['haha', '😂'], ['wow', '😮'], ['sad', '😢']];
const isStaff = (u) => u && (u.role === 'admin' || u.role === 'moderator');

function PostCard({ p }) {
  const dispatch = useDispatch();
  const me = useSelector((s) => s.auth.user);
  const comments = useSelector((s) => s.community.comments[p.id]);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const mine = me && p.author && String(p.author.id) === String(me.id);

  const toggle = () => { if (!open && !comments) dispatch(fetchComments(p.id)); setOpen(!open); };
  const send = async () => {
    const t = text.trim();
    if (!t) return;
    const r = await dispatch(addComment({ id: p.id, text: t }));
    if (addComment.fulfilled.match(r)) setText('');
  };
  const react = (k) => dispatch(reactPost({ id: p.id, type: p.myReaction === k ? null : k }));

  return (
    <article className="card !p-4 md:!p-5 space-y-3">
      <div className="flex items-center gap-3">
        <Link to={p.author ? `/users/${p.author.id}` : '#'}><Avatar name={p.author && p.author.username} url={p.author && p.author.avatarUrl} size={44} /></Link>
        <div className="min-w-0 flex-1">
          <Link to={p.author ? `/users/${p.author.id}` : '#'} className="text-[15px] font-bold truncate hover:underline">{p.author ? p.author.username : 'İstifadəçi'}</Link>
          <p className="text-[12px] text-tx3 inline-flex items-center gap-1.5">{fmtDate(p.createdAt)} · {p.visibility === 'followers' ? <><UserCheck size={12} /> izləyicilər</> : <><Globe size={12} /> hamı</>}</p>
        </div>
        {(mine || isStaff(me)) && <button onClick={() => { if (window.confirm('Paylaşım silinsin?')) dispatch(deletePost(p.id)); }} aria-label="Sil" className="p-2 text-tx3 hover:text-danger"><Trash2 size={16} /></button>}
        {!mine && <button onClick={() => dispatch(openModal({ name: 'report', props: { targetType: 'post', targetId: p.id, label: p.text } }))} aria-label="Şikayət et" className="p-2 text-tx3 hover:text-warn"><Flag size={16} /></button>}
      </div>

      {p.text && <p className="text-[15px] text-tx whitespace-pre-wrap break-words">{p.text}</p>}
      {isUrl(p.imageUrl) && <img src={p.imageUrl} alt="" loading="lazy" className="rounded-xl max-h-[460px] w-full object-cover border border-line" />}

      <div className="flex flex-wrap items-center gap-1.5">
        {REACTIONS.map(([k, e]) => {
          const on = p.myReaction === k;
          const n = (p.reactions && p.reactions[k]) || 0;
          return (
            <button key={k} onClick={() => react(k)} aria-pressed={on}
              className={`h-9 px-2.5 rounded-xl text-[13px] font-bold border transition ${on ? 'bg-pink/15 border-pink text-pink' : 'bg-field border-line2 text-tx2 hover:text-white'}`}>
              {e}{n ? ` ${n}` : ''}
            </button>
          );
        })}
        <button onClick={toggle} className="h-9 px-3 rounded-xl text-[13px] font-bold border bg-field border-line2 text-tx2 hover:text-white inline-flex items-center gap-1.5 ml-auto">
          <MessageSquare size={14} /> {p.commentCount || 0} şərh
        </button>
      </div>

      {open && (
        <div className="border-t border-line pt-3 space-y-2">
          {!comments ? <Loader2 className="animate-spin text-tx3" /> : comments.length === 0 ? <p className="text-[13px] text-tx3">Hələ şərh yoxdur. İlk şərhi siz yazın.</p>
            : comments.map((c) => {
              const canDel = mine || isStaff(me) || (me && c.author && String(c.author.id) === String(me.id));
              return (
                <div key={c.id} className="row-item !py-2 text-[14px] flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <Link to={c.author ? `/users/${c.author.id}` : '#'} className="font-bold text-pink">{c.author ? c.author.username : '—'}:</Link> <span className="text-tx break-words">{c.text}</span>
                    <p className="text-[11px] text-tx3">{fmtDate(c.createdAt)}</p>
                  </div>
                  {canDel && <button onClick={() => dispatch(deleteComment({ postId: p.id, commentId: c.id }))} aria-label="Şərhi sil" className="text-tx3 hover:text-danger p-1"><Trash2 size={13} /></button>}
                  {!canDel && <button onClick={() => dispatch(openModal({ name: 'report', props: { targetType: 'comment', targetId: c.id, label: c.text } }))} aria-label="Şərhi şikayət et" className="text-tx3 hover:text-warn p-1"><Flag size={13} /></button>}
                </div>
              );
            })}
          <div className="flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} maxLength={500} placeholder="Şərh yaz..." className="input !h-11" />
            <button onClick={send} aria-label="Göndər" className="btn btn-primary !h-11 !w-11 !px-0 shrink-0"><Send /></button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function CommunityTab() {
  const dispatch = useDispatch();
  const { posts, loading, posting, scope, more } = useSelector((s) => s.community);
  const [text, setText] = useState('');
  const [imageUrl, setImage] = useState('');
  const [showImg, setShowImg] = useState(false);
  const [visibility, setVisibility] = useState('public');

  useEffect(() => { dispatch(fetchPosts({ scope })); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const publish = async () => {
    const t = text.trim();
    if (!t && !imageUrl.trim()) return;
    if (imageUrl.trim() && !isUrl(imageUrl.trim())) { dispatch(showToast({ type: 'error', text: 'Şəkil linki https:// ilə başlamalıdır' })); return; }
    const r = await dispatch(createPost({ text: t, imageUrl: imageUrl.trim(), visibility }));
    if (createPost.fulfilled.match(r)) { setText(''); setImage(''); setShowImg(false); }
  };
  const loadMore = () => { const last = posts[posts.length - 1]; if (last) dispatch(fetchPosts({ scope, before: last.createdAt })); };

  return (
    <div className="page-wrap max-w-[800px] flex-grow">
      <div className="flex items-center gap-4 mb-6">
        <div className="icon-tile"><Users size={28} /></div>
        <div>
          <h2 className="title-page">İc<span className="text-pink">ma</span></h2>
          <p className="text-sub mt-1">Paylaşımlar, şərhlər və reaksiyalar.</p>
        </div>
      </div>

      <div className="card mb-5 space-y-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Nə düşünürsən?" className="input !h-24 py-3 resize-none" />
        {showImg && <input value={imageUrl} onChange={(e) => setImage(e.target.value)} maxLength={300} placeholder="Şəkil linki (https://...)" className="input !h-11" />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button onClick={() => setShowImg(!showImg)} className="btn btn-secondary btn-sm" aria-label="Şəkil əlavə et"><ImageIcon /></button>
            <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className="input !h-[38px] !w-auto !text-[13px] !px-2" aria-label="Kim görsün">
              <option value="public">Hamı görsün</option><option value="followers">Yalnız izləyicilər</option>
            </select>
            <span className="hint">{text.length}/1000</span>
          </div>
          <button onClick={publish} disabled={posting || (!text.trim() && !imageUrl.trim())} className="btn btn-primary">{posting ? <Loader2 className="animate-spin" /> : <Send />} Paylaş</button>
        </div>
      </div>

      <div className="flex gap-2 mb-5">
        {[['all', 'Hamısı'], ['following', 'İzlədiklərim']].map(([k, l]) => (
          <button key={k} onClick={() => dispatch(fetchPosts({ scope: k }))} className={`pill ${scope === k ? 'pill-on' : ''}`}>{l}</button>
        ))}
      </div>

      {loading && posts.length === 0 && <Empty loading />}
      {!loading && posts.length === 0 && (
        <Empty Icon={Users} title="Paylaşım yoxdur" text={scope === 'following' ? 'İzlədiyiniz adamlar hələ paylaşım etməyib. Axtarışdan istifadəçiləri izləyin.' : 'İlk paylaşımı siz edin!'} />
      )}
      <div className="space-y-4">{posts.map((p) => <PostCard key={p.id} p={p} />)}</div>
      {posts.length > 0 && more && (
        <button onClick={loadMore} disabled={loading} className="btn btn-secondary w-full mt-4">{loading ? <Loader2 className="animate-spin" /> : null} Daha çox</button>
      )}
    </div>
  );
}
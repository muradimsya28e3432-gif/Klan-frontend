import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { MessageCircle, Lock, Send, MessagesSquare, Shield, Users, Plus, Trash2, Flag, X, Search } from 'lucide-react';
import { loadGlobal, loadPrivate, loadClan, loadGroups, loadGroupMessages, setChatMode, openPrivate, closePrivate, openGroup, markChatRead, deleteMessage } from '../redux/chatSlice';
import { showToast, openModal } from '../redux/uiSlice';
import { emitAck } from '../api/socket';

const EVENTS = { global: 'chat:global', private: 'chat:private', clan: 'chat:clan', group: 'chat:group' };
const time = (d) => (d ? new Date(d).toLocaleString('az-AZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const isStaff = (u) => u && (u.role === 'admin' || u.role === 'moderator');

function Unread({ n }) {
  return n > 0 ? <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-pink text-white text-[10px] font-bold inline-flex items-center justify-center">{n > 99 ? '99+' : n}</span> : null;
}

export default function ChatPanel({ full = false }) {
  const dispatch = useDispatch();
  const me = useSelector((s) => s.auth.user);
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);
  const { mode, target, global, priv, clan, groups, activeGroup, groupMsgs, unread } = useSelector((s) => s.chat);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const box = useRef(null);

  const effMode = mode === 'clan' && !myClan ? 'global' : mode;
  const list = effMode === 'global' ? global
    : effMode === 'clan' ? clan
      : effMode === 'group' ? (activeGroup ? groupMsgs[activeGroup.id] || [] : [])
        : (target ? priv[target.id] || [] : []);

  useEffect(() => { dispatch(loadGlobal()); dispatch(loadGroups()); }, [dispatch]);
  useEffect(() => { if (effMode === 'private' && target) dispatch(loadPrivate(target.id)); }, [effMode, target, dispatch]);
  useEffect(() => { if (effMode === 'clan') dispatch(loadClan()); }, [effMode, dispatch]);
  useEffect(() => { if (effMode === 'group' && activeGroup) dispatch(loadGroupMessages(activeGroup.id)); }, [effMode, activeGroup, dispatch]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [list.length, effMode]);

  // açıq söhbət oxunmuş sayılır (oxunmamış sayğacı sıfırlanır, göndərənə "oxundu" gedir)
  useEffect(() => {
    if (effMode === 'private' && target) dispatch(markChatRead({ scope: 'private', id: target.id }));
    else if (effMode === 'group' && activeGroup) dispatch(markChatRead({ scope: 'group', id: activeGroup.id }));
    else if (effMode === 'clan' && myClan) dispatch(markChatRead({ scope: 'clan' }));
  }, [effMode, target, activeGroup, myClan, list.length, dispatch]);

  // PDF §8: şəxsi çatda istifadəçi seçilməyibsə mesaj sahəsi deaktivdir
  const noTarget = (effMode === 'private' && !target) || (effMode === 'group' && !activeGroup);

  const submit = async () => {
    const t = text.trim();
    if (!t || noTarget || sending) return;
    const payload = effMode === 'private' ? { to: target.id, text: t } : effMode === 'group' ? { groupId: activeGroup.id, text: t } : { text: t };
    setSending(true);
    try { await emitAck(EVENTS[effMode], payload); setText(''); }
    catch (e) { dispatch(showToast({ type: 'error', text: e.message })); }
    setSending(false);
  };

  const remove = (m) => { if (window.confirm('Mesaj silinsin?')) dispatch(deleteMessage(m.id)); };
  const report = (m) => dispatch(openModal({ name: 'report', props: { targetType: 'message', targetId: m.id, label: `${m.senderName}: ${m.text}` } }));

  const tabCls = (m) => `inline-flex items-center gap-2 h-10 px-3.5 rounded-xl text-[14px] font-semibold transition ${effMode === m ? 'bg-pink text-white shadow-[0_0_20px_-4px_rgba(255,0,102,.7)]' : 'bg-field text-tx2 hover:text-white'}`;
  const privUnread = (unread.private || []).reduce((n, p) => n + p.count, 0);
  const groupUnread = (unread.groups || []).reduce((n, g) => n + g.count, 0);
  const groupCount = (id) => ((unread.groups || []).find((g) => String(g.groupId) === String(id)) || {}).count || 0;

  const title = effMode === 'global' ? 'Ümumi çat'
    : effMode === 'clan' ? (myClan ? myClan.name : 'Klan çatı')
      : effMode === 'group' ? (activeGroup ? activeGroup.name : 'Qrup seçilməyib')
        : target ? target.username : 'İstifadəçi seçilməyib';
  const size = full ? 'h-[calc(100vh-330px)] min-h-[440px] md:h-[640px]' : 'h-[560px] lg:h-[720px] lg:sticky lg:top-[100px]';

  return (
    <div className={`card flex flex-col ${size}`}>
      <div className="flex flex-wrap justify-between items-center gap-2 pb-3 border-b border-line">
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => dispatch(setChatMode('global'))} className={tabCls('global')}><MessageCircle size={16} /> Ümumi</button>
          {myClan && <button onClick={() => dispatch(setChatMode('clan'))} className={tabCls('clan')}><Shield size={16} /> Klan <Unread n={unread.clan ? unread.clan.count : 0} /></button>}
          <button onClick={() => dispatch(setChatMode('group'))} className={tabCls('group')}><Users size={16} /> Qrup <Unread n={groupUnread} /></button>
          <button onClick={() => dispatch(setChatMode('private'))} className={tabCls('private')}><Lock size={16} /> Şəxsi <Unread n={privUnread} /></button>
        </div>
        <span className="inline-flex items-center gap-2 text-[13px] text-tx2 min-w-0">
          {effMode === 'private' && target && <Link to={`/users/${target.id}`} className="truncate font-semibold text-white hover:underline">{title}</Link>}
          {!(effMode === 'private' && target) && <span className="truncate">{title}</span>}
          {effMode === 'private' && target && <button onClick={() => dispatch(closePrivate())} aria-label="Söhbəti bağla" className="text-tx3 hover:text-white"><X size={16} /></button>}
        </span>
      </div>

      {effMode === 'group' && (
        <div className="flex gap-2 overflow-x-auto py-3 border-b border-line">
          <button onClick={() => dispatch(openModal('createGroup'))} className="pill shrink-0 inline-flex items-center gap-1.5 !h-9 !text-[13px]"><Plus size={14} /> Yeni qrup</button>
          {groups.map((g) => (
            <button key={g.id} onClick={() => dispatch(openGroup(g))} className={`pill shrink-0 !h-9 !text-[13px] inline-flex items-center gap-1.5 ${activeGroup && activeGroup.id === String(g.id) ? 'pill-on' : ''}`}>{g.name} <Unread n={groupCount(g.id)} /></button>
          ))}
        </div>
      )}

      <div ref={box} className="flex-1 min-h-0 overflow-y-auto space-y-2 py-3 pr-1 text-[14px]" aria-live="polite">
        {list.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <MessagesSquare size={56} className="text-violet mb-4" />
            <p className="font-bold text-[16px] text-tx">{noTarget ? (effMode === 'group' ? 'Qrup seçilməyib' : 'İstifadəçi seçilməyib') : 'Hələ mesaj yoxdur'}</p>
            <p className="text-[13px] text-tx3 mt-1 max-w-[320px]">
              {effMode === 'group' && noTarget ? (groups.length ? 'Yuxarıdan qrup seçin və ya yeni qrup yaradın.' : 'Hələ qrupunuz yoxdur. "Yeni qrup" ilə dostlarınızla qrup yaradın.')
                : noTarget ? 'Söhbətlər siyahısından və ya dostlarınızdan birini seçin. Yeni adam üçün Axtarışdan istifadəçini tapıb "Mesaj" düyməsini basın.' : 'İlk mesajı yazaraq söhbəti başladın!'}
            </p>
            {effMode === 'private' && noTarget && <Link to="/search" className="btn btn-secondary btn-sm mt-4"><Search /> Axtarışa keç</Link>}
          </div>
        )}
        {list.map((m) => {
          const mine = me && String(m.sender) === String(me.id);
          return (
            <div key={m.id} className={`group break-words leading-relaxed rounded-xl px-3.5 py-2 ${mine ? 'bg-mint/10 border border-mint/20' : 'bg-card2 border border-line'}`}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  {effMode === 'private' ? <strong className={mine ? 'text-mint' : 'text-pink'}>{m.senderName}:</strong>
                    : (
                      <button disabled={mine} onClick={() => dispatch(openPrivate({ id: m.sender, username: m.senderName }))}
                        className={`font-bold ${mine ? 'text-mint' : 'text-pink hover:underline'}`} title="Şəxsi mesaj yaz">{m.senderName}:</button>
                    )}{' '}
                  <span className="text-tx">{m.text}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0 opacity-60 group-hover:opacity-100 focus-within:opacity-100">
                  {(mine || isStaff(me)) && <button onClick={() => remove(m)} aria-label="Mesajı sil" className="p-1 text-tx3 hover:text-danger"><Trash2 size={13} /></button>}
                  {!mine && <button onClick={() => report(m)} aria-label="Mesajı şikayət et" className="p-1 text-tx3 hover:text-warn"><Flag size={13} /></button>}
                </div>
              </div>
              <p className="text-[11px] text-tx3 mt-0.5">{time(m.createdAt)}{mine && m.readAt && effMode === 'private' ? ' · oxunub' : ''}</p>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 pt-2">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} maxLength={300} disabled={noTarget}
          placeholder={noTarget ? (effMode === 'group' ? 'Əvvəl qrup seçin' : 'Əvvəl istifadəçi seçin') : 'Mesaj yaz...'} aria-label="Mesaj" className="input h-[52px] disabled:opacity-50" />
        <button onClick={submit} disabled={noTarget || sending || !text.trim()} aria-label="Göndər" className="btn btn-primary h-[52px] w-[52px] !px-0 shrink-0"><Send /></button>
      </div>
    </div>
  );
}
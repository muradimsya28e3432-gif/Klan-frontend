import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Swords, Check, X, Loader2, ChevronUp, Bell } from 'lucide-react';
import { respondChallenge } from '../redux/battlesSlice';
import { api } from '../api/client';
import { FORMATS } from '../utils/battle';
import Countdown from './Countdown';

// Komanda çağırışını qəbul edərkən öz heyətini seçmək
function TeamRoster({ b, onPick }) {
  const [members, setMembers] = useState(null);
  const [picked, setPicked] = useState([]);
  const size = b.teamSize || 2;
  const load = async () => { try { const g = await api(`/groups/${b.refB}`); setMembers(g.members || []); } catch { setMembers([]); } };
  if (!members) return <button onClick={load} className="btn btn-secondary btn-sm w-full">Heyəti seç ({size} oyunçu)</button>;
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= size ? p : [...p, id]));
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5 max-h-[140px] overflow-y-auto">
        {members.map((m) => (
          <button key={m.id} onClick={() => toggle(String(m.id))} className={`row-item !py-1.5 text-[12px] truncate ${picked.includes(String(m.id)) ? '!border-mint' : ''}`}>{m.username}</button>
        ))}
      </div>
      <button disabled={picked.length !== size} onClick={() => onPick(picked)} className="btn btn-green btn-sm w-full"><Check /> Heyətlə qəbul et ({picked.length}/{size})</button>
    </div>
  );
}

// Gələn döyüş çağırışları (sağ yuxarı küncdə; ClanRequestAlert-in altında)
export default function IncomingChallenges() {
  const dispatch = useDispatch();
  const incoming = useSelector((s) => s.battles.incoming);
  const [busy, setBusy] = useState(null);
  const [open, setOpen] = useState(true);
  const live = incoming.filter((b) => !b.expiresAt || new Date(b.expiresAt) > new Date());
  if (live.length === 0) return null;

  const answer = async (id, action, roster) => { setBusy(id); await dispatch(respondChallenge({ id, action, roster })); setBusy(null); };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="fixed z-[54] left-4 bottom-[88px] md:bottom-6 badge badge-bad !h-10 !px-4 shadow-[0_0_24px_-6px_rgba(255,69,102,.7)]">
        <Bell size={16} /> {live.length} döyüş çağırışı
      </button>
    );
  }

  return (
    <div className="fixed z-[54] left-4 bottom-[88px] md:bottom-6 w-[calc(100vw-32px)] max-w-[360px] space-y-2">
      <div className="flex justify-between items-center">
        <span className="badge badge-bad"><Swords size={14} /> {live.length} döyüş çağırışı</span>
        <button onClick={() => setOpen(false)} className="text-[12px] text-tx3 hover:text-white inline-flex items-center gap-1">Gizlət <ChevronUp size={14} /></button>
      </div>
      {live.slice(0, 2).map((b) => (
        <div key={b.id} className="card card-glow modal-card !p-4 space-y-3">
          <div className="flex justify-between gap-2">
            <p className="text-[14px] leading-snug"><strong className="text-pink">{b.nameA}</strong> sizi ({b.nameB}) <strong>{FORMATS[b.format] || b.format}</strong> döyüşünə çağırır · {b.durationMin} dəq</p>
          </div>
          {b.expiresAt && <Countdown to={b.expiresAt} label="Cavab üçün:" />}
          {b.kind === 'team' && b.teamSize ? (
            <TeamRoster b={b} onPick={(roster) => answer(b.id, 'accept', roster)} />
          ) : (
            <button disabled={busy === b.id} onClick={() => answer(b.id, 'accept')} className="btn btn-green btn-sm w-full">{busy === b.id ? <Loader2 className="animate-spin" /> : <Check />} Qəbul et</button>
          )}
          <div className="flex gap-2">
            <button disabled={busy === b.id} onClick={() => answer(b.id, 'decline')} className="btn btn-danger btn-sm flex-1"><X /> Rədd et</button>
            <Link to={`/battles/${b.id}`} className="btn btn-secondary btn-sm flex-1">Qaydalar</Link>
          </div>
        </div>
      ))}
      {live.length > 2 && <Link to="/battles" className="block text-center text-[12px] text-tx3 hover:text-white">+{live.length - 2} çağırış daha</Link>}
    </div>
  );
}
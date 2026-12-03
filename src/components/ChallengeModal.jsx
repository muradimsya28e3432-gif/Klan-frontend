import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Swords, Loader2, Search, Check } from 'lucide-react';
import { challenge } from '../redux/battlesSlice';
import { closeModal, showToast } from '../redux/uiSlice';
import { api } from '../api/client';
import { DURATIONS } from '../utils/battle';
import Avatar from './Avatar';

const TYPES = [['user', '1 vs 1', 'Oyunçunu fərdi döyüşə çağır'], ['clan', 'Klan vs klan', 'Lider və köməkçi çağıra bilər'], ['team', '2 vs 2 / 5 vs 5', 'Qrupunuzun sahibi/admini, sabit heyətlə']];

// Döyüşə çağırış (PDF §4). Döyüşü bacarıq yox, dəstəkçilərin hədiyyə xalı müəyyən edir — qaydalar döyüş ekranında açıq yazılır.
// props: { type, targetId, name } — hədəf verilməyibsə modal daxilində axtarılır
export default function ChallengeModal() {
  const dispatch = useDispatch();
  const props = useSelector((s) => s.ui.modalProps) || {};
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);
  const [type, setType] = useState(props.type || 'user');
  const [target, setTarget] = useState(props.targetId ? { id: props.targetId, name: props.name } : null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState([]);
  const [durationMin, setDuration] = useState(15);
  const [groups, setGroups] = useState([]);
  const [fromGroup, setFromGroup] = useState('');
  const [size, setSize] = useState(2);
  const [members, setMembers] = useState([]);
  const [roster, setRoster] = useState([]);
  const [busy, setBusy] = useState(false);

  const fixed = Boolean(props.targetId);

  // komanda: idarə etdiyim qruplar
  useEffect(() => {
    if (type !== 'team') return;
    api('/groups').then((g) => setGroups((g || []).filter((x) => ['owner', 'admin'].includes(x.myRole)))).catch(() => setGroups([]));
  }, [type]);
  useEffect(() => {
    if (!fromGroup) { setMembers([]); return; }
    api(`/groups/${fromGroup}`).then((g) => setMembers(g.members || [])).catch(() => setMembers([]));
    setRoster([]);
  }, [fromGroup]);

  // hədəf axtarışı
  useEffect(() => {
    if (fixed) return undefined;
    const term = q.trim();
    if (type === 'team') { // komandalar: komanda reytinqindən
      api('/progress/leaderboard/teams?limit=50').then((t) => setFound((t || []).filter((x) => !term || x.name.toLowerCase().includes(term.toLowerCase())).map((x) => ({ id: x.id, name: x.name, sub: `Reytinq ${x.rating} · ${x.memberCount} üzv` })))).catch(() => setFound([]));
      return undefined;
    }
    if (term.length < 2) { setFound([]); return undefined; }
    const t = setTimeout(() => {
      api(`/users/search?q=${encodeURIComponent(term)}&type=${type === 'clan' ? 'clans' : 'users'}&limit=10`)
        .then((r) => setFound(type === 'clan'
          ? r.clans.filter((c) => !c.joined).map((c) => ({ id: c.id, name: c.name, sub: `${c.memberCount} üzv · reytinq ${c.rating}`, url: c.logoUrl }))
          : r.users.map((u) => ({ id: u.id, name: u.username, sub: `Səviyyə ${u.level} · reytinq ${u.rating}`, url: u.avatarUrl, blocked: u.actions && !u.actions.canChallenge }))))
        .catch(() => setFound([]));
    }, 350);
    return () => clearTimeout(t);
  }, [q, type, fixed]);

  const toggleRoster = (id) => setRoster((r) => (r.includes(id) ? r.filter((x) => x !== id) : r.length >= size ? r : [...r, id]));

  const submit = async () => {
    if (!target) { dispatch(showToast({ type: 'error', text: 'Rəqibi seçin' })); return; }
    if (type === 'clan' && !myClan) { dispatch(showToast({ type: 'error', text: 'Klan döyüşü üçün klanda olmalısınız' })); return; }
    if (type === 'team' && (!fromGroup || roster.length !== size)) { dispatch(showToast({ type: 'error', text: `Komandanızı və düz ${size} oyunçu seçin` })); return; }
    setBusy(true);
    await dispatch(challenge({ type, targetId: target.id, durationMin, fromGroupId: fromGroup, size, roster }));
    setBusy(false);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="card card-glow modal-card max-w-[560px] w-full !p-6 md:!p-7 max-h-[92vh] overflow-y-auto">
        <h3 className="title-card inline-flex items-center gap-2 mb-5 text-pink"><Swords size={22} /> Döyüşə çağır</h3>

        {!fixed && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
            {TYPES.map(([v, l, d]) => (
              <button key={v} onClick={() => { setType(v); setTarget(null); setFound([]); }} className={`row-item text-left transition ${type === v ? '!border-pink' : ''}`}>
                <p className="text-[14px] font-bold">{l}</p>
                <p className="text-[11px] text-tx3">{d}</p>
              </button>
            ))}
          </div>
        )}

        {target ? (
          <div className="row-item flex items-center justify-between gap-3 mb-4">
            <span className="flex items-center gap-3 min-w-0"><Avatar name={target.name} url={target.url} size={36} square={type !== 'user'} /><strong className="truncate">{target.name}</strong></span>
            {!fixed && <button onClick={() => setTarget(null)} className="text-[13px] text-pink">Dəyiş</button>}
          </div>
        ) : (
          <div className="mb-4">
            <div className="input-wrap mb-2">
              <Search className="lead" />
              <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={30} autoFocus placeholder={type === 'user' ? 'Oyunçunun adı və ya ID-si' : type === 'clan' ? 'Klanın adı və ya ID-si' : 'Komandanın adı'} className="input" />
            </div>
            <div className="space-y-1.5 max-h-[220px] overflow-y-auto">
              {found.length === 0 && <p className="hint px-1">{type === 'team' ? 'Reytinqdə olan komandalar göstərilir.' : 'Ən az 2 simvol yazın.'}</p>}
              {found.map((f) => (
                <button key={f.id} disabled={f.blocked} onClick={() => setTarget(f)} className="row-item w-full !py-2 flex items-center gap-3 text-left hover:border-line2 disabled:opacity-40">
                  <Avatar name={f.name} url={f.url} size={34} square={type !== 'user'} />
                  <span className="min-w-0"><span className="block text-[14px] font-bold truncate">{f.name}</span><span className="block text-[12px] text-tx3">{f.blocked ? 'Çağırış qəbul etmir' : f.sub}</span></span>
                </button>
              ))}
            </div>
          </div>
        )}

        {type === 'team' && (
          <div className="space-y-3 mb-4">
            <div className="grid grid-cols-2 gap-2">
              {[2, 5].map((n) => <button key={n} onClick={() => { setSize(n); setRoster([]); }} className={`pill ${size === n ? 'pill-on' : ''}`}>{n} vs {n}</button>)}
            </div>
            <select value={fromGroup} onChange={(e) => setFromGroup(e.target.value)} className="input" aria-label="Komandanız">
              <option value="">Komandanızı seçin (sahibi/admini olduğunuz qrup)</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name} · {g.memberCount} üzv</option>)}
            </select>
            {groups.length === 0 && <p className="hint">İdarə etdiyiniz qrup yoxdur. Mesajlar → Qrup → "Yeni qrup" ilə komanda yaradın.</p>}
            {members.length > 0 && (
              <div>
                <p className="text-[13px] font-semibold text-tx2 mb-1.5">Heyət ({roster.length}/{size})</p>
                <div className="grid grid-cols-2 gap-1.5 max-h-[180px] overflow-y-auto">
                  {members.map((m) => {
                    const on = roster.includes(String(m.id));
                    return (
                      <button key={m.id} onClick={() => toggleRoster(String(m.id))} className={`row-item !py-2 flex items-center justify-between text-[13px] ${on ? '!border-mint' : ''}`}>
                        <span className="truncate">{m.username}</span>{on && <Check size={15} className="text-mint" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <p className="text-[13px] font-semibold text-tx2 mb-2">Döyüşün müddəti</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {DURATIONS.map((d) => <button key={d} onClick={() => setDuration(d)} className={`pill !h-9 !text-[13px] ${durationMin === d ? 'pill-on' : ''}`}>{d < 60 ? `${d} dəq` : `${d / 60} saat`}</button>)}
        </div>

        <div className="card-inner !p-4 text-[13px] text-tx2 space-y-1 mb-5">
          <p><strong className="text-white">Qaydalar:</strong> qarşı tərəf 10 dəqiqə ərzində qəbul etməlidir. Döyüş qəbul olunan an başlayır və {durationMin} dəqiqə davam edir.</p>
          <p>Xal: dəstəkçilərin tərəfə göndərdiyi hədiyyələrin dəyəri. Vaxt bitəndə çox xal toplayan qalib gəlir; bərabərlikdə heç-heçə.</p>
          <p>Nəticə bitəndən sonra təsdiq/etiraz müddəti var. Hədiyyələr dəstəkdir, dəstəkçilərə pul ödənilmir.</p>
        </div>

        <div className="flex gap-3">
          <button onClick={() => dispatch(closeModal())} className="btn btn-secondary w-full">Ləğv et</button>
          <button onClick={submit} disabled={busy || !target} className="btn btn-primary !h-[44px] w-full">{busy && <Loader2 className="animate-spin" />} Çağırış göndər</button>
        </div>
      </div>
    </div>
  );
}
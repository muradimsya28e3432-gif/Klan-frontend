import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, X, Loader2 } from 'lucide-react';
import { fetchAdminUsers, setBan } from '../redux/adminSlice';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { azn, fmtDate } from '../utils/money';
import Avatar from './Avatar';

const STATUS = [['', 'Hamısı'], ['banned', 'Bloklu'], ['muted', 'Susdurulmuş'], ['suspended', 'Dayandırılmış']];
const SANCTION = { warn: 'Xəbərdarlıq', mute: 'Çatda susdurma', unmute: 'Susdurmanı götür', suspend: 'Müvəqqəti dayandırma', unsuspend: 'Dayandırmanı götür', ban: 'Blok', unban: 'Blokdan çıxarma' };

// İstifadəçi kartı (moderator): hesab statusu, tədbirlər tarixçəsi, siqnallar, şikayətlər, sessiyalar, əməliyyatlar (yalnız admin)
function UserCard({ id, onClose, onChanged }) {
  const dispatch = useDispatch();
  const perms = useSelector((s) => s.admin.permissions) || {};
  const myRole = useSelector((s) => s.auth.user && s.auth.user.role);
  const { data, loading, reload } = useApi(`/admin/users/${id}`);
  const [type, setType] = useState('warn');
  const [hours, setHours] = useState(24);
  const [reason, setReason] = useState('');
  if (loading && !data) return <div className="card"><Loader2 className="animate-spin text-tx3" /></div>;
  if (!data) return null;
  const u = data.user;
  const done = () => { reload(); onChanged(); };
  const sanction = async () => {
    const r = await apiAction(dispatch, `/admin/users/${id}/sanction`, { method: 'POST', body: { type, ...(['mute', 'suspend'].includes(type) ? { durationHours: Number(hours) } : {}), ...(reason.trim() ? { reason: reason.trim() } : {}) } }, 'Tədbir tətbiq edildi');
    if (r.ok) { setReason(''); done(); }
  };
  const role = async (rl) => { if (window.confirm(`Rol "${rl}" olsun?`)) { const r = await apiAction(dispatch, `/admin/users/${id}/role`, { method: 'POST', body: { role: rl } }, 'Rol dəyişdirildi'); if (r.ok) done(); } };
  const revoke = async () => { if (window.confirm('Bütün cihazlardan çıxarılsın?')) { const r = await apiAction(dispatch, `/admin/users/${id}/sessions/revoke`, { method: 'POST' }, 'Sessiyalar bağlandı'); if (r.ok) done(); } };

  return (
    <div className="card card-glow space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3"><Avatar name={u.username} url={u.avatarUrl} size={48} />
          <div><p className="text-[18px] font-bold">{u.username} <span className="text-[12px] text-tx3">{u.publicId}</span></p>
            <p className="text-[12px] text-tx3">{u.role} · qeydiyyat {fmtDate(u.createdAt)}{u.lastActiveAt ? ` · aktiv ${fmtDate(u.lastActiveAt)}` : ''}{u.registerIp ? ` · IP ${u.registerIp}` : ''}</p></div>
        </div>
        <button onClick={onClose} aria-label="Bağla" className="p-2 text-tx3 hover:text-white"><X /></button>
      </div>
      <div className="flex flex-wrap gap-2 text-[12px]">
        {u.isBanned && <span className="badge badge-bad">Bloklu</span>}
        {u.mutedUntil && new Date(u.mutedUntil) > new Date() && <span className="badge badge-warn">Susdurulub: {fmtDate(u.mutedUntil)}</span>}
        {u.suspendedUntil && new Date(u.suspendedUntil) > new Date() && <span className="badge badge-warn">Dayandırılıb: {fmtDate(u.suspendedUntil)}</span>}
        <span className="badge badge-neutral">{u.warnings || 0} xəbərdarlıq</span>
        <span className="badge badge-neutral">{data.reportsAgainst} şikayət</span>
        <span className="badge badge-neutral">{data.activeSessions} aktiv sessiya</span>
        {u.balance != null && <span className="badge badge-ok">Balans {azn(u.balance)}</span>}
        {u.emailVerified && <span className="badge badge-ok">e-poçt ✓</span>}{u.phoneVerified && <span className="badge badge-ok">telefon ✓</span>}{u.twoFactorEnabled && <span className="badge badge-ok">2FA</span>}
      </div>

      {perms['users.sanction'] && (
        <div className="row-item space-y-2">
          <p className="text-[14px] font-bold">Tədbir</p>
          <div className="flex flex-wrap gap-2">
            <select value={type} onChange={(e) => setType(e.target.value)} className="input !h-10 !w-auto !text-[13px]">{['warn', 'mute', 'unmute', 'suspend', 'unsuspend'].map((k) => <option key={k} value={k}>{SANCTION[k]}</option>)}</select>
            {['mute', 'suspend'].includes(type) && <select value={hours} onChange={(e) => setHours(e.target.value)} className="input !h-10 !w-auto !text-[13px]">{[1, 6, 24, 72, 168, 720].map((h) => <option key={h} value={h}>{h < 24 ? `${h} saat` : `${h / 24} gün`}</option>)}</select>}
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Səbəb" className="input !h-10 flex-1 min-w-[160px] !text-[13px]" />
            <button onClick={sanction} className="btn btn-primary btn-sm">Tətbiq et</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {perms['users.ban'] && u.role !== 'admin' && <button onClick={() => dispatch(setBan({ id, banned: !u.isBanned, reason: reason.trim() })).then(done)} className={`btn btn-sm ${u.isBanned ? 'btn-green' : 'btn-danger'}`}>{u.isBanned ? 'Blokdan çıxar' : 'Daimi blok'}</button>}
            <button onClick={revoke} className="btn btn-secondary btn-sm">Bütün cihazlardan çıxar</button>
            {perms['users.role'] && myRole === 'admin' && ['user', 'moderator', 'admin'].filter((r) => r !== u.role).map((r) => <button key={r} onClick={() => role(r)} className="btn btn-secondary btn-sm">Rol: {r}</button>)}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <p className="text-[14px] font-bold mb-2">Tədbirlər tarixçəsi</p>
          {data.sanctions.items.length === 0 ? <p className="text-[13px] text-tx3">Yoxdur.</p> : data.sanctions.items.map((s) => (
            <p key={s.id} className="text-[12px] text-tx2 row-item !py-1.5 mb-1.5">{SANCTION[s.type]} · {s.by ? s.by.username : '—'} · {fmtDate(s.createdAt)}{s.until ? ` → ${fmtDate(s.until)}` : ''}{s.reason ? ` · ${s.reason}` : ''}</p>
          ))}
        </div>
        <div>
          <p className="text-[14px] font-bold mb-2">Avtomatik siqnallar</p>
          {data.abuseFlags.length === 0 ? <p className="text-[13px] text-tx3">Yoxdur.</p> : data.abuseFlags.map((f) => <p key={f.id} className="text-[12px] text-tx2 row-item !py-1.5 mb-1.5">{f.type} · {f.status} · {fmtDate(f.createdAt)}</p>)}
        </div>
      </div>
      {data.recentTransactions.length > 0 && (
        <div>
          <p className="text-[14px] font-bold mb-2">Son əməliyyatlar</p>
          <div className="space-y-1">{data.recentTransactions.map((t) => <p key={t._id} className="text-[12px] text-tx2 flex justify-between gap-2"><span>{t.type} · {t.status || 'completed'}</span><span>{t.direction === 'in' ? '+' : '−'}{azn(t.amount)} · {fmtDate(t.createdAt)}</span></p>)}</div>
        </div>
      )}
    </div>
  );
}

export default function AdminUsers() {
  const dispatch = useDispatch();
  const users = useSelector((s) => s.admin.users);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(null);
  const load = () => dispatch(fetchAdminUsers({ q: q.trim(), status }));

  useEffect(() => { dispatch(fetchAdminUsers({ q: '', status })); }, [dispatch, status]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="input-wrap flex-1"><Search className="lead" /><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} maxLength={30} placeholder="Ad, U-ID və ya daxili ID" className="input" /></div>
        <button onClick={load} className="btn btn-primary">Axtar</button>
      </div>
      <div className="flex flex-wrap gap-2">{STATUS.map(([v, l]) => <button key={l} onClick={() => setStatus(v)} className={`pill !h-9 !text-[13px] ${status === v ? 'pill-on' : ''}`}>{l}</button>)}</div>
      {open && <UserCard id={open} onClose={() => setOpen(null)} onChanged={load} />}
      <div className="space-y-2.5">
        {users.map((u) => (
          <button key={u._id} onClick={() => setOpen(u._id)} className="card card-hover !p-4 w-full text-left flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[15px] font-bold flex flex-wrap items-center gap-2">{u.username} <span className="text-[12px] text-tx3">{u.publicId}</span>
                {u.role !== 'user' && <span className="badge badge-bad !bg-pink/15 !text-pink">{u.role}</span>}
                {u.isBanned && <span className="badge badge-bad">bloklu</span>}
                {u.mutedUntil && new Date(u.mutedUntil) > new Date() && <span className="badge badge-warn">susdurulub</span>}
                {u.suspendedUntil && new Date(u.suspendedUntil) > new Date() && <span className="badge badge-warn">dayandırılıb</span>}
              </p>
              <p className="text-[12px] text-tx3 mt-0.5">Səviyyə {u.level} · reytinq {u.rating} · {u.warnings || 0} xəbərdarlıq{u.balance != null ? ` · ${azn(u.balance)}` : ''}</p>
            </div>
            <span className="text-[12px] text-tx3">{fmtDate(u.createdAt)}</span>
          </button>
        ))}
        {users.length === 0 && <p className="text-[14px] text-tx3">İstifadəçi tapılmadı.</p>}
      </div>
    </div>
  );
}
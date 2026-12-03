import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Search, Shield } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { ROLES } from '../utils/clan';
import { azn, fmtDate } from '../utils/money';
import Empty from './Empty';

// Klanların və üzvlük müraciətlərinin idarəsi (PDF §9)
function ClanDetail({ c, onChanged }) {
  const dispatch = useDispatch();
  const perms = useSelector((s) => s.admin.permissions) || {};
  const members = useApi(`/admin/clans/${c.id}/members`);
  const requests = useApi(`/admin/clans/${c.id}/requests?status=pending`);
  const act = async (path, body, ok, q) => {
    if (q && !window.confirm(q)) return;
    const r = await apiAction(dispatch, path, { method: 'POST', body }, ok);
    if (r.ok) { members.reload(); requests.reload(); onChanged(); }
  };
  return (
    <div className="row-item space-y-3 mt-3">
      {perms['clans.manage'] && <button onClick={() => act(`/admin/clans/${c.id}/disband`, {}, 'Klan dağıdıldı', `${c.name} dağıdılsın? Bütün üzvlər azad olacaq.`)} className="btn btn-danger btn-sm">Klanı dağıt</button>}
      <div>
        <p className="text-[13px] font-bold mb-1.5">Üzvlər</p>
        <div className="space-y-1 max-h-[240px] overflow-y-auto">
          {(members.data || []).map((m) => (
            <div key={m._id} className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span>{m.username} · {ROLES[m.clanRole] || 'Üzv'}{m.isBanned ? ' · bloklu' : ''}{m.lastActiveAt ? ` · aktiv ${fmtDate(m.lastActiveAt)}` : ''}</span>
              {perms['clans.manage'] && m.clanRole !== 'leader' && (
                <span className="flex gap-1">
                  <button onClick={() => act(`/admin/clans/${c.id}/transfer`, { userId: m._id }, 'Liderlik ötürüldü', `Liderlik ${m.username} oyunçusuna?`)} className="btn btn-secondary btn-sm !h-7 !text-[11px]">Lider et</button>
                  <button onClick={() => act(`/admin/clans/${c.id}/members/${m._id}/kick`, undefined, 'Üzv çıxarıldı', `${m.username} çıxarılsın?`)} className="btn btn-danger btn-sm !h-7 !text-[11px]">Çıxar</button>
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[13px] font-bold mb-1.5">Gözləyən müraciətlər ({(requests.data || []).length})</p>
        {(requests.data || []).map((r) => (
          <div key={r.id} className="flex items-center justify-between text-[12px] gap-2">
            <span>{r.username} · {fmtDate(r.createdAt)}</span>
            {perms['clans.manage'] && <button onClick={() => act(`/admin/clan-requests/${r.id}/reject`, {}, 'Müraciət bağlandı')} className="btn btn-secondary btn-sm !h-7 !text-[11px]">Spam — bağla</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminClans() {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(null);
  const { data, loading, reload } = useApi(`/admin/clans?limit=50${term ? `&q=${encodeURIComponent(term)}` : ''}`);
  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="input-wrap flex-1"><Search className="lead" /><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setTerm(q.trim())} placeholder="Klan adı və ya K-ID" className="input" /></div>
        <button onClick={() => setTerm(q.trim())} className="btn btn-primary">Axtar</button>
      </div>
      {loading && !data ? <Empty loading /> : !data || data.length === 0 ? <Empty Icon={Shield} title="Klan tapılmadı" /> : data.map((c) => (
        <div key={c.id} className="card !p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Link to={`/klans/${c.id}`} className="text-[15px] font-bold hover:underline">{c.name}</Link> <span className="text-[12px] text-tx3">{c.publicId}</span>
              <p className="text-[12px] text-tx3">{c.memberCount} üzv · lider {c.leader ? `${c.leader.username}${c.leader.isBanned ? ' (bloklu!)' : ''}` : '—'} · reytinq {c.rating} · fond {azn(c.fundTotal)} · {c.wins}Q/{c.losses}M</p>
            </div>
            <button onClick={() => setOpen(open === c.id ? null : c.id)} className="btn btn-secondary btn-sm">{open === c.id ? 'Bağla' : 'İdarə et'}</button>
          </div>
          {open === c.id && <ClanDetail c={c} onChanged={reload} />}
        </div>
      ))}
    </div>
  );
}
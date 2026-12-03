import { useState } from 'react';
import useApi from '../hooks/useApi';
import { qs } from '../utils/apiAction';
import { fmtDate } from '../utils/money';
import Empty from './Empty';

const PREFIX = [['', 'Hamısı'], ['payout', 'Çıxarışlar'], ['platform', 'Platforma gəliri'], ['user', 'İstifadəçilər'], ['report', 'Şikayətlər'], ['dispute', 'Etirazlar'], ['duel', 'Döyüşlər'], ['clan', 'Klanlar'], ['config', 'Qaydalar'], ['gift', 'Hədiyyələr'], ['shop', 'Mağaza'], ['tournament', 'Turnirlər'], ['season', 'Mövsüm']];

// Audit jurnalı (PDF §9: pul əməliyyatları üzrə audit + admin/moderator hərəkətləri)
export default function AdminAudit() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading } = useApi(`/admin/audit${qs({ action, page, limit: 50 })}`);
  const items = (data && data.items) || [];
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{PREFIX.map(([k, l]) => <button key={l} onClick={() => { setAction(k); setPage(1); }} className={`pill !h-9 !text-[13px] ${action === k ? 'pill-on' : ''}`}>{l}</button>)}</div>
      {loading && !data ? <Empty loading /> : items.length === 0 ? <Empty title="Qeyd yoxdur" /> : (
        <div className="card !p-3 overflow-x-auto">
          <table className="w-full text-[12px] min-w-[720px]">
            <thead><tr className="text-left text-tx3"><th className="p-2">Vaxt</th><th className="p-2">Kim</th><th className="p-2">Hərəkət</th><th className="p-2">Obyekt</th><th className="p-2">Təfərrüat</th><th className="p-2">IP</th></tr></thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id} className="border-t border-line align-top">
                  <td className="p-2 whitespace-nowrap">{fmtDate(a.createdAt)}</td>
                  <td className="p-2">{a.actor.username} <span className="text-tx3">({a.actor.role})</span></td>
                  <td className="p-2 font-mono text-pink">{a.action}</td>
                  <td className="p-2 font-mono text-tx2">{a.targetType} {a.targetId ? String(a.targetId).slice(-8) : ''}</td>
                  <td className="p-2 text-tx2 max-w-[280px] break-words">{Object.keys(a.meta || {}).length ? JSON.stringify(a.meta).slice(0, 200) : ''}</td>
                  <td className="p-2 text-tx3">{a.ip || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn btn-secondary btn-sm">←</button><span className="text-[13px] text-tx2">{page} / {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)} className="btn btn-secondary btn-sm">→</button></div>
    </div>
  );
}
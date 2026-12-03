import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Bot } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { fmtDate } from '../utils/money';
import Empty from './Empty';

const TYPE = { multi_account: 'Bir IP-dən çox hesab', collusion: 'Sövdələşmə (eyni cüt, eyni qalib)', gift_velocity: 'Çox sürətli hədiyyə (bot)', report_volume: 'Çoxlu şikayət', other: 'Digər' };

// Saxta hesab, bot, spam və xal manipulyasiyası siqnalları (PDF §9). Tədbiri "İstifadəçilər" bölməsindən tətbiq edin
export default function AdminAbuse() {
  const dispatch = useDispatch();
  const [status, setStatus] = useState('open');
  const { data, loading, reload } = useApi(`/admin/abuse?status=${status}&limit=50`);
  const resolve = async (f, st) => {
    const note = window.prompt('Qeyd (istəyə bağlı)') || '';
    const r = await apiAction(dispatch, `/admin/abuse/${f.id}/resolve`, { method: 'POST', body: { status: st, ...(note ? { note } : {}) } }, 'Siqnal bağlandı');
    if (r.ok) reload();
  };
  return (
    <div className="space-y-4">
      <div className="flex gap-2">{[['open', 'Açıq'], ['resolved', 'Təsdiqlənmiş'], ['dismissed', 'Yalan siqnal']].map(([k, l]) => <button key={k} onClick={() => setStatus(k)} className={`pill !h-9 !text-[13px] ${status === k ? 'pill-on' : ''}`}>{l}</button>)}</div>
      {loading && !data ? <Empty loading /> : !data || data.items.length === 0 ? <Empty Icon={Bot} title="Siqnal yoxdur" /> : data.items.map((f) => (
        <div key={f.id} className="card !p-4 space-y-2">
          <p className="text-[14px]"><strong className="text-warn">{TYPE[f.type] || f.type}</strong> · {f.user ? `${f.user.username}${f.user.isBanned ? ' (bloklu)' : ''}` : '—'} · {fmtDate(f.createdAt)}</p>
          {f.related.length > 0 && <p className="text-[12px] text-tx2">Əlaqəli: {f.related.map((u) => u.username).join(', ')}</p>}
          <p className="text-[12px] text-tx3 font-mono break-all">{JSON.stringify(f.details)}</p>
          {f.status === 'open' ? (
            <div className="flex gap-2">
              <button onClick={() => resolve(f, 'resolved')} className="btn btn-primary btn-sm">Təsdiqlə (tədbir görüldü)</button>
              <button onClick={() => resolve(f, 'dismissed')} className="btn btn-secondary btn-sm">Yalan siqnal</button>
            </div>
          ) : f.note && <p className="text-[12px] text-tx3">Qeyd: {f.note}</p>}
        </div>
      ))}
    </div>
  );
}
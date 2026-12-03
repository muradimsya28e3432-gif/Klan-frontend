import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Save, RotateCcw } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import Empty from './Empty';

// Reytinq və xal qaydalarının konfiqurasiyası (PDF §9): hər dəyişiklik audit jurnalına yazılır
export default function AdminConfig() {
  const dispatch = useDispatch();
  const { data, loading, setData } = useApi('/admin/config');
  const [edit, setEdit] = useState({});

  const changed = Object.keys(edit).filter((k) => edit[k] !== '' && data && Number(edit[k]) !== data.find((x) => x.key === k).value);
  const save = async () => {
    const values = Object.fromEntries(changed.map((k) => [k, Number(edit[k])]));
    const r = await apiAction(dispatch, '/admin/config', { method: 'PATCH', body: { values } }, 'Qaydalar yeniləndi');
    if (r.ok) { setData(r.data); setEdit({}); }
  };
  const reset = async (key) => { const r = await apiAction(dispatch, `/admin/config/${encodeURIComponent(key)}`, { method: 'DELETE' }, 'Standarta qaytarıldı'); if (r.ok) setData(r.data); };

  if (loading && !data) return <Empty loading />;
  return (
    <div className="card space-y-2">
      {(data || []).map((c) => (
        <div key={c.key} className="flex flex-wrap items-center gap-3 py-2 border-b border-line text-[13px]">
          <div className="flex-1 min-w-[220px]"><p className="font-semibold">{c.label}</p><p className="text-tx3 font-mono text-[11px]">{c.key} · standart {c.default} · {c.min}–{c.max}</p></div>
          <input type="number" min={c.min} max={c.max} value={edit[c.key] ?? c.value} onChange={(e) => setEdit((x) => ({ ...x, [c.key]: e.target.value }))} className={`input !h-9 !w-[110px] !text-[13px] ${c.changed ? '!border-warn' : ''}`} aria-label={c.label} />
          {c.changed && <button onClick={() => reset(c.key)} aria-label="Standarta qaytar" className="btn btn-secondary btn-sm !h-9 !px-2.5"><RotateCcw /></button>}
        </div>
      ))}
      <button onClick={save} disabled={changed.length === 0} className="btn btn-primary mt-3"><Save /> Yadda saxla ({changed.length})</button>
    </div>
  );
}
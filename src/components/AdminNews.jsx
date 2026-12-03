import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Trash2, Pin } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { isUrl } from '../utils/clan';
import { fmtDate } from '../utils/money';

const CATS = [['update', 'Yenilik'], ['event', 'Tədbir'], ['tournament', 'Turnir'], ['maintenance', 'Texniki iş'], ['other', 'Digər']];

// Ana səhifədə görünən yeniliklər
export default function AdminNews() {
  const dispatch = useDispatch();
  const { data, reload } = useApi('/admin/news?limit=50');
  const [f, setF] = useState({ title: '', body: '', category: 'update', imageUrl: '', pinned: false });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const create = async () => {
    if (f.imageUrl.trim() && !isUrl(f.imageUrl.trim())) return;
    const r = await apiAction(dispatch, '/admin/news', { method: 'POST', body: { title: f.title.trim(), body: f.body.trim(), category: f.category, pinned: f.pinned, ...(f.imageUrl.trim() ? { imageUrl: f.imageUrl.trim() } : {}) } }, 'Xəbər dərc olundu');
    if (r.ok) { setF({ title: '', body: '', category: 'update', imageUrl: '', pinned: false }); reload(); }
  };
  const patch = async (n, body) => { const r = await apiAction(dispatch, `/admin/news/${n.id}`, { method: 'PATCH', body }); if (r.ok) reload(); };
  const del = async (n) => { if (window.confirm('Xəbər silinsin?')) { const r = await apiAction(dispatch, `/admin/news/${n.id}`, { method: 'DELETE' }, 'Silindi'); if (r.ok) reload(); } };

  return (
    <div className="space-y-5">
      <div className="card space-y-2">
        <h3 className="title-card">Yeni xəbər</h3>
        <input value={f.title} onChange={set('title')} maxLength={120} placeholder="Başlıq" className="input" />
        <textarea value={f.body} onChange={set('body')} maxLength={5000} placeholder="Mətn" className="input !h-32 py-3 resize-none" />
        <div className="flex flex-wrap gap-2">
          <select value={f.category} onChange={set('category')} className="input !h-10 !w-auto !text-[13px]">{CATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <input value={f.imageUrl} onChange={set('imageUrl')} placeholder="Şəkil linki (https://, istəyə bağlı)" className="input !h-10 flex-1 min-w-[200px] !text-[13px]" />
          <label className="inline-flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={f.pinned} onChange={(e) => setF((x) => ({ ...x, pinned: e.target.checked }))} /> Sanc</label>
        </div>
        <button onClick={create} disabled={f.title.trim().length < 3 || !f.body.trim()} className="btn btn-primary btn-sm"><Plus /> Dərc et</button>
      </div>
      <div className="space-y-2">
        {(data || []).map((n) => (
          <div key={n.id} className="card !p-4 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1"><p className="font-bold">{n.pinned ? '📌 ' : ''}{n.title}</p><p className="text-[12px] text-tx3">{fmtDate(n.publishedAt)} · {n.published ? 'dərc olunub' : 'gizli'}</p></div>
            <div className="flex gap-1.5">
              <button onClick={() => patch(n, { pinned: !n.pinned })} aria-label="Sanc" className="btn btn-secondary btn-sm !h-8 !px-2"><Pin /></button>
              <button onClick={() => patch(n, { published: !n.published })} className="btn btn-secondary btn-sm !h-8">{n.published ? 'Gizlət' : 'Dərc et'}</button>
              <button onClick={() => del(n)} aria-label="Sil" className="btn btn-danger btn-sm !h-8 !px-2"><Trash2 /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
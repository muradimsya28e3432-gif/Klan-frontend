import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Save, RotateCcw, Plus } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { azn, toQepik } from '../utils/money';
import Empty from './Empty';

const TYPES = ['avatar', 'frame', 'badge', 'nameColor', 'title', 'bubble', 'clanFrame', 'clanBanner', 'clanBadge', 'clanColor'];
const RARITY = ['common', 'rare', 'epic', 'legendary'];

function GiftRow({ g, onDone }) {
  const dispatch = useDispatch();
  const [name, setName] = useState(g.name);
  const [price, setPrice] = useState((g.price / 100).toFixed(2));
  const [active, setActive] = useState(g.active);
  const save = async () => { const r = await apiAction(dispatch, `/admin/gifts/${g.category}/${g.sub}`, { method: 'PATCH', body: { name: name.trim(), price: toQepik(price), active } }, 'Hədiyyə yeniləndi'); if (r.ok) onDone(); };
  const reset = async () => { const r = await apiAction(dispatch, `/admin/gifts/${g.category}/${g.sub}`, { method: 'DELETE' }, 'Standarta qaytarıldı'); if (r.ok) onDone(); };
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px] py-1.5 border-b border-line">
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="input !h-9 !text-[13px] flex-1 min-w-[150px]" aria-label="Ad" />
      <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="input !h-9 !text-[13px] !w-[90px]" aria-label="Qiymət AZN" />
      <label className="inline-flex items-center gap-1"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> satışda</label>
      <button onClick={save} aria-label="Yadda saxla" className="btn btn-secondary btn-sm !h-9 !px-2.5"><Save /></button>
      <button onClick={reset} aria-label="Standarta qaytar" className="btn btn-secondary btn-sm !h-9 !px-2.5"><RotateCcw /></button>
    </div>
  );
}

function ShopRow({ i, onDone }) {
  const dispatch = useDispatch();
  const [f, setF] = useState({ name: i.name, price: (i.price / 100).toFixed(2), active: i.active, collection: i.collection || '', durationDays: i.durationDays || '' });
  const save = async () => {
    const r = await apiAction(dispatch, `/admin/shop/${i.id}`, { method: 'PATCH', body: { name: f.name.trim(), price: toQepik(f.price), active: f.active, collection: f.collection.trim(), durationDays: f.durationDays ? Number(f.durationDays) : null } }, 'Əşya yeniləndi');
    if (r.ok) onDone();
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px] py-1.5 border-b border-line">
      <span className="badge badge-neutral !w-[90px] justify-center">{i.type}</span>
      <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input !h-9 !text-[13px] flex-1 min-w-[140px]" aria-label="Ad" />
      <input value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className="input !h-9 !text-[13px] !w-[80px]" aria-label="Qiymət" />
      <input value={f.collection} onChange={(e) => setF({ ...f, collection: e.target.value })} placeholder="Kolleksiya" className="input !h-9 !text-[13px] !w-[120px]" />
      <input value={f.durationDays} onChange={(e) => setF({ ...f, durationDays: e.target.value })} placeholder="Gün" className="input !h-9 !text-[13px] !w-[64px]" aria-label="Müddət (gün)" />
      <label className="inline-flex items-center gap-1"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> aktiv</label>
      <span className="text-tx3">{i.sold} satılıb</span>
      <button onClick={save} aria-label="Yadda saxla" className="btn btn-secondary btn-sm !h-9 !px-2.5"><Save /></button>
    </div>
  );
}

function NewItem({ onDone }) {
  const dispatch = useDispatch();
  const [f, setF] = useState({ code: '', type: 'badge', name: '', value: '', price: '1', rarity: 'common', collection: '', durationDays: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const create = async () => {
    const r = await apiAction(dispatch, '/admin/shop', { method: 'POST', body: { code: f.code.trim(), type: f.type, name: f.name.trim(), value: f.value.trim(), price: toQepik(f.price), rarity: f.rarity, ...(f.collection.trim() ? { collection: f.collection.trim() } : {}), ...(f.durationDays ? { durationDays: Number(f.durationDays) } : {}) } }, 'Əşya yaradıldı');
    if (r.ok) { setF({ ...f, code: '', name: '', value: '' }); onDone(); }
  };
  return (
    <div className="card-inner !p-4 grid grid-cols-2 md:grid-cols-4 gap-2">
      <input value={f.code} onChange={set('code')} placeholder="kod_adi" className="input !h-10 !text-[13px]" />
      <select value={f.type} onChange={set('type')} className="input !h-10 !text-[13px]">{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
      <input value={f.name} onChange={set('name')} placeholder="Ad" className="input !h-10 !text-[13px]" />
      <input value={f.value} onChange={set('value')} placeholder="Dəyər: emoji / #hex / üslub / https" className="input !h-10 !text-[13px]" />
      <input value={f.price} onChange={set('price')} placeholder="Qiymət AZN" className="input !h-10 !text-[13px]" />
      <select value={f.rarity} onChange={set('rarity')} className="input !h-10 !text-[13px]">{RARITY.map((t) => <option key={t}>{t}</option>)}</select>
      <input value={f.collection} onChange={set('collection')} placeholder="Kolleksiya (istəyə bağlı)" className="input !h-10 !text-[13px]" />
      <input value={f.durationDays} onChange={set('durationDays')} placeholder="Müddət, gün (boş = daimi)" className="input !h-10 !text-[13px]" />
      <button onClick={create} className="btn btn-primary btn-sm col-span-2 md:col-span-4"><Plus /> Əşya yarat</button>
    </div>
  );
}

// Hədiyyə/mağaza kataloqu və qiymətlərin idarəsi (PDF §9)
export default function AdminCatalog() {
  const [tab, setTab] = useState('gifts');
  const gifts = useApi(tab === 'gifts' ? '/admin/gifts' : null);
  const shop = useApi(tab === 'shop' ? '/admin/shop' : null);
  return (
    <div className="space-y-4">
      <div className="flex gap-2">{[['gifts', 'Hədiyyələr'], ['shop', 'Mağaza']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`pill ${tab === k ? 'pill-on' : ''}`}>{l}</button>)}</div>
      {tab === 'gifts' && (gifts.loading && !gifts.data ? <Empty loading /> : (gifts.data || []).map((c) => (
        <div key={c.category} className="card !p-4">
          <p className="text-[15px] font-bold mb-2">{c.icon} {c.name} <span className="text-[12px] text-tx3">— {c.description}</span></p>
          {c.subs.map((s) => <GiftRow key={`${c.category}-${s.sub}-${s.price}-${s.active}`} g={{ ...s, category: c.category }} onDone={gifts.reload} />)}
        </div>
      )))}
      {tab === 'shop' && (
        <>
          <NewItem onDone={shop.reload} />
          {shop.loading && !shop.data ? <Empty loading /> : <div className="card !p-4">{(shop.data || []).map((i) => <ShopRow key={`${i.id}-${i.price}`} i={i} onDone={shop.reload} />)}</div>}
          <p className="hint">Qiymətlər AZN ilə yazılır. Satışda olan əşya: {azn(0)} — pulsuz da ola bilər.</p>
        </>
      )}
    </div>
  );
}
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Gift } from 'lucide-react';
import { fetchGifts, selectGift } from '../redux/duelSlice';
import { azn } from '../utils/money';

// PDF §10: hədiyyə seçimi (1) ilə məbləğ seçimi (2) vizual ayrılır, yekun qiymət görünür; təsdiq GiftConfirmModal-dadır
export default function GiftPanel({ title = 'Hədiyyə seçin' }) {
  const dispatch = useDispatch();
  const { gifts, selected } = useSelector((s) => s.duel);

  useEffect(() => { if (!gifts.length) dispatch(fetchGifts()); }, [dispatch, gifts.length]);

  const cat = gifts.find((g) => g.category === selected.category) || gifts[0];
  const subs = cat ? cat.subs : [];
  const cur = subs.find((s) => s.sub === selected.sub) || subs[0];

  // seçilmiş çeşid satışdan çıxarılıbsa birincisini seç
  useEffect(() => { if (cat && cur && (cat.category !== selected.category || cur.sub !== selected.sub)) dispatch(selectGift({ category: cat.category, sub: cur.sub })); }, [cat, cur, selected, dispatch]);

  return (
    <div className="border-t border-line pt-5 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <span className="inline-flex items-center gap-2 text-[16px] md:text-[18px] font-bold"><Gift size={22} className="text-pink" /> {title}</span>
        {cur && <span className="badge badge-ok !h-9 !text-[13px]">Yekun qiymət: {azn(cur.price)}</span>}
      </div>

      <div>
        <p className="text-[13px] font-semibold text-tx2 mb-2"><span className="text-pink">1.</span> Hədiyyə növü</p>
        <div className="grid grid-cols-5 gap-[8px]">
          {gifts.map((g) => (
            <button key={g.category} onClick={() => dispatch(selectGift({ category: g.category, sub: g.subs[0] ? g.subs[0].sub : 0 }))} title={g.name} aria-pressed={selected.category === g.category}
              className={`min-h-[56px] rounded-xl text-[24px] border transition ${selected.category === g.category ? 'bg-pink/15 border-pink shadow-[0_0_20px_-2px_rgba(255,0,102,.6)]' : 'bg-field border-line2 hover:border-tx3'}`}>{g.icon}</button>
          ))}
        </div>
        {cat && <p className="hint mt-2">{cat.icon} <strong className="text-tx2">{cat.name}</strong> — {cat.description}</p>}
      </div>

      <div className="card-inner !p-4">
        <p className="text-[13px] font-semibold text-tx2 mb-2"><span className="text-pink">2.</span> Çeşid və qiymət</p>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-[8px]">
          {subs.map((s) => (
            <button key={s.sub} onClick={() => dispatch(selectGift({ sub: s.sub }))} aria-pressed={selected.sub === s.sub} title={s.name}
              className={`h-[42px] rounded-xl text-[13px] font-bold border transition ${selected.sub === s.sub ? 'bg-mint/15 border-mint text-mint shadow-[0_0_16px_-4px_rgba(0,214,154,.6)]' : 'bg-field border-line2 text-tx2 hover:border-tx3'}`}>
              {(s.price / 100).toFixed(2)} ₼
            </button>
          ))}
        </div>
        {cur && <p className="hint mt-2">Seçilib: <strong className="text-white">{cur.name}</strong></p>}
      </div>
    </div>
  );
}
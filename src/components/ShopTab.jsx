import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingBag, Loader2, Check, SearchX, Lock, Clock, RefreshCw } from 'lucide-react';
import { fetchShopItems, fetchCollections, buyItem, equipItem } from '../redux/shopSlice';
import { azn, fmtDate } from '../utils/money';
import { isUrl } from '../utils/clan';
import Empty from './Empty';

const CATS = [['', 'Hamısı'], ['avatar', 'Avatarlar'], ['frame', 'Çərçivələr'], ['badge', 'Nişanlar'], ['nameColor', 'Ad rəngi'], ['title', 'Titullar'], ['bubble', 'Çat balonu']];
const RARITY = { common: ['Adi', 'badge-neutral'], rare: ['Nadir', 'badge-ok'], epic: ['Epik', 'badge-warn'], legendary: ['Əfsanəvi', 'badge-bad'] };
const STYLE_EMOJI = { knight: '🛡️', wolf: '🐺', dragon: '🐉', phoenix: '🔥', bronze: '🥉', silver: '🥈', gold: '🥇', flame: '🔥', neon: '💡' };

// Əşyanın önizləməsi: nişan emoji, ad rəngi, titul mətni, https şəkil və ya üslub açarı
function Preview({ i }) {
  if (i.type === 'nameColor') return <span className="text-[22px] font-extrabold" style={{ color: i.value }}>Adınız</span>;
  if (i.type === 'title') return <span className="badge badge-warn !text-[13px]">{i.value}</span>;
  if (i.type === 'badge') return <span className="text-[44px] leading-none">{i.value}</span>;
  if (isUrl(i.value)) return <img src={i.value} alt="" className="w-16 h-16 rounded-xl object-cover" />;
  return <span className="text-[44px] leading-none">{STYLE_EMOJI[i.value] || '🛍️'}</span>;
}

export default function ShopTab() {
  const dispatch = useDispatch();
  const { items, collections, loading } = useSelector((s) => s.shop);
  const balance = useSelector((s) => s.wallet.balance);
  const [type, setType] = useState('');
  const [collection, setCollection] = useState('');
  const [busy, setBusy] = useState(null);

  useEffect(() => { dispatch(fetchCollections()); }, [dispatch]);
  useEffect(() => { dispatch(fetchShopItems({ type, collection })); }, [dispatch, type, collection]);

  const buy = async (i) => {
    if (!window.confirm(`${i.name} — ${azn(i.price)}${i.durationDays ? ` (${i.durationDays} gün)` : ' (daimi)'}. Alınsın?`)) return;
    setBusy(i.id); await dispatch(buyItem(i.id)); setBusy(null);
  };
  const equip = async (i, on) => { setBusy(i.id); await dispatch(equipItem({ type: i.type, itemId: on ? i.id : null })); setBusy(null); };

  return (
    <div className="page-wrap max-w-[1100px] flex-grow">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="icon-tile"><ShoppingBag size={28} /></div>
          <div>
            <h2 className="title-page">Mağa<span className="text-pink">za</span></h2>
            <p className="text-sub mt-1">Yalnız kosmetika: avatar, çərçivə, nişan, mövsümi kolleksiyalar. Oyun balansına təsir etmir.</p>
          </div>
        </div>
        <span className="badge badge-ok !h-10 !px-4 !text-[14px]">Balans: {azn(balance)}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        {CATS.map(([v, l]) => <button key={l} onClick={() => setType(v)} className={`pill !h-9 !text-[13px] ${type === v ? 'pill-on' : ''}`}>{l}</button>)}
        {loading && <Loader2 size={18} className="animate-spin text-tx3" />}
      </div>
      {collections.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="text-[13px] text-tx3">Kolleksiya:</span>
          <button onClick={() => setCollection('')} className={`pill !h-8 !text-[12px] ${!collection ? 'pill-on' : ''}`}>Hamısı</button>
          {collections.map((c) => (
            <button key={c.name} onClick={() => setCollection(c.name)} className={`pill !h-8 !text-[12px] ${collection === c.name ? 'pill-on' : ''}`}>
              {c.name}{c.availableUntil ? ` · ${fmtDate(c.availableUntil)}-dək` : ''}
            </button>
          ))}
        </div>
      )}

      {!loading && items.length === 0 ? <Empty Icon={SearchX} title="Məhsul tapılmadı" text="Bu kateqoriyada hazırda satışda məhsul yoxdur." /> : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((i) => {
            const [rl, rc] = RARITY[i.rarity] || RARITY.common;
            const soldOut = i.left === 0 && !i.owned;
            return (
              <div key={i.id} className={`card card-hover !p-4 flex flex-col text-center ${i.equipped ? 'card-glow' : ''}`}>
                <div className="flex justify-between gap-1 mb-1"><span className={`badge ${rc} !h-6 !text-[11px]`}>{rl}</span>{i.collection && <span className="badge badge-neutral !h-6 !text-[11px] truncate">{i.collection}</span>}</div>
                <div className="h-[72px] flex items-center justify-center my-2"><Preview i={i} /></div>
                <p className="text-[15px] font-bold truncate">{i.name}</p>
                {i.description && <p className="text-[12px] text-tx3 mt-1 line-clamp-2">{i.description}</p>}
                <p className="text-[16px] font-extrabold text-mint mt-2">{azn(i.price)}</p>
                {/* PDF §7: qiymət, əldə edilmə şərti və istifadə müddəti */}
                <p className="text-[11px] text-tx3 mb-3">
                  {i.durationDays ? `${i.durationDays} gün istifadə` : 'Daimi'}{i.minLevel > 1 ? ` · ${i.minLevel}+ səviyyə` : ''}{i.left != null ? ` · ${i.left} ədəd qalıb` : ''}
                </p>
                {i.owned && i.expiresAt && <p className="text-[11px] text-warn mb-2 inline-flex items-center justify-center gap-1"><Clock size={11} /> Bitir: {fmtDate(i.expiresAt)}</p>}

                <div className="mt-auto space-y-2">
                  {i.owned ? (
                    <>
                      {i.equipped
                        ? <button disabled={busy === i.id} onClick={() => equip(i, false)} className="btn btn-secondary btn-sm w-full"><Check /> İstifadədə (çıxar)</button>
                        : <button disabled={busy === i.id} onClick={() => equip(i, true)} className="btn btn-green btn-sm w-full">{busy === i.id && <Loader2 className="animate-spin" />} İstifadə et</button>}
                      {i.renewable && <button disabled={busy === i.id || balance < i.price} onClick={() => buy(i)} className="btn btn-secondary btn-sm w-full"><RefreshCw /> Uzat</button>}
                    </>
                  ) : i.locked ? (
                    <button disabled className="btn btn-secondary btn-sm w-full"><Lock /> {i.minLevel}-ci səviyyə lazımdır</button>
                  ) : (
                    <button disabled={busy === i.id || balance < i.price || soldOut} onClick={() => buy(i)} className="btn btn-primary btn-sm w-full">
                      {busy === i.id && <Loader2 className="animate-spin" />} {soldOut ? 'Tükənib' : balance < i.price ? 'Balans çatmır' : 'Al'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
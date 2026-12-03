import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, History, ArrowRight, Inbox, Send } from 'lucide-react';
import useApi from '../hooks/useApi';
import { azn, fmtDate } from '../utils/money';
import Avatar from './Avatar';
import Empty from './Empty';

const SENT_TYPES = [['all', 'Hamısı'], ['duel', 'Döyüşlərə'], ['user', 'İstifadəçilərə'], ['clan', 'Klan fonduna']];

// PDF §7: kateqoriyalar, kolleksiya, göndərilən və alınan hədiyyələrin tarixçəsi, klan/yarış fondu ayrıca göstərilir
export default function GiftsTab() {
  const [tab, setTab] = useState('collection');
  const [sentType, setSentType] = useState('all');
  const stats = useApi('/gifts/stats');
  const catalog = useApi('/gifts/catalog');
  const collection = useApi(tab === 'collection' ? '/gifts/collection' : null);
  const received = useApi(tab === 'received' ? '/gifts/received?limit=50' : null);
  const sent = useApi(tab === 'sent' ? `/gifts/sent?type=${sentType}&limit=50` : null);
  const s = stats.data;

  return (
    <div className="page-wrap max-w-[1100px] flex-grow space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="icon-tile"><Gift size={28} /></div>
          <div>
            <h2 className="title-page">Hədiyyə<span className="text-pink">lər</span></h2>
            <p className="text-sub mt-1">Kolleksiya, aldığınız və göndərdiyiniz hədiyyələr.</p>
          </div>
        </div>
        <Link to="/search" className="btn btn-primary">Hədiyyə göndər <ArrowRight /></Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Göndərdiyim', s && s.sentCount, 'text-white'], ['Göndərilən dəyər', s && azn(s.sentValue), 'text-pink'], ['Aldığım', s && s.receivedCount, 'text-white'], ['Alınan dəyər', s && azn(s.receivedValue), 'text-mint']].map(([l, v, c]) => (
          <div key={l} className="card-inner !p-4"><p className="text-[12px] text-tx2">{l}</p><p className={`text-[22px] font-extrabold ${c}`}>{v ?? '—'}</p></div>
        ))}
      </div>
      <p className="hint -mt-2">Alınan hədiyyələr kolleksiyadır — balansa əlavə olunmur və pula çevrilmir.</p>

      <div className="flex flex-wrap gap-2">
        {[['collection', 'Kolleksiyam', Gift], ['received', 'Aldıqlarım', Inbox], ['sent', 'Göndərdiklərim', Send], ['catalog', 'Kataloq', History]].map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`pill inline-flex items-center gap-2 ${tab === k ? 'pill-on' : ''}`}><Icon size={15} /> {l}</button>
        ))}
      </div>

      {tab === 'collection' && (
        collection.loading ? <Empty loading /> : !collection.data || collection.data.items.length === 0
          ? <Empty Icon={Gift} title="Kolleksiya boşdur" text="Sizə göndərilən hədiyyələr burada toplanır." />
          : (
            <div className="card space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {collection.data.items.map((g) => (
                  <div key={`${g.category}-${g.sub}`} className="card-inner !p-4 text-center">
                    <div className="text-[38px] leading-none mb-2">{g.icon}</div>
                    <p className="text-[13px] font-bold truncate">{g.name}</p>
                    <p className="text-[12px] text-tx2">× {g.count} · {azn(g.value)}</p>
                  </div>
                ))}
              </div>
              {collection.data.topSenders.length > 0 && (
                <div>
                  <p className="text-[14px] font-bold mb-2">Ən çox hədiyyə göndərənlər</p>
                  <div className="flex flex-wrap gap-2">
                    {collection.data.topSenders.map((x) => (
                      <Link key={x.user.id} to={`/users/${x.user.id}`} className="row-item !py-1.5 flex items-center gap-2 text-[13px]"><Avatar name={x.user.username} url={x.user.avatarUrl} size={24} /> {x.user.username} · {azn(x.value)}</Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
      )}

      {tab === 'received' && (
        received.loading ? <Empty loading /> : !received.data || received.data.length === 0
          ? <Empty Icon={Inbox} title="Hələ hədiyyə almamısınız" />
          : (
            <div className="card space-y-2.5">
              {received.data.map((g) => (
                <div key={g.id} className="row-item flex flex-wrap items-center justify-between gap-3 text-[14px]">
                  <span className="flex items-center gap-2 min-w-0">{g.from && <Avatar name={g.from.username} url={g.from.avatarUrl} size={30} />}<span className="min-w-0"><strong>{g.from ? g.from.username : '—'}</strong> → {g.giftName}{g.message && <span className="block text-[12px] text-tx3 truncate">“{g.message}”</span>}</span></span>
                  <span className="text-tx3 text-[12px]">{fmtDate(g.createdAt)}</span>
                  <span className="font-bold text-mint">{azn(g.price)}</span>
                </div>
              ))}
            </div>
          )
      )}

      {tab === 'sent' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">{SENT_TYPES.map(([k, l]) => <button key={k} onClick={() => setSentType(k)} className={`pill !h-9 !text-[13px] ${sentType === k ? 'pill-on' : ''}`}>{l}</button>)}</div>
          {sent.loading ? <Empty loading /> : !sent.data || sent.data.length === 0 ? <Empty Icon={Send} title="Göndərilmiş hədiyyə yoxdur" /> : (
            <div className="card space-y-2.5">
              {sent.data.map((t) => (
                <div key={t.id} className="row-item flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[14px]">
                  <div className="min-w-0">
                    <p className="font-semibold inline-flex items-center gap-2"><Gift size={16} className="text-pink shrink-0" /> {t.giftName || 'Hədiyyə'}</p>
                    <p className="text-[12px] text-tx3 mt-0.5">
                      {t.target === 'duel' && t.duel && <>Döyüş fondu: <Link to={`/battles/${t.duel.id}`} className="text-pink">{t.duel.nameA} vs {t.duel.nameB}</Link> · {t.duel.sideName} tərəfinə</>}
                      {t.target === 'clan' && t.toClan && <>Klan fondu: <Link to={`/klans/${t.toClan.id}`} className="text-pink">{t.toClan.name}</Link></>}
                      {t.target === 'user' && t.toUser && <>İstifadəçiyə: <Link to={`/users/${t.toUser.id}`} className="text-pink">{t.toUser.username}</Link></>}
                    </p>
                  </div>
                  <span className="text-tx3 text-[12px]">{fmtDate(t.createdAt)}</span>
                  <span className="font-bold text-pink">−{azn(t.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'catalog' && (
        catalog.loading ? <Empty loading /> : (
          <div className="card grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(catalog.data || []).map((g) => {
              const prices = g.subs.map((x) => x.price);
              return (
                <div key={g.category} className="card-inner !p-4 text-center">
                  <div className="text-[40px] leading-none mb-2">{g.icon}</div>
                  <p className="text-[14px] font-bold truncate">{g.name}</p>
                  <p className="text-[11px] text-tx3 line-clamp-2">{g.description}</p>
                  {prices.length > 0 && <p className="text-[12px] text-tx2 mt-1">{azn(Math.min(...prices))} – {azn(Math.max(...prices))}</p>}
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
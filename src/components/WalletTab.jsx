import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Wallet, Plus, Send, CreditCard, Info, History, BarChart3, Loader2, Star, LifeBuoy, Copy } from 'lucide-react';
import { fetchBalance, fetchHistory, fetchPayouts, requestPayout } from '../redux/walletSlice';
import { openModal, showToast } from '../redux/uiSlice';
import useApi from '../hooks/useApi';
import { api } from '../api/client';
import { azn, fmtDate, fmtCard, toQepik } from '../utils/money';

const TYPES = {
  topup: 'Balans artırma', gift: 'Döyüşə hədiyyə', user_gift: 'İstifadəçiyə hədiyyə', clan_gift: 'Klan fonduna hədiyyə', shop: 'Mağaza alışı',
  refund: 'Geri qaytarma', duel_win: 'Duel qazancı', prize: 'Turnir mükafatı', payout: 'Pul çıxarma', payout_refund: 'Çıxarış qaytarıldı',
};
const TX_STATUS = { pending: ['Gözləyir', 'badge-warn'], completed: ['Tamamlandı', 'badge-ok'], failed: ['Alınmadı', 'badge-bad'], rejected: ['Rədd edildi', 'badge-bad'], refunded: ['Qaytarıldı', 'badge-neutral'] };
const PAYOUT_STATUS = { pending: ['Gözləyir', 'badge-warn'], paid: ['Ödənilib', 'badge-ok'], rejected: ['Rədd edilib', 'badge-bad'] };

// Pul kisəsi (PDF §7): real pul və virtual dəyərlər ayrıca; əməliyyatda tarix, məbləğ, status, unikal ID;
// komissiya və limitlər ƏVVƏLCƏDƏN göstərilir; mübahisəli əməliyyat üçün dəstək müraciəti
export default function WalletTab() {
  const dispatch = useDispatch();
  const { balance, real, virtual, history, payouts, payoutBusy } = useSelector((s) => s.wallet);
  const limits = useApi('/wallet/limits');
  const [amount, setAmount] = useState('');
  const [card, setCard] = useState('');
  const [quote, setQuote] = useState(null);

  useEffect(() => { dispatch(fetchBalance()); dispatch(fetchHistory()); dispatch(fetchPayouts()); }, [dispatch]);

  // komissiya və kartına keçəcək məbləğ — yazdıqca hesablanır
  useEffect(() => {
    const q = toQepik(amount);
    if (!Number.isFinite(q) || q <= 0) { setQuote(null); return undefined; }
    const t = setTimeout(() => api(`/wallet/payouts/quote?amount=${q}`).then(setQuote).catch(() => setQuote(null)), 350);
    return () => clearTimeout(t);
  }, [amount, balance]);

  const submit = async () => {
    if (quote && !window.confirm(`${azn(quote.amount)} çıxarılsın? Komissiya ${azn(quote.fee)}, kartınıza ${azn(quote.netAmount)} keçəcək.`)) return;
    const res = await dispatch(requestPayout({ amount, cardNumber: card }));
    if (requestPayout.fulfilled.match(res)) { setAmount(''); setCard(''); setQuote(null); limits.reload(); }
  };
  const copyId = async (id) => { try { await navigator.clipboard.writeText(String(id)); dispatch(showToast({ type: 'success', text: 'Əməliyyat ID kopyalandı' })); } catch { /* keç */ } };
  const l = limits.data;

  return (
    <div className="page-wrap max-w-[1100px] flex-grow space-y-5">
      <div className="flex items-center gap-4">
        <div className="icon-tile"><Wallet size={28} /></div>
        <div><h2 className="title-page">Pul kisəsi</h2><p className="text-sub">Balans, artırma, çıxarış və əməliyyat tarixçəsi.</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-balance min-h-[120px] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BarChart3 size={40} className="text-[#b9a0ff]" />
            <div>
              <p className="text-[14px] text-tx2">Real balans (AZN)</p>
              <p className="text-[28px] md:text-[34px] font-extrabold text-mint leading-tight">{azn(balance)}</p>
              {real && real.pendingPayout > 0 && <p className="text-[12px] text-warn">Gözləyən çıxarış: {azn(real.pendingPayout)} ({real.pendingPayoutCount})</p>}
            </div>
          </div>
          <button onClick={() => dispatch(openModal('topUp'))} className="btn btn-green h-[50px] rounded-[14px] px-6 w-full sm:w-auto"><Plus /> Balansı artır</button>
        </div>
        <div className="card">
          <p className="text-[14px] text-tx2 inline-flex items-center gap-2 mb-3"><Star size={16} className="text-warn" /> Virtual dəyərlər — pula çevrilmir, çıxarıla bilməz</p>
          {virtual ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="row-item !py-2"><p className="text-[18px] font-extrabold">{virtual.xp}</p><p className="text-[11px] text-tx3">XP · səviyyə {virtual.level}</p></div>
              <div className="row-item !py-2"><p className="text-[18px] font-extrabold">{virtual.seasonPoints}</p><p className="text-[11px] text-tx3">Mövsüm xalı</p></div>
              <div className="row-item !py-2"><p className="text-[18px] font-extrabold">{virtual.giftsReceived}</p><p className="text-[11px] text-tx3">Alınan hədiyyə</p></div>
            </div>
          ) : <Loader2 className="animate-spin text-tx3" />}
        </div>
      </div>

      <div className="card !p-5 md:!p-8">
        <h3 className="text-[22px] font-bold inline-flex items-center gap-2 mb-2"><Send size={22} className="text-pink2" /> Pul çıxar</h3>
        {l && (
          <p className="text-[13px] text-tx2 mb-5">
            Minimum {azn(l.minPayout)} · komissiya {l.feePercent}% · eyni anda ən çox {l.maxPending} gözləyən sorğu ({l.pending} var)
            {l.requireVerified && !l.verified && <> · <Link to="/profile?tab=security" className="text-warn font-semibold">əvvəl e-poçt və ya telefonu təsdiqləyin</Link></>}
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="input-wrap"><CreditCard className="lead" /><input className="input input-lg" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="Məbləğ (AZN)" aria-label="Məbləğ" /></div>
          <div className="input-wrap"><CreditCard className="lead" /><input className="input input-lg" value={card} onChange={(e) => setCard(fmtCard(e.target.value))} inputMode="numeric" placeholder="Kart nömrəsi" aria-label="Kart nömrəsi" autoComplete="cc-number" /></div>
        </div>
        {quote && (
          <div className="row-item text-[14px] mb-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <span>Balansdan: <strong>{azn(quote.amount)}</strong></span>
            <span>Komissiya: <strong className="text-pink">{azn(quote.fee)}</strong></span>
            <span>Kartınıza: <strong className="text-mint">{azn(quote.netAmount)}</strong></span>
            {quote.reasons.length > 0 && <span className="sm:col-span-3 text-danger text-[13px]">{quote.reasons.join(' · ')}</span>}
          </div>
        )}
        <p className="hint flex items-start gap-2 mb-5"><Info size={16} className="text-cyan shrink-0 mt-px" /> Məbləğ dərhal balansdan tutulur və admin yoxlayır. Rədd olunarsa tam məbləğ balansa qayıdır. Kart nömrəsi şifrəli saxlanılır.</p>
        <button onClick={submit} disabled={payoutBusy || (quote && !quote.canRequest)} className="btn btn-primary btn-lg w-full">{payoutBusy ? <Loader2 className="animate-spin" /> : <Send />} Sorğu göndər</button>
      </div>

      <div className="card">
        <h3 className="title-card inline-flex items-center gap-2 mb-4"><History size={22} className="text-pink2" /> Çıxarış sorğularım</h3>
        {payouts.length === 0 ? <p className="text-sub !text-[14px]">Hələ sorğu yoxdur.</p> : (
          <div className="space-y-2.5">
            {payouts.map((p) => {
              const [label, cls] = PAYOUT_STATUS[p.status] || [p.status, 'badge-neutral'];
              return (
                <div key={p._id} className="row-item flex flex-wrap justify-between items-center gap-x-4 gap-y-2 text-[14px]">
                  <span className="font-semibold">{p.cardBrand} •••• {p.cardLast4}</span>
                  <span className="text-tx2">{azn(p.amount)} (komissiya {azn(p.fee)}, kartına {azn(p.netAmount)})</span>
                  <span className="text-tx3 text-[12px]">{fmtDate(p.createdAt)}</span>
                  <span className={`badge ${cls}`}>{label}</span>
                  {p.note && <span className="w-full text-[12px] text-tx3">Qeyd: {p.note}</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="title-card inline-flex items-center gap-2"><BarChart3 size={22} className="text-violet" /> Əməliyyat tarixçəsi</h3>
          <Link to="/support?new=transaction" className="btn btn-secondary btn-sm"><LifeBuoy /> Əməliyyatla bağlı problem</Link>
        </div>
        {history.length === 0 ? <p className="text-sub !text-[14px]">Hələ əməliyyat yoxdur.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[14px] min-w-[640px]">
              <thead><tr className="text-left text-[13px] text-tx3"><th className="pb-3 font-medium">Əməliyyat</th><th className="pb-3 font-medium">Məbləğ</th><th className="pb-3 font-medium">Tarix</th><th className="pb-3 font-medium">ID</th><th className="pb-3 font-medium text-right">Status</th></tr></thead>
              <tbody>
                {history.map((t) => {
                  const [label, cls] = TX_STATUS[t.status] || TX_STATUS.completed;
                  return (
                    <tr key={t._id} className="border-t border-line">
                      <td className="py-3 text-tx">{TYPES[t.type] || t.type}{t.giftName ? ` · ${t.giftName}` : ''}{t.itemName ? ` · ${t.itemName}` : ''}</td>
                      <td className={`py-3 font-bold ${t.direction === 'in' ? 'text-mint' : 'text-pink'}`}>{t.direction === 'in' ? '+' : '−'}{azn(t.amount)}</td>
                      <td className="py-3 text-tx3">{fmtDate(t.createdAt)}</td>
                      <td className="py-3"><button onClick={() => copyId(t._id)} className="text-[12px] text-tx3 hover:text-white font-mono inline-flex items-center gap-1">{String(t._id).slice(-8)} <Copy size={11} /></button></td>
                      <td className="py-3 text-right"><span className={`badge ${cls}`}>{label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
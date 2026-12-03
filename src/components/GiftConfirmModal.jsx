import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Gift, Loader2, AlertTriangle } from 'lucide-react';
import { closeModal, showToast } from '../redux/uiSlice';
import { duelUpdated } from '../redux/duelSlice';
import { battleUpdated } from '../redux/battlesSlice';
import { fetchBalance, balanceSet } from '../redux/walletSlice';
import { fetchProgress } from '../redux/progressSlice';
import { api } from '../api/client';
import { azn } from '../utils/money';

// PDF §7, §10: göndərməzdən ƏVVƏL alıcı, hədiyyə, yekun qiymət, balans və qazanılacaq xal göstərilir.
// props: { to: 'duel'|'user'|'clan', duelId, side, userId, clanId, label }. Hədiyyə: duel.selected (GiftPanel-də seçilir)
export default function GiftConfirmModal() {
  const dispatch = useDispatch();
  const p = useSelector((s) => s.ui.modalProps) || {};
  const { category, sub } = useSelector((s) => s.duel.selected);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const target = p.to === 'user' ? `&toUser=${p.userId}` : p.to === 'clan' ? `&toClan=${p.clanId}` : `&toDuel=${p.duelId}&side=${p.side}`;
    api(`/gifts/quote?category=${category}&sub=${sub}${target}`).then(setQuote).catch((e) => setError(e.message));
  }, [p.to, p.userId, p.clanId, p.duelId, p.side, category, sub]);

  const send = async () => {
    setBusy(true);
    try {
      if (p.to === 'duel') {
        const r = await api(`/duels/${p.duelId}/gift`, { method: 'POST', body: { side: p.side, category, sub } });
        dispatch(duelUpdated(r.duel)); dispatch(battleUpdated(r.duel));
        dispatch(showToast({ type: 'success', text: `${r.gift.name} göndərildi` }));
      } else {
        const path = p.to === 'user' ? `/gifts/users/${p.userId}` : `/gifts/clans/${p.clanId}`;
        const r = await api(path, { method: 'POST', body: { category, sub, ...(message.trim() ? { message: message.trim() } : {}) } });
        if (r.balance != null) dispatch(balanceSet(r.balance));
        dispatch(showToast({ type: 'success', text: `${r.gift.giftName} göndərildi` }));
      }
      dispatch(fetchBalance()); dispatch(fetchProgress());
      dispatch(closeModal());
    } catch (e) {
      dispatch(fetchBalance());
      dispatch(showToast({ type: 'error', text: e.message }));
    }
    setBusy(false);
  };

  const r = quote && quote.recipient;
  const who = r ? (r.type === 'user' ? r.user.username : r.type === 'clan_fund' ? `${r.clan.name} klan fondu` : `${r.duel.sideName} tərəfi (döyüş fondu)`) : p.label;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="card card-glow modal-card max-w-[440px] w-full !p-6">
        <h3 className="title-card inline-flex items-center gap-2 mb-5 text-pink"><Gift size={22} /> Hədiyyəni təsdiqlə</h3>
        {error ? <p className="text-danger text-[14px] mb-5">{error}</p> : !quote ? <Loader2 className="animate-spin text-tx3 mb-5" /> : (
          <div className="space-y-3 mb-5">
            <div className="row-item space-y-1.5 text-[14px]">
              <p className="flex justify-between gap-3"><span className="text-tx3">Alıcı</span><strong className="text-right">{who}</strong></p>
              <p className="flex justify-between gap-3"><span className="text-tx3">Hədiyyə</span><strong>{quote.gift.name}</strong></p>
              <p className="flex justify-between gap-3"><span className="text-tx3">Yekun qiymət</span><strong className="text-pink">{azn(quote.gift.price)}</strong></p>
              <p className="flex justify-between gap-3"><span className="text-tx3">Balans</span><span>{azn(quote.balance)} → <strong className={quote.canAfford ? 'text-mint' : 'text-danger'}>{azn(quote.balanceAfter)}</strong></span></p>
            </div>
            <p className="text-[13px] text-tx2">Qazanacağınız: <strong className="text-warn">+{quote.rewards.xp} XP</strong> · <strong className="text-cyan">+{quote.rewards.seasonPoints} mövsüm xalı</strong>{quote.rewards.clanPoints ? <> · <strong className="text-mint">+{quote.rewards.clanPoints} klan xalı</strong></> : ''}</p>
            {p.to === 'duel' && <p className="hint">Hədiyyə seçdiyiniz tərəfə xal qazandırır və döyüş fonduna əlavə olunur. Dəstəkçilərə pul ödənilmir; döyüş ləğv olunsa geri qaytarılır.</p>}
            {p.to !== 'duel' && <input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={140} placeholder="Qısa mesaj (istəyə bağlı)" className="input !h-11" />}
            {!quote.canSend && (
              <p className="text-[13px] text-danger inline-flex items-start gap-2"><AlertTriangle size={16} className="shrink-0 mt-px" /> {r && !r.allowed ? r.reason : 'Balans kifayət deyil'}</p>
            )}
          </div>
        )}
        <div className="flex gap-3">
          <button onClick={() => dispatch(closeModal())} className="btn btn-secondary w-full">Ləğv et</button>
          {quote && !quote.canAfford
            ? <button onClick={() => dispatch({ type: 'ui/openModal', payload: 'topUp' })} className="btn btn-green w-full">Balans artır</button>
            : <button onClick={send} disabled={busy || !quote || !quote.canSend} className="btn btn-primary !h-[44px] w-full">{busy && <Loader2 className="animate-spin" />} Göndər</button>}
        </div>
      </div>
    </div>
  );
}
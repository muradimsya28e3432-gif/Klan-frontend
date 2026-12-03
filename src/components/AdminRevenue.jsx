import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAdminStats, fetchWithdrawals, platformWithdraw } from '../redux/adminSlice';
import useApi from '../hooks/useApi';
import { qs } from '../utils/apiAction';
import { azn, fmtDate } from '../utils/money';

const TX_TYPES = [['', 'Hamısı'], ['topup', 'Artırma'], ['gift', 'Döyüş hədiyyəsi'], ['user_gift', 'Birbaşa hədiyyə'], ['clan_gift', 'Klan fondu'], ['shop', 'Mağaza'], ['payout', 'Çıxarış'], ['refund', 'Qaytarma'], ['prize', 'Mükafat']];

// Platforma gəliri və bütün balans əməliyyatları üzrə baxış (PDF §9)
export default function AdminRevenue() {
  const dispatch = useDispatch();
  const { stats, withdrawals } = useSelector((s) => s.admin);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [type, setType] = useState('');
  const tx = useApi(`/admin/transactions${qs({ type, limit: 50 })}`);

  useEffect(() => { dispatch(fetchAdminStats()); dispatch(fetchWithdrawals()); }, [dispatch]);

  const p = stats && stats.platform;
  const cards = [['İstifadəçilər', stats ? stats.users : 0, 'text-white'], ['Platforma balansı', azn(p && p.balance), 'text-mint'], ['Ümumi qazanc', azn(p && p.totalEarned), 'text-white'], ['Çıxarılıb', azn(p && p.totalWithdrawn), 'text-tx2']];
  const submit = async () => {
    if (!window.confirm(`${amount} AZN platforma balansından çıxarılsın?`)) return;
    const r = await dispatch(platformWithdraw({ amount, note: note.trim() }));
    if (platformWithdraw.fulfilled.match(r)) { setAmount(''); setNote(''); }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map(([label, value, cls]) => <div key={label} className="card-inner !p-5"><p className="text-[13px] text-tx2">{label}</p><p className={`text-[22px] md:text-[26px] font-extrabold mt-1 ${cls}`}>{value}</p></div>)}
      </div>

      <div className="card">
        <h3 className="title-card mb-4">Gəliri çıxar</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <input className="input" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="Məbləğ (AZN)" />
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Qeyd (istəyə bağlı)" />
        </div>
        <button onClick={submit} disabled={!amount} className="btn btn-primary w-full sm:w-auto">Çıxar</button>
        <div className="space-y-2 mt-4">
          {withdrawals.map((w) => <div key={w._id} className="row-item flex flex-wrap justify-between gap-2 text-[13px]"><span className="text-tx3">{fmtDate(w.createdAt)}</span><span className="text-tx2 flex-1 truncate">{w.note || '—'}</span><span className="font-bold text-pink">−{azn(w.amount)}</span></div>)}
        </div>
      </div>

      <div className="card">
        <h3 className="title-card mb-3">Bütün əməliyyatlar</h3>
        <div className="flex flex-wrap gap-2 mb-3">{TX_TYPES.map(([k, l]) => <button key={l} onClick={() => setType(k)} className={`pill !h-8 !text-[12px] ${type === k ? 'pill-on' : ''}`}>{l}</button>)}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-[12px] min-w-[620px]">
            <thead><tr className="text-left text-tx3"><th className="p-1.5">Tarix</th><th className="p-1.5">İstifadəçi</th><th className="p-1.5">Növ</th><th className="p-1.5">Məbləğ</th><th className="p-1.5">Status</th><th className="p-1.5">ID</th></tr></thead>
            <tbody>
              {(tx.data || []).map((t) => (
                <tr key={t._id} className="border-t border-line">
                  <td className="p-1.5 whitespace-nowrap">{fmtDate(t.createdAt)}</td><td className="p-1.5">{t.user ? t.user.username : '—'}</td><td className="p-1.5">{t.type}</td>
                  <td className={`p-1.5 font-bold ${t.direction === 'in' ? 'text-mint' : 'text-pink'}`}>{t.direction === 'in' ? '+' : '−'}{azn(t.amount)}</td>
                  <td className="p-1.5">{t.status}</td><td className="p-1.5 font-mono text-tx3">{String(t._id).slice(-8)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDuel } from '../redux/duelSlice';
import { adminCreateDuel, adminFinishDuel } from '../redux/adminSlice';
import useApi from '../hooks/useApi';
import { azn } from '../utils/money';
import { STATUS } from '../utils/battle';

// Şəhər vs şəhər duelləri: yalnız siyahıdakı şəhərlər; eyni anda bir aktiv duel
export default function AdminDuels() {
  const dispatch = useDispatch();
  const duel = useSelector((s) => s.duel.duel);
  const cities = useApi('/users/cities');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [dur, setDur] = useState('');

  useEffect(() => { dispatch(fetchDuel()); }, [dispatch]);

  const running = duel && duel.status === 'active';
  const create = async () => {
    const r = await dispatch(adminCreateDuel({ nameA: a, nameB: b, ...(dur ? { durationMin: Number(dur) } : {}) }));
    if (adminCreateDuel.fulfilled.match(r)) { setA(''); setB(''); setDur(''); }
  };
  const finish = (opts, q) => { if (window.confirm(q)) dispatch(adminFinishDuel({ id: duel.id, ...opts })); };
  const [label] = duel ? STATUS[duel.status] || [duel.status] : [];

  return (
    <div className="space-y-5">
      <div className="card">
        <h3 className="title-card mb-4">Aktiv şəhər dueli</h3>
        {duel ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[18px] font-bold"><span className="text-pink">{duel.nameA}</span> vs <span className="text-[#9b6cff]">{duel.nameB}</span> <span className="badge badge-neutral ml-2">{label}</span></p>
              <p className="text-[14px] text-tx2 mt-1">{azn(duel.scoreA)} / {azn(duel.scoreB)} · Fond: <strong className="text-mint">{azn(duel.pool)}</strong></p>
            </div>
            {running && (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => finish({}, 'Duel bitirilsin? Nəticə etiraz müddətinə keçəcək.')} className="btn btn-secondary">Bitir</button>
                <button onClick={() => finish({ void: true }, 'Duel ləğv edilsin? Hədiyyələr qaytarılacaq.')} className="btn btn-danger">Ləğv et</button>
              </div>
            )}
          </div>
        ) : <p className="text-[14px] text-tx3">Aktiv duel yoxdur.</p>}
      </div>

      <div className="card">
        <h3 className="title-card mb-4">Yeni şəhər dueli</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          {[[a, setA, '1-ci şəhər'], [b, setB, '2-ci şəhər']].map(([v, set, ph]) => (
            <select key={ph} value={v} onChange={(e) => set(e.target.value)} className="input" aria-label={ph}>
              <option value="">{ph}</option>
              {(cities.data || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          ))}
          <select value={dur} onChange={(e) => setDur(e.target.value)} className="input" aria-label="Müddət">
            <option value="">Müddətsiz (admin bitirir)</option>
            {[60, 180, 720, 1440, 4320, 10080].map((m) => <option key={m} value={m}>{m < 1440 ? `${m / 60} saat` : `${m / 1440} gün`}</option>)}
          </select>
        </div>
        <button onClick={create} disabled={running || !a || !b || a === b} className="btn btn-primary w-full sm:w-auto">Duel yarat</button>
        {running && <p className="hint mt-3">Yeni duel yaratmaq üçün əvvəl aktiv dueli bitirin.</p>}
      </div>
    </div>
  );
}
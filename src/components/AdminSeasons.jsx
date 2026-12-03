import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CalendarClock, Flag } from 'lucide-react';
import { fetchSeasons, endSeason } from '../redux/adminSlice';
import { fmtDate } from '../utils/money';

export default function AdminSeasons() {
  const dispatch = useDispatch();
  const raw = useSelector((s) => s.admin.seasons);
  useEffect(() => { dispatch(fetchSeasons()); }, [dispatch]);

  const list = Array.isArray(raw) ? raw : [];
  const current = list.find((s) => s.status === 'active');
  const end = () => { if (window.confirm('Mövsüm bitirilsin? İlk 3 oyunçuya medal, ilk 3 klana kubok veriləcək, mövsüm xalları sıfırlanacaq.')) dispatch(endSeason()); };

  return (
    <div className="space-y-5">
      <div className="card">
        <h3 className="title-card mb-4 inline-flex items-center gap-2"><CalendarClock size={20} className="text-pink" /> Aktiv mövsüm</h3>
        {current ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><p className="text-[18px] font-bold">Mövsüm {current.number}</p><p className="text-[14px] text-tx2 mt-1">Başlayıb: {fmtDate(current.startedAt)}</p></div>
            <button onClick={end} className="btn btn-danger w-full sm:w-auto"><Flag /> Mövsümü bitir</button>
          </div>
        ) : <p className="text-[14px] text-tx3">Aktiv mövsüm yoxdur (ilk sorğuda avtomatik yaranır).</p>}
      </div>
      <div className="card">
        <h3 className="title-card mb-4">Mövsüm tarixçəsi</h3>
        <div className="space-y-2.5">
          {list.map((s) => (
            <div key={s._id || s.number} className="row-item flex flex-wrap items-center justify-between gap-2 text-[14px]">
              <span className="font-bold">Mövsüm {s.number}</span>
              <span className="text-tx3">{fmtDate(s.startedAt)} – {s.endedAt ? fmtDate(s.endedAt) : '...'}</span>
              <span className="text-tx2">{s.winners && s.winners[0] ? `🏆 ${s.winners[0].username}` : ''}{s.topClan && s.topClan.name ? ` · 🛡️ ${s.topClan.name}` : ''}</span>
              <span className={`badge ${s.status === 'active' ? 'badge-ok' : 'badge-neutral'}`}>{s.status === 'active' ? 'Aktiv' : 'Bitib'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
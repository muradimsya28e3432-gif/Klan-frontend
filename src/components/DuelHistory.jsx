import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Flag } from 'lucide-react';
import { fetchDuelHistory } from '../redux/duelSlice';
import { azn, fmtDate } from '../utils/money';
import { winnerText } from '../utils/battle';

// Son şəhər duelləri (arxiv: Döyüşlər → "Bitib")
export default function DuelHistory() {
  const dispatch = useDispatch();
  const history = useSelector((s) => s.duel.history);
  const status = useSelector((s) => s.duel.duel && s.duel.duel.status);

  useEffect(() => { dispatch(fetchDuelHistory()); }, [dispatch, status]);

  if (!history.length) return null;
  return (
    <div className="page-wrap !pt-0">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="title-card inline-flex items-center gap-2"><Flag size={22} className="text-pink" /> Son duellər</h3>
          <Link to="/battles" className="text-[13px] text-pink font-semibold">Arxiv</Link>
        </div>
        <div className="space-y-2.5">
          {history.map((d) => (
            <Link key={d.id} to={`/battles/${d.id}`} className="row-item flex flex-wrap justify-between items-center gap-2 text-[14px] hover:border-line2 transition">
              <span className="font-bold">{d.nameA} vs {d.nameB}</span>
              <span className="text-mint font-semibold">{winnerText(d)}</span>
              <span className="text-tx2">Fond: {azn(d.pool)}</span>
              <span className="text-tx3 text-[12px]">{d.finishedAt ? fmtDate(d.finishedAt) : ''}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
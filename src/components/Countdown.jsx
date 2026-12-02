import { Clock } from 'lucide-react';
import useNow from '../hooks/useNow';

const pad = (n) => String(n).padStart(2, '0');

// to: ISO tarix. Vaxt bitibsə "bitdi" göstərir
export default function Countdown({ to, label = '' }) {
  const now = useNow();
  if (!to) return null;
  const diff = new Date(to).getTime() - now;
  if (diff <= 0) return <span className="badge badge-neutral"><Clock size={14} /> {label} bitdi</span>;
  const s = Math.floor(diff / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return (
    <span className="badge badge-warn">
      <Clock size={14} /> {label} {d > 0 ? `${d}g ` : ''}{pad(h)}:{pad(m)}:{pad(s % 60)}
    </span>
  );
}
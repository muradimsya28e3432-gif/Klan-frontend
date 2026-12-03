import { initial } from '../utils/money';
import { isUrl } from '../utils/clan';

// Profil şəkli (https linki varsa) və ya adın ilk hərfi. size: piksel
export default function Avatar({ name, url, size = 40, square = false, className = '' }) {
  const shape = square ? 'rounded-2xl bg-violet/25 border border-violet/50 text-[#c9b6ff]' : 'rounded-full bg-pink border-2 border-pink2 text-white';
  return (
    <div className={`${shape} font-bold flex items-center justify-center shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>
      {isUrl(url) ? <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" /> : initial(name)}
    </div>
  );
}
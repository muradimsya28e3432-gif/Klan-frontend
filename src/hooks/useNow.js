import { useEffect, useState } from 'react';

// Hər `ms` millisaniyədən bir cari vaxtı qaytarır (geriyə sayım üçün)
export default function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
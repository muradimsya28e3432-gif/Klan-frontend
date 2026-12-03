import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

// GET sorğusu üçün sadə hook: { data, error, loading, reload, setData }. path = null olanda sorğu göndərilmir
export default function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(path));

  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError('');
    try { setData(await api(path)); } catch (e) { setError(e.message); }
    setLoading(false);
  }, [path]);

  useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload, setData };
}
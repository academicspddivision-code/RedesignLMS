import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

/**
 * GET a /api/v1 endpoint for the logged-in user.
 *   const { data, loading, error, reload, setData } = useApi('/peserta/dashboard');
 * Pass null as path to skip the request.
 */
export function useApi(path, query) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState(null);
  const queryKey = JSON.stringify(query || {});
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!path) return null;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await api.get(path, JSON.parse(queryKey));
      if (id === requestId.current) setData(result);
      return result;
    } catch (err) {
      if (id === requestId.current) setError(err);
      return null;
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [path, queryKey]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load, setData };
}

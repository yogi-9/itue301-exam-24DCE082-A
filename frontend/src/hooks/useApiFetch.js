import { useCallback, useEffect, useState } from 'react';

/**
 * Reusable data-fetching hook — one place for loading / error / retry.
 * Every page-level GET goes through this so state handling is consistent:
 *   const { data, loading, error, refetch } = useApiFetch(fetchMyParcels);
 */
export default function useApiFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [attempt, setAttempt] = useState(0);

  const refetch = useCallback(() => setAttempt((a) => a + 1), []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setState((s) => ({ ...s, loading: true, error: '' }));
      try {
        const res = await fetcher();
        if (!cancelled) setState({ data: res.data, loading: false, error: '' });
      } catch (err) {
        if (!cancelled) {
          setState((s) => ({ ...s, loading: false, error: err.message || 'Something went wrong.' }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, ...deps]);

  return { ...state, refetch };
}

import { useCallback, useEffect, useRef, useState } from 'react';

/** 비동기 로딩 상태를 관리한다. reload(true)는 캐시를 무시하고 다시 불러온다. */
export function useAsync<T>(fn: (force: boolean) => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);

  const run = useCallback((force = false) => {
    const id = ++seq.current;
    setLoading(true);
    setError(undefined);
    fn(force)
      .then((d) => id === seq.current && setData(d))
      .catch((e: unknown) => id === seq.current && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => id === seq.current && setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { run(false); }, [run]);
  return { data, error, loading, reload: run };
}

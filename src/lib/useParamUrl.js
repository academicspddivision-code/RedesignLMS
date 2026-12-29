import { useCallback, useEffect, useState } from 'react';

const baca = (kunci) => new URLSearchParams(window.location.search).get(kunci) || '';

/**
 * State kept in the address, so refresh, Back and shared links work:
 *   const [kursus, setKursus] = useParamUrl('kursus');   // ?kursus=12 -> '12', absent -> ''
 */
export function useParamUrl(kunci) {
  const [nilai, setNilai] = useState(() => baca(kunci));
  useEffect(() => {
    const onPop = () => setNilai(baca(kunci));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [kunci]);

  const ubah = useCallback((v) => {
    const url = v ? `${window.location.pathname}?${kunci}=${encodeURIComponent(v)}` : window.location.pathname;
    window.history.pushState(window.history.state, '', url);
    setNilai(v ? String(v) : '');
    window.scrollTo({ top: 0 });
  }, [kunci]);
  return [nilai, ubah];
}

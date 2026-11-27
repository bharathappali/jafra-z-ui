import { useEffect, useState } from 'react';

/** Shared breakpoints: 1180 (KUSMA sheet), 860 (attention 1-col), 640 (phone). */
export const BREAKPOINTS = { sheet: 1180, attention: 860, phone: 640, topbar: 700 };

export function useNarrow(maxWidth = BREAKPOINTS.phone) {
  const query = `(max-width: ${maxWidth}px)`;
  const [match, setMatch] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  ));
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatch(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return match;
}

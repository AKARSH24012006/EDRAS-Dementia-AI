import { useEffect, useRef, useState } from 'react';

// The page colours live on a fixed layer. Changing page fades a new layer in over the old one,
// which the graphics chip does alone, instead of repainting the whole page every frame.
export default function Backdrop({ page }) {
  const [layers, setLayers] = useState([{ page, k: 0 }]);
  const k = useRef(0);
  useEffect(() => {
    setLayers((l) => (l[l.length - 1].page === page ? l : [...l.slice(-1), { page, k: ++k.current }]));
    const t = setTimeout(() => setLayers((l) => l.slice(-1)), 1000);
    return () => clearTimeout(t);
  }, [page]);
  return layers.map((l) => <div key={l.k} data-page={l.page} className={`backdrop ${l.k ? 'is-new' : ''}`} aria-hidden="true" />);
}

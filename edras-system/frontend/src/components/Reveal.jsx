import { useEffect, useRef, useState } from 'react';

// Text that rises into place every time it scrolls into view, in either direction.
// With `text`, words arrive one after another; otherwise the children move as one.
export default function Reveal({ as: Tag = 'div', text, children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!('IntersectionObserver' in window)) { setShown(true); return undefined; }
    // Appears once a third is on screen, resets only when fully gone, so it never flickers at the edge.
    const io = new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1]; // fast scrolling queues several; only the newest is true
      if (!e.isIntersecting) setShown(false);
      else if (e.intersectionRatio >= 0.3) setShown(true);
    }, { threshold: [0, 0.3], rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const words = text?.split(' ');
  return (
    <Tag ref={ref} className={`${className} ${words ? 'reveal-words' : 'reveal-block'} ${shown ? 'is-in' : ''}`} style={{ '--d': `${delay}ms` }}>
      {words ? words.map((w, i) => <span key={i}><span className="rw" style={{ '--i': i }}>{w}</span>{i < words.length - 1 ? ' ' : ''}</span>) : children}
    </Tag>
  );
}

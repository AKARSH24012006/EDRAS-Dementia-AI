import { useRef } from 'react';

// A solid coloured block with real thickness. It tilts towards the pointer and sinks when pressed.
export default function Block({ as: Tag = 'button', tone = 'violet', fill = true, className = '', children, ...props }) {
  const ref = useRef(null);
  const move = (e) => {
    if (e.pointerType === 'touch') return;
    const el = ref.current, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 11).toFixed(2)}deg`); el.style.setProperty('--ry', `${(x * 13).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(0)}%`); el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const leave = () => { ref.current.style.setProperty('--rx', '0deg'); ref.current.style.setProperty('--ry', '0deg'); };
  return (
    <div className={`block-wrap ${fill ? 'h-full' : ''}`}>
      <Tag ref={ref} data-tone={tone} onPointerMove={move} onPointerLeave={leave} className={`block3d ${fill ? 'h-full' : ''} ${className}`} {...props}>{children}</Tag>
    </div>
  );
}

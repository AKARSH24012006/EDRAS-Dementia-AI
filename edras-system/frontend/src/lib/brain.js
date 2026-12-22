// Lets any signed-in page pose the brain that lives behind the app.
import { createContext, useContext, useEffect } from 'react';

export const BrainContext = createContext(() => {});

const WIDE = { x: 0.5, y: 0.27, scale: 0.7, slice: 0, sliceY: 0.8, atrophy: 0, opacity: 1, spin: 0.0022, focus: -1, alive: 1, play: 0, morph: 0 };
const PHONE = { x: 0, y: 1.2, scale: 0.54, slice: 0, sliceY: 0.8, atrophy: 0, opacity: 1, spin: 0.0022, focus: -1, alive: 1, play: 0, morph: 0 };

export const riskToAtrophy = (risk) => Math.min(1, Math.max(0, ((Number(risk) || 0) - 5) / 87));

export function useBrain(pose, phonePose) {
  const set = useContext(BrainContext);
  const key = JSON.stringify([pose, phonePose]);
  useEffect(() => {
    const apply = () => set(window.innerWidth < 1024 ? { ...PHONE, ...pose, x: 0, y: PHONE.y, scale: PHONE.scale, ...phonePose } : { ...WIDE, ...pose });
    apply();
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, [key, set]); // eslint-disable-line react-hooks/exhaustive-deps
}

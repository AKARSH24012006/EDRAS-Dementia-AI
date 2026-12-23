// Animations follow the device's own setting unless the person chooses here.
const KEY = 'edras_motion'; // 'on' | 'off' | unset
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const deviceWantsLess = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const motionChoice = () => read();
export const lessMotion = () => { const c = read(); return c === 'on' ? false : c === 'off' ? true : deviceWantsLess(); };
// Everything reads the setting as it starts, so a reload applies it everywhere at once.
export function setMotion(on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } window.location.reload(); }

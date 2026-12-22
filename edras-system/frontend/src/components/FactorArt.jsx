// One small looping drawing per risk factor, so each card can be read at a glance.
const K = '#1b1238', W = '#ffffff';
const line = { fill: 'none', stroke: K, strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round' };
const ART = {
  edu: <><path d="M20 78V30q22-10 40 4v48q-18-13-40-4z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" /><path d="M100 78V30q-22-10-40 4v48q18-13 40-4z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" /><path className="fa-page" d="M60 82V34q14-12 34-6v46q-20-5-34 8z" fill={K} /></>,
  hearing: <><path d="M40 84c-8-8-6-16-10-26-6-22 8-38 26-38s28 14 26 30c-2 14-14 16-16 28-2 10-14 16-26 6z" fill={W} stroke={K} strokeWidth="6" /><path d="M46 48c0-14 20-14 20 0" {...line} /><path className="fa-wave" d="M94 34q8 14 0 28" {...line} /><path className="fa-wave" style={{ animationDelay: '.25s' }} d="M106 26q13 22 0 44" {...line} /></>,
  ldl: <><path d="M6 28H114M6 72H114" {...line} />{[0, 1, 2, 3].map((i) => <circle key={i} className="fa-flow" style={{ animationDelay: `${-i * 0.9}s` }} cx="0" cy={i % 2 ? 42 : 58} r="9" fill={i % 2 ? W : K} />)}</>,
  depression: <><circle cx="70" cy="38" r="20" fill={W} stroke={K} strokeWidth="6" /><path className="fa-cloud" d="M30 78h54a15 15 0 0 0 0-30 22 22 0 0 0-42-4 17 17 0 0 0-12 34z" fill={K} /></>,
  tbi: <><path className="fa-drop" d="M18 62a42 42 0 0 1 84 0z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" /><path d="M30 72q30 26 60 0" {...line} /></>,
  inactive: <>{[0, 1, 2, 3].map((i) => <ellipse key={i} className="fa-step" style={{ animationDelay: `${i * 0.4}s` }} cx={20 + i * 27} cy={i % 2 ? 34 : 66} rx="13" ry="8" fill={i % 2 ? W : K} />)}</>,
  diabetes: <><path d="M60 12c18 24 28 36 28 50a28 28 0 0 1-56 0c0-14 10-26 28-50z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" /><path className="fa-dash" d="M42 62h10l6-14 8 24 5-10h8" {...line} strokeWidth="5" /></>,
  smoking: <><rect x="14" y="64" width="70" height="16" rx="5" fill={W} stroke={K} strokeWidth="6" /><rect x="84" y="61" width="18" height="22" rx="5" fill={K} /><path className="fa-smoke" d="M96 50c-10-10 10-16 0-28" {...line} /><path className="fa-smoke" style={{ animationDelay: '.9s' }} d="M80 50c-10-10 10-16 0-28" {...line} /></>,
  bp: <path className="fa-beat" d="M60 86C20 58 18 40 26 28c9-12 26-10 34 6 8-16 25-18 34-6 8 12 6 30-34 58z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" />,
  obesity: <><path d="M16 80a44 44 0 0 1 88 0z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" /><path className="fa-needle" d="M60 78V46" {...line} /></>,
  alcohol: <><path d="M36 14h48l-6 38a18 18 0 0 1-36 0z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" /><path className="fa-level" d="M41 34h38l-4 18a15 15 0 0 1-30 0z" fill={K} /><path d="M60 70v18M44 88h32" {...line} /></>,
  isolation: <><g className="fa-left"><circle cx="40" cy="34" r="14" fill={K} /><path d="M18 84a22 22 0 0 1 44 0z" fill={K} /></g><g className="fa-right"><circle cx="80" cy="34" r="14" fill={W} /><path d="M58 84a22 22 0 0 1 44 0z" fill={W} /></g></>,
  pollution: <><path d="M12 84V50l22 12V50l22 12V26h14v58z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" />{[0, 1, 2].map((i) => <circle key={i} className="fa-puff" style={{ animationDelay: `${i * 0.8}s` }} cx="66" cy="20" r="9" fill={K} />)}</>,
  vision: <><path d="M10 50q50-52 100 0-50 52-100 0z" fill={W} stroke={K} strokeWidth="6" strokeLinejoin="round" /><circle className="fa-look" cx="60" cy="50" r="15" fill={K} /></>,
};
export default function FactorArt({ id, className = '' }) { return <svg viewBox="0 0 120 100" className={`fa ${className}`} aria-hidden="true">{ART[id]}</svg>; }

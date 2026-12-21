// One place for the four dementia stages: order, short names and colours.
export const STAGES = ['Non Demented', 'Very Mild Dementia', 'Mild Dementia', 'Moderate Dementia'];

export const STAGE_META = {
  'Non Demented': { i: 0, short: 'Healthy', long: 'Non Demented', cdr: 'CDR 0', fg: 'text-emerald-700 dark:text-emerald-300', bg: 'bg-emerald-500/12', bd: 'border-emerald-500/30', fill: 'bg-emerald-500', grad: 'from-emerald-400 to-teal-500', hex: '#10b981' },
  'Very Mild Dementia': { i: 1, short: 'Very mild', long: 'Very Mild Dementia', cdr: 'CDR 0.5', fg: 'text-blue-700 dark:text-blue-300', bg: 'bg-blue-500/12', bd: 'border-blue-500/30', fill: 'bg-blue-500', grad: 'from-sky-400 to-blue-600', hex: '#3b82f6' },
  'Mild Dementia': { i: 2, short: 'Mild', long: 'Mild Dementia', cdr: 'CDR 1', fg: 'text-amber-700 dark:text-amber-300', bg: 'bg-amber-500/14', bd: 'border-amber-500/35', fill: 'bg-amber-500', grad: 'from-amber-400 to-orange-500', hex: '#f59e0b' },
  'Moderate Dementia': { i: 3, short: 'Moderate', long: 'Moderate Dementia', cdr: 'CDR 2', fg: 'text-red-700 dark:text-red-300', bg: 'bg-red-500/12', bd: 'border-red-500/30', fill: 'bg-red-500', grad: 'from-rose-500 to-red-600', hex: '#ef4444' },
};

// Live data sometimes uses older labels ("Non Demented (ND)", "Very Mild (VMD)").
export function normaliseStage(name = '') {
  const n = name.toLowerCase();
  if (n.startsWith('non') || n.includes('no dementia')) return STAGES[0];
  if (n.includes('very')) return STAGES[1];
  if (n.includes('moderate')) return STAGES[3];
  if (n.includes('mild')) return STAGES[2];
  return null;
}

export const stageMeta = (name) => STAGE_META[normaliseStage(name)] || { i: -1, short: name || 'Unknown', long: name || 'Unknown', cdr: '', fg: 'text-muted', bg: 'bg-slate-500/10', bd: 'border-slate-500/20', fill: 'bg-slate-400', grad: 'from-slate-400 to-slate-500', hex: '#94a3b8' };

// Recorded outputs of the trained model on held-out OASIS patients (never seen in training).
// Used on the landing page when the free server is asleep; the live model is tried first.
export const SAMPLE_SCANS = [
  {
    id: 'nd', file: '/samples/non_demented-0244-113.jpg', patient: 'OAS1_0244', truth: 'Non Demented',
    recorded: { predicted: 'Very Mild Dementia', probs: { "Non Demented": 0.0603, "Very Mild Dementia": 0.7688, "Mild Dementia": 0.1169, "Moderate Dementia": 0.0539 } },
  },
  {
    id: 'vmd', file: '/samples/very_mild_dementia-0046-115.jpg', patient: 'OAS1_0046', truth: 'Very Mild Dementia',
    recorded: { predicted: 'Very Mild Dementia', probs: { "Non Demented": 0.0858, "Very Mild Dementia": 0.861, "Mild Dementia": 0.0204, "Moderate Dementia": 0.0328 } },
  },
  {
    id: 'md', file: '/samples/mild_dementia-0184-110.jpg', patient: 'OAS1_0184', truth: 'Mild Dementia',
    recorded: { predicted: 'Mild Dementia', probs: { "Non Demented": 0.1307, "Very Mild Dementia": 0.1525, "Mild Dementia": 0.669, "Moderate Dementia": 0.0478 } },
  },
  {
    id: 'mod', file: '/samples/moderate_dementia-0351-150.jpg', patient: 'OAS1_0351', truth: 'Moderate Dementia',
    recorded: { predicted: 'Mild Dementia', probs: { "Non Demented": 0.3902, "Very Mild Dementia": 0.0796, "Mild Dementia": 0.4777, "Moderate Dementia": 0.0525 } },
  },
];

export const MODEL_FACTS = {
  name: 'EfficientNet-B0, fine-tuned on OASIS-1',
  scanAccuracy: 77.8,
  sliceAccuracy: 73.5,
  testPatients: 53,
  trainPatients: 294,
  recall: [
    ['Non Demented', 84],
    ['Very Mild Dementia', 49],
    ['Mild Dementia', 26],
    ['Moderate Dementia', 0],
  ],
  cohort: [266, 58, 21, 2],
};

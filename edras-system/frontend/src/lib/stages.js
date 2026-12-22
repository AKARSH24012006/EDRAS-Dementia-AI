// One place for the four dementia stages: order, short names and colours.
export const STAGES = ['Non Demented', 'Very Mild Dementia', 'Mild Dementia', 'Moderate Dementia'];

export const STAGE_META = {
  'Non Demented': { i: 0, short: 'Healthy', long: 'Non Demented', cdr: 'CDR 0', color: 'var(--st0)' },
  'Very Mild Dementia': { i: 1, short: 'Very mild', long: 'Very Mild Dementia', cdr: 'CDR 0.5', color: 'var(--st1)' },
  'Mild Dementia': { i: 2, short: 'Mild', long: 'Mild Dementia', cdr: 'CDR 1', color: 'var(--st2)' },
  'Moderate Dementia': { i: 3, short: 'Moderate', long: 'Moderate Dementia', cdr: 'CDR 2', color: 'var(--st3)' },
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

export const stageMeta = (name) => STAGE_META[normaliseStage(name)] || { i: -1, short: name || 'Unknown', long: name || 'Unknown', cdr: '', color: 'var(--w-dim)' };

// Computer-drawn slices, not patients: OASIS terms do not allow sharing real scans publicly.
// `drawnAs` is what the drawing imitates, not a diagnosis. `recorded` is the real model's output on the drawing.
export const SAMPLE_SCANS = [
  {
    id: 'nd', file: '/samples/synthetic-healthy-1.jpg', drawnAs: 'Non Demented',
    recorded: { predicted: 'Non Demented', probs: { 'Non Demented': 0.7367, 'Very Mild Dementia': 0.1426, 'Mild Dementia': 0.0541, 'Moderate Dementia': 0.0666 } },
  },
  {
    id: 'vmd', file: '/samples/synthetic-very-mild-1.jpg', drawnAs: 'Very Mild Dementia',
    recorded: { predicted: 'Non Demented', probs: { 'Non Demented': 0.6471, 'Very Mild Dementia': 0.2264, 'Mild Dementia': 0.0575, 'Moderate Dementia': 0.069 } },
  },
  {
    id: 'md', file: '/samples/synthetic-mild-1.jpg', drawnAs: 'Mild Dementia',
    recorded: { predicted: 'Non Demented', probs: { 'Non Demented': 0.4665, 'Very Mild Dementia': 0.3943, 'Mild Dementia': 0.0657, 'Moderate Dementia': 0.0735 } },
  },
  {
    id: 'mod', file: '/samples/synthetic-moderate-1.jpg', drawnAs: 'Moderate Dementia',
    recorded: { predicted: 'Non Demented', probs: { 'Non Demented': 0.4697, 'Very Mild Dementia': 0.3959, 'Mild Dementia': 0.0649, 'Moderate Dementia': 0.0695 } },
  },
];

export const MODEL_FACTS = {
  name: 'EfficientNet-B0, fine-tuned on OASIS-1',
  scanAccuracy: 77.8,
  scanAccuracy60: 53.8, // people aged 60+, the group EDRAS is meant for (26 test scans)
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

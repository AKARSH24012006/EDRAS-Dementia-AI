// The parts EDRAS names on the 3D brain. Order matches the `part` attribute in BrainStage.
//   dir   which way the part slides out (x is mirrored on the other side)
//   at    where its label line touches the brain
//   slot  where the label sits, in brain half-widths / half-heights from its centre
export const PARTS = [
  { name: 'Frontal lobe', does: 'Plans and decides', dir: [0.08, 0.14, 0.38], at: [0.5, 0.42, 0.85], slot: [-0.72, 1.0], align: 'end' },
  { name: 'Parietal lobe', does: 'Feels touch and space', dir: [0.1, 0.5, -0.06], at: [0.45, 0.78, -0.2], slot: [0.3, 1.34], align: 'mid' },
  { name: 'Temporal lobe', does: 'Hears and understands', dir: [0.5, -0.2, 0.12], at: [0.85, -0.42, 0.45], slot: [-0.86, -0.7], align: 'end' },
  { name: 'Occipital lobe', does: 'Turns light into sight', dir: [0.06, 0.12, -0.36], at: [0.4, 0.3, -0.98], slot: [0.84, 0.92], align: 'start' },
  { name: 'Cerebellum', does: 'Keeps you balanced', dir: [0.05, -0.2, -0.3], at: [0.4, -0.6, -0.98], slot: [1.08, -0.62], align: 'start' },
  { name: 'Brainstem', does: 'Keeps you breathing', dir: [0, -0.4, 0], at: [0.08, -1.02, -0.3], slot: [0.52, -1.24], align: 'start' },
  { name: 'Hippocampus', does: 'Makes new memories', dir: [0.8, -0.14, 0.1], at: [0.42, -0.24, 0.1], slot: [-0.12, -1.3], align: 'end' },
  { name: 'Ventricles', does: 'Fluid spaces, wider as the brain shrinks', dir: [0.75, 0.16, 0], at: [0.2, 0.34, 0.05], slot: [-0.2, 1.4], align: 'end' },
];

// 2024 Lancet Commission on dementia prevention: 14 modifiable risk factors and
// their population attributable fractions (share of dementia cases worldwide).
export const FACTORS = [
  { id: 'edu', stage: 'Early life', name: 'Less education', paf: 5, q: 'Fewer than 12 years of formal education', act: 'Keep learning: a language, an instrument, a course. Cognitive reserve keeps growing at any age.' },
  { id: 'hearing', stage: 'Midlife', name: 'Hearing loss', paf: 7, q: 'Trouble following conversations, or untreated hearing loss', act: 'Get a hearing test and use hearing aids if advised. Protect ears from loud noise.' },
  { id: 'ldl', stage: 'Midlife', name: 'High LDL cholesterol', paf: 7, q: 'LDL above target, or not checked in 5 years', act: 'Check cholesterol from age 40. Lower high LDL with diet, activity, and statins if your doctor prescribes them.' },
  { id: 'depression', stage: 'Midlife', name: 'Depression', paf: 3, q: 'Low mood most days for two weeks or more', act: 'Talk to a doctor or counsellor. Treating depression is linked to lower dementia risk.' },
  { id: 'tbi', stage: 'Midlife', name: 'Head injury', paf: 3, q: 'Past concussion, or contact sports / riding without a helmet', act: 'Wear helmets for cycling and two-wheelers; use seatbelts; reduce fall hazards at home.' },
  { id: 'inactive', stage: 'Midlife', name: 'Physical inactivity', paf: 2, q: 'Less than 150 minutes of moderate exercise a week', act: 'Build to 150 minutes a week of brisk walking, cycling or swimming, plus two strength sessions.' },
  { id: 'diabetes', stage: 'Midlife', name: 'Diabetes', paf: 2, q: 'Diagnosed diabetes or high blood sugar', act: 'Keep HbA1c in your target range; regular reviews with your doctor.' },
  { id: 'smoking', stage: 'Midlife', name: 'Smoking', paf: 2, q: 'Currently smoke or use tobacco', act: 'Stopping helps at any age. Ask about cessation support and nicotine replacement.' },
  { id: 'bp', stage: 'Midlife', name: 'High blood pressure', paf: 2, q: 'Blood pressure above 130/80, or not checked recently', act: 'Aim for systolic 130 mmHg or lower from age 40. Reduce salt; take medication as prescribed.' },
  { id: 'obesity', stage: 'Midlife', name: 'Obesity', paf: 1, q: 'BMI of 30 or more', act: 'Small sustained changes: more vegetables and pulses, fewer refined carbs, regular movement.' },
  { id: 'alcohol', stage: 'Midlife', name: 'Heavy drinking', paf: 1, q: 'More than 21 units a week (about 10 drinks)', act: 'Keep under 14 units a week, with alcohol-free days.' },
  { id: 'isolation', stage: 'Late life', name: 'Social isolation', paf: 5, q: 'Rarely meet or talk with friends and family', act: 'Schedule regular contact: a weekly call, a community group, volunteering, shared meals.' },
  { id: 'pollution', stage: 'Late life', name: 'Air pollution', paf: 3, q: 'Live or work near heavy traffic or smoke', act: 'Use air-quality alerts, avoid busy roads for walks, ventilate cooking smoke.' },
  { id: 'vision', stage: 'Late life', name: 'Untreated vision loss', paf: 2, q: 'Blurred vision, cataracts, or no eye test in 2 years', act: 'Have an eye test; treat cataracts and use the right glasses.' },
];

export const TOTAL = FACTORS.reduce((a, f) => a + f.paf, 0);

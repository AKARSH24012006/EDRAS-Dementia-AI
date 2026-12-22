import { ExternalLink, Printer } from 'lucide-react';
import { Hero, H2, Page } from '../components/ui';
import { useBrain } from '../lib/brain';
import { useLocalState } from '../lib/hooks';
import { FACTORS, TOTAL } from '../lib/riskFactors';

const GROUPS = [['Early life', 'Before 18'], ['Midlife', '18 to 65'], ['Late life', 'After 65']];
const CHOICES = [['yes', 'Applies to me'], ['managed', 'On it'], ['no', 'No']];
const FILL = { yes: 'var(--st2)', managed: 'var(--st0)', no: 'color-mix(in srgb, var(--w-ink) 30%, transparent)' };

export default function RiskPlan() {
  const [answers, setAnswers] = useLocalState('edras_risk', {});
  const set = (id, v) => setAnswers({ ...answers, [id]: answers[id] === v ? undefined : v });
  const flagged = FACTORS.filter((f) => answers[f.id] === 'yes').sort((a, b) => b.paf - a.paf);
  const managed = FACTORS.filter((f) => answers[f.id] === 'managed');
  const answered = FACTORS.filter((f) => answers[f.id]).length;
  const share = flagged.reduce((a, f) => a + f.paf, 0);
  useBrain({ spin: 0.0018, atrophy: (share / TOTAL) * 0.45 });

  return (
    <>
      <Hero title="Fourteen things you can change." className="no-print" actions={<a href="#factors" className="s-btn s-btn-main">{answered ? `Continue, ${14 - answered} left` : 'Start answering'}</a>}>
        About {TOTAL}% of dementia cases worldwide are linked to factors people and societies can act on. Mark the ones that apply to you and you'll get a plan, biggest effect first.
      </Hero>

      <Page className="py-6 no-print">
        <div className="flex h-16 gap-1" role="img" aria-label={`You marked factors linked to ${share} of ${TOTAL} percentage points`}>
          {FACTORS.map((f) => <span key={f.id} title={`${f.name}: ${f.paf}%`} className="first:rounded-l-2xl transition-colors duration-500" style={{ flex: f.paf, background: FILL[answers[f.id]] || 'color-mix(in srgb, var(--w-b) 60%, transparent)' }} />)}
          <span className="rounded-r-2xl grid place-items-center text-sm text-dim bg-line px-2 text-center" style={{ flex: 100 - TOTAL }}>Age, genes and unknowns</span>
        </div>
        <p className="mt-4 text-dim max-w-[46rem]">Each block is one factor, as wide as its share of cases. These are figures for whole populations, not your personal odds.</p>
      </Page>

      <Page className="py-14 grid xl:grid-cols-[1.45fr_1fr] gap-x-20 gap-y-16">
        <div id="factors" className="space-y-16 no-print scroll-mt-24">
          {GROUPS.map(([g, ages]) => (
            <section key={g}>
              <H2>{g}</H2><p className="mt-2 text-dim">{ages}, when the evidence shows the strongest effect</p>
              <ul className="mt-7 rows">
                {FACTORS.filter((f) => f.stage === g).map((f) => (
                  <li key={f.id} className="py-6">
                    <div className="flex items-baseline justify-between gap-6"><h3 className="text-xl font-semibold tracking-tight">{f.name}</h3><span className="text-dim tnum whitespace-nowrap">{f.paf}% of cases</span></div>
                    <p className="mt-1 text-dim">{f.q}</p>
                    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={f.name}>{CHOICES.map(([v, l]) => <button key={v} onClick={() => set(f.id, v)} aria-pressed={answers[f.id] === v} className="s-chip">{l}</button>)}</div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside className="xl:sticky xl:top-28 h-fit surface p-7 sm:p-9" aria-live="polite">
          <h2 className="display text-[2rem]">Your plan</h2>
          {flagged.length === 0 ? <p className="mt-4 text-dim leading-relaxed">{answered ? 'Nothing needs work so far. Keep doing what you do.' : 'Factors you mark "Applies to me" turn into steps here.'}</p> : (
            <ol className="mt-7 space-y-7">{flagged.map((f, i) => <li key={f.id} className="flex gap-4 rise"><span className="display text-[1.6rem] text-accent w-7 shrink-0 tnum">{i + 1}</span><div><h3 className="font-semibold text-lg">{f.name}</h3><p className="mt-1 text-dim leading-relaxed">{f.act}</p></div></li>)}</ol>
          )}
          {managed.length > 0 && <p className="mt-7 pt-6 border-t border-line"><span className="text-ok font-semibold">Already on it:</span> <span className="text-dim">{managed.map((f) => f.name.toLowerCase()).join(', ')}</span></p>}
          {flagged.length > 0 && <button onClick={() => window.print()} className="s-btn s-btn-line s-btn-sm mt-8 no-print"><Printer className="w-4 h-4" />Print my plan</button>}
          <a href="https://www.thelancet.com/commissions/dementia-prevention-intervention-care" target="_blank" rel="noreferrer" className="mt-8 flex items-center gap-2 text-sm text-dim hover:text-ink underline underline-offset-4">From the 2024 Lancet Commission on dementia<ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /></a>
        </aside>
      </Page>
    </>
  );
}

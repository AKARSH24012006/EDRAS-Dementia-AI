import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Printer } from 'lucide-react';
import { Hero, H2, Page } from '../components/ui';
import BeadJar from '../components/BeadJar';
import Block from '../components/Block';
import FactorArt from '../components/FactorArt';
import { useBrain } from '../lib/brain';
import { useLocalState } from '../lib/hooks';
import { FACTORS, TOTAL } from '../lib/riskFactors';

const WHEN = { 'Early life': 'Matters most before 18', Midlife: 'Matters most from 18 to 65', 'Late life': 'Matters most after 65' };
const CARD = { 'Early life': 'sun', Midlife: 'sky', 'Late life': 'violet' };
const CHOICES = [['yes', 'Applies to me', '#ffa58c', '#d9633f'], ['managed', 'Already handling it', '#7fe0b5', '#2fa577'], ['no', 'Not me', '#ffffff', '#b9aee0']];
const SAID = { yes: 'applies to you', managed: 'handling it', no: 'not you' };
const plural = (n) => `${n} bead${n === 1 ? '' : 's'}`;

export default function RiskPlan() {
  const [answers, setAnswers] = useLocalState('edras_risk', {});
  const firstOpen = (a) => FACTORS.findIndex((f) => !a[f.id]);
  const [at, setAt] = useState(() => firstOpen(answers)); // -1 once everything is answered
  const [gone, setGone] = useState(null); // the card that is flying off
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useBrain({ morph: 1, x: 0.5, y: 0.24, scale: 0.68 }, { morph: 1 });

  const f = FACTORS[at];
  const flagged = useMemo(() => FACTORS.filter((x) => answers[x.id] === 'yes').sort((a, b) => b.paf - a.paf), [answers]);
  const managed = FACTORS.filter((x) => answers[x.id] === 'managed');
  const answered = FACTORS.filter((x) => answers[x.id]).length;

  const answer = (v) => {
    const next = { ...answers, [f.id]: v };
    setAnswers(next); setGone({ f, v }); clearTimeout(timer.current); timer.current = setTimeout(() => setGone(null), 520);
    const after = FACTORS.findIndex((x, i) => i > at && !next[x.id]);
    setAt(after >= 0 ? after : firstOpen(next));
  };
  const handle = (id) => setAnswers({ ...answers, [id]: 'managed' });
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  const face = (x) => (<>
    <span className="flex items-start justify-between gap-4"><FactorArt id={x.id} className="w-28 sm:w-44" /><span className="share"><b>{x.paf}</b>{x.paf === 1 ? 'bead' : 'beads'}</span></span>
    <span className="block display text-[2rem] sm:text-[3.2rem] mt-5">{x.name}</span>
    <span className="block mt-2 sm:mt-3 text-lg sm:text-[1.4rem] leading-snug">{x.q}</span>
    <span className="block mt-auto pt-6 font-semibold">{WHEN[x.stage]}</span>
  </>);

  return (
    <>
      <Hero title="You can change 14 things." hello="You can change" name="14 things" className="no-print" actions={<button onClick={() => go('jar')} className="s-btn s-btn-main">{answered === 0 ? 'Open the jar' : answered < 14 ? `Continue, ${14 - answered} left` : 'See my jar'}</button>}>
        {[`About ${TOTAL}% of dementia cases worldwide are linked to them.`, 'Answer 14 quick cards and get a plan, biggest effect first.']}
      </Hero>

      <section id="jar" className="no-print scroll-mt-28 lg:scroll-mt-24">
        <Page className="py-5 sm:py-10 grid lg:grid-cols-[1.12fr_1fr] gap-x-16 gap-y-12 items-center">
          <div className="min-w-0">
            <div className="relative min-h-[21rem] sm:min-h-[25rem] grid">
              {gone && <div className={`card-gone is-${gone.v}`} aria-hidden="true"><div className="block3d h-full" data-tone={CARD[gone.f.stage]}>{face(gone.f)}</div></div>}
              {f ? (
                <div key={f.id} className="card-in h-full" aria-live="polite"><Block as="article" aria-label={f.name} tone={CARD[f.stage]}>{face(f)}</Block></div>
              ) : (
                <div className="card-in h-full" aria-live="polite">
                  <Block as="article" aria-label="All done" tone="mint">
                    <span className="display text-[2.6rem] sm:text-[3.4rem]">All 14 done.</span>
                    <span className="text-xl mt-4 leading-snug">{flagged.length ? `${flagged.length} thing${flagged.length === 1 ? '' : 's'} to work on, worth ${plural(flagged.reduce((a, x) => a + x.paf, 0))} in the jar.` : 'Nothing needs work right now. Keep doing what you do.'}</span>
                    <span className="mt-auto pt-8 flex flex-wrap gap-3">
                      {flagged.length > 0 && <button onClick={() => go('plan')} className="s-btn s-btn-main">See my plan</button>}
                      <button onClick={() => { setAnswers({}); setAt(0); }} className="s-btn s-btn-line">Start over</button>
                    </span>
                  </Block>
                </div>
              )}
            </div>
            {f && (
              <div className="mt-7 sm:mt-9 grid sm:grid-cols-3 gap-3.5 sm:gap-4" role="group" aria-label={f.name}>
                {CHOICES.map(([v, l, face3, edge]) => <button key={v} onClick={() => answer(v)} aria-pressed={answers[f.id] === v} className="toy-btn" style={{ '--face': face3, '--edge': edge }}>{l}</button>)}
              </div>
            )}
            <div className="mt-9 flex items-center gap-2">
              <button onClick={() => setAt(at < 0 ? 13 : Math.max(0, at - 1))} disabled={at === 0} aria-label="Previous card" className="s-btn s-btn-text !w-11 !p-0 shrink-0"><ArrowLeft className="w-5 h-5" /></button>
              <ol className="flex-1 grid grid-cols-7 sm:grid-cols-14 gap-x-1 gap-y-2 justify-items-center" aria-label="Cards">
                {FACTORS.map((x, i) => <li key={x.id}><button onClick={() => setAt(i)} title={x.name} aria-current={i === at ? 'step' : undefined} aria-label={`${x.name}${answers[x.id] ? `, ${SAID[answers[x.id]]}` : ''}`} className="step-bead" data-a={answers[x.id] || 'open'}><span /></button></li>)}
              </ol>
              <button onClick={() => setAt(Math.min(13, at + 1))} disabled={at === 13 || at < 0} aria-label="Next card" className="s-btn s-btn-text !w-11 !p-0 shrink-0"><ArrowRight className="w-5 h-5" /></button>
            </div>
          </div>

          <div className="min-w-0">
            <BeadJar answers={answers} current={f?.id || null} />
            <p className="mt-7 text-xl font-semibold tracking-tight text-center">100 beads, 100 dementia cases.</p>
            <ul className="mt-4 mx-auto w-fit grid grid-cols-2 gap-x-8 gap-y-2 text-dim">
              {[['rest', 'Age, genes, unknown'], ['open', 'The 14 things'], ['yes', 'Applies to you'], ['managed', 'Handling it']].map(([k, l]) => <li key={k} className="flex items-center gap-2"><span className="key-bead" data-a={k} aria-hidden="true" />{l}</li>)}
            </ul>
            <p className="mt-4 text-sm text-dim text-center">Worldwide averages, not your personal odds.</p>
          </div>
        </Page>
      </section>

      <section id="plan" className="scroll-mt-28 lg:scroll-mt-24">
        <Page className="py-16">
          <H2>Your plan</H2>
          {flagged.length === 0 ? (
            <p className="lede mt-5">{managed.length ? 'Nothing left to start. Everything that applies to you is being handled.' : answered === 14 ? 'Nothing needs work right now.' : 'Every card you mark "Applies to me" lands here as a step.'}</p>
          ) : (
            <ol className="mt-10 grid md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-10">
              {flagged.map((x, i) => (
                <li key={x.id} className="rise">
                  <Block as="article" tone="coral" aria-label={x.name}>
                    <span className="flex items-center justify-between"><span className="num-bead">{i + 1}</span><FactorArt id={x.id} className="w-24" /></span>
                    <h3 className="display text-[1.8rem] mt-5">{x.name}</h3>
                    <p className="mt-3 text-lg leading-snug">{x.act}</p>
                    <span className="mt-auto pt-7 no-print"><button onClick={() => handle(x.id)} aria-label={`I'm on it: ${x.name}`} className="toy-btn !w-auto !min-h-12 !px-5" style={{ '--face': '#7fe0b5', '--edge': '#2fa577' }}><Check className="w-5 h-5" aria-hidden="true" />I'm on it</button></span>
                  </Block>
                </li>
              ))}
            </ol>
          )}
          {managed.length > 0 && (
            <div className="mt-14"><h3 className="text-xl font-semibold">Already handling</h3>
              <ul className="mt-5 flex flex-wrap gap-3">{managed.map((x) => <li key={x.id} className="done-pill"><Check className="w-4 h-4" aria-hidden="true" />{x.name}</li>)}</ul></div>
          )}
          <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-4 no-print">
            {flagged.length > 0 && <button onClick={() => window.print()} className="s-btn s-btn-line"><Printer className="w-4 h-4" />Print my plan</button>}
            <a href="https://www.thelancet.com/commissions/dementia-prevention-intervention-care" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-dim hover:text-ink underline underline-offset-4">From the 2024 Lancet Commission on dementia<ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" /></a>
          </div>
        </Page>
      </section>
    </>
  );
}

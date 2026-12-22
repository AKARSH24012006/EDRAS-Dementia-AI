import { useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { Note, Page } from '../components/ui';
import Block from '../components/Block';
import { Typed } from '../components/Lively';
import { useBrain } from '../lib/brain';

const PLANS = [
  { name: 'Basic Care', price: '$29', cycle: 'a month', line: 'For keeping an eye on one person.' },
  { name: 'Quarterly Pro', price: '$79', cycle: 'a quarter', line: 'For families working with a clinician.' },
  { name: 'Yearly Enterprise', price: '$249', cycle: 'a year', line: 'For clinics and research groups.' },
];
const ROWS = [
  ['MRI scan analysis', '10 a month', 'Unlimited', 'Unlimited'],
  ['Video visits', false, '5 a quarter', 'Unlimited'],
  ['Assistant, Brain Gym and Risk Plan', true, true, true],
  ['Printable reports', false, true, true],
  ['Change over time', false, true, true],
  ['Data export', false, false, true],
];
const Cell = ({ v }) => (v === true ? <Check className="w-5 h-5 text-ok" aria-label="Included" /> : v === false ? <Minus className="w-5 h-5 text-dim" aria-label="Not included" /> : <span>{v}</span>);

export default function SubscriptionPlans() {
  const [plan, setPlan] = useState(() => { try { return localStorage.getItem('edras_plan') || 'Quarterly Pro'; } catch { return 'Quarterly Pro'; } });
  const [note, setNote] = useState('');
  const i = Math.max(0, PLANS.findIndex((p) => p.name === plan));
  useBrain({ x: 0.62, y: 0.72, scale: 0.42, spin: 0.003 }, { opacity: 0 });
  const choose = (n) => { setPlan(n); try { localStorage.setItem('edras_plan', n); } catch { /* private mode */ } setNote(`You're on ${n}. No payment was taken.`); };
  return (
    <Page className="pt-10 lg:pt-16">
      <Typed as="h1" className="display text-[2.9rem] sm:text-[4.2rem] lg:text-[5rem] max-w-[12ch]" text="Pick how closely you watch." />
      <p className="lede mt-6">Example pricing for a research prototype. Switching plans is free and nothing is charged.</p>
      {note && <Note tone="ok" className="mt-8 max-w-xl">{note}</Note>}

      <div className="mt-14 grid md:grid-cols-3 gap-x-6 gap-y-9" role="radiogroup" aria-label="Plan">
        {PLANS.map((p, k) => {
          const on = k === i;
          return (
<Block key={p.name} tone={['sky', 'violet', 'mint'][k]} role="radio" aria-checked={on} onClick={() => choose(p.name)} className="min-h-[17rem]">
              <span className="flex items-center justify-between text-xl font-semibold">{p.name}<span className={`w-6 h-6 rounded-full border-2 grid place-items-center ${on ? 'border-ink' : 'border-line'}`} aria-hidden="true">{on && <span className="w-3 h-3 rounded-full bg-ink" />}</span></span>
              <span className="block mt-7"><span className={`display text-[4.2rem] tnum `}>{p.price}</span> <span className="text-dim">{p.cycle}</span></span>
              <span className="block mt-auto pt-6 text-dim">{p.line}</span>
            </Block>
          );
        })}
      </div>

      <div className="mt-12 overflow-x-auto" tabIndex={0} role="region" aria-label="Plan comparison">
        <table className="w-full text-left min-w-[36rem]">
          <thead className="sr-only"><tr><th>Feature</th>{PLANS.map((p) => <th key={p.name}>{p.name}</th>)}</tr></thead>
          <tbody>{ROWS.map(([f, ...cells]) => <tr key={f} className="border-b border-line"><th scope="row" className="py-5 pr-6 font-normal text-dim w-[34%]">{f}</th>{cells.map((v, k) => <td key={k} className={`py-5 pr-6 w-[22%] ${k === i ? 'text-ink font-semibold' : 'text-dim'}`}><Cell v={v} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    </Page>
  );
}

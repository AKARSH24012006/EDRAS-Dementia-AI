import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, Trash2, Upload } from 'lucide-react';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { Hero, H2, Note, Page, StageScale } from '../components/ui';
import Reveal from '../components/Reveal';
import { CardsDemo, ChatDemo, CountUp, DotsDemo, useInView } from '../components/Lively';
import Block from '../components/Block';
import { riskToAtrophy, useBrain } from '../lib/brain';
import { fmtDate, useLocalState } from '../lib/hooks';
import { FACTORS } from '../lib/riskFactors';

// Only the built-in demo account has a sample record. Real accounts never see someone else's numbers.
const SAMPLE = { stage: 'Very Mild Dementia', risk: 42, mmse: 25, moca: 23, date: '2026-08-04' };
const isDemo = () => (localStorage.getItem('edras_token') || '').startsWith('demo_');

function Score({ name, value, normal, what }) {
  const [ref, on] = useInView(0.5, '0px');
  const gap = normal - value;
  return (
    <div>
      <div ref={ref} className="flex items-baseline justify-between gap-4"><h3 className="text-xl font-semibold">{name}</h3><p className="display text-[2.6rem] tnum"><CountUp to={value} on={on} /><span className="text-lg text-dim font-normal tracking-normal"> of 30</span></p></div>
      <div className="relative mt-4 h-2 rounded-full bg-line">
        <div className="h-full rounded-full spectrum score-fill" style={{ width: `${(value / 30) * 100}%`, transform: `scaleX(${on ? 1 : 0})` }} />
        <span className="absolute -top-1.5 h-5 w-0.5 bg-ink" style={{ left: `${(normal / 30) * 100}%` }} aria-hidden="true" />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className={`verdict ${on ? 'is-in' : ''}`} style={{ '--v': gap > 0 ? '#ffd15c' : '#7fe0b5' }}>{gap > 0 ? `${gap} point${gap > 1 ? 's' : ''} under usual` : 'In the usual range'}</p>
        <p className="text-dim">Usual starts at {normal}</p>
      </div>
      <Reveal as="p" className="mt-4 text-xl font-semibold tracking-tight" delay={500} text={what} />
    </div>
  );
}

export default function PatientPortal({ setActiveTab, user }) {
  const rec = isDemo() ? SAMPLE : null;
  const first = (user?.full_name || 'there').split(' ')[0];
  useBrain({ atrophy: rec ? riskToAtrophy(rec.risk) : 0, play: 1, x: 0.47, y: 0.2, scale: 0.57 }, { play: 1, y: 1.16, scale: 0.46 });

  // What to do next, from what this person has already done in this browser.
  const [gym] = useLocalState('edras_gym', []);
  const [risk] = useLocalState('edras_risk', {});
  const next = useMemo(() => {
    const last = gym[gym.length - 1];
    const days = last ? Math.floor((Date.now() - new Date(last.date)) / 864e5) : null;
    const top = FACTORS.filter((f) => risk[f.id] === 'yes').sort((a, b) => b.paf - a.paf)[0];
    return [
      days === null ? ['Play one memory round', 'Takes a minute', 'brain-gym']
        : days >= 7 ? ['Time for this week’s Brain Gym', `Last played ${days} days ago`, 'brain-gym']
          : ['Brain Gym is up to date', `Last score ${last.score} of 100`, 'brain-gym'],
      top ? [`Work on ${top.name.toLowerCase()}`, 'Your biggest step', 'risk-plan'] : ['Find what you can change', '14 quick questions', 'risk-plan'],
      ['Ask anything', 'Plain answers', 'ai-chatbot'],
    ];
  }, [gym, risk]);

  const [docs, setDocs] = useLocalState(`edras_docs_${user?.username || 'me'}`, []);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [over, setOver] = useState(false);
  const input = useRef(null);
  const upload = async (file) => {
    if (!file) return;
    setBusy(true); setMsg(null);
    const add = (r) => setDocs((d) => [r, ...d]);
    try {
      const fd = new FormData(); fd.append('file', file); fd.append('patient_name', user?.full_name || 'Patient');
      const { data } = await http.post('/api/assessments/upload-patient-report', fd);
      add({ id: data?.report?.id ?? Date.now(), name: file.name, date: new Date().toISOString() });
      setMsg(['ok', `${file.name} was uploaded.`]);
    } catch (err) {
      if (!isNetworkError(err)) setMsg(['error', serverMessage(err, `${file.name} could not be uploaded. Use PDF, JPG, PNG, DICOM or CSV.`)]);
      else { add({ id: Date.now(), name: file.name, date: new Date().toISOString(), local: true }); setMsg(['warn', `The server is offline, so only the name of ${file.name} was noted here. Upload it again later.`]); }
    } finally { setBusy(false); }
  };

  return (
    <>
      <Hero title={`Hello, ${first}.`} hello="Hello," name={first} actions={<>
        <button onClick={() => setActiveTab('brain-gym')} className="s-btn s-btn-main">Train your memory</button>
        <button onClick={() => setActiveTab('telehealth')} className="s-btn s-btn-line">Talk to your clinician</button>
      </>}>
        {rec ? ['Your August scan shows very mild change.', 'Everyday life usually looks the same at this stage, and small steps help most now.'] : ['Your results will live here.', 'Nothing has been shared with you yet, so start with a one-minute memory test.']}
      </Hero>

      {rec ? (
        <Page className="py-14 grid lg:grid-cols-2 gap-x-20 gap-y-14">
          <section>
            <H2>Where you are</H2>
            <div className="mt-12"><StageScale stage={rec.stage} /></div>
            <p className="mt-10 flex items-center gap-4 text-xl font-semibold tracking-tight"><span className="bead" aria-hidden="true" />The amber beads above are your memory centre and fluid spaces.</p>
            <p className="mt-3 text-dim">Estimated from your MRI on {fmtDate(rec.date)}.</p>
          </section>
          <section>
            <H2>How you remember</H2>
            <div className="mt-8 space-y-10">
              <Score name="MMSE" value={rec.mmse} normal={24} what="Memory. Attention. Language." />
              <Score name="MoCA" value={rec.moca} normal={26} what="Finer. Spots small changes sooner." />
            </div>
          </section>
          <Note className="lg:col-span-2">You're in the demo account, so this is a sample record. Real accounts only show results a clinician has shared.</Note>
        </Page>
      ) : (
        <Page className="py-14"><H2>No scan shared yet</H2><p className="lede mt-5">When your clinician shares a result, you'll see where it sits between healthy and moderate, next to your memory scores.</p></Page>
      )}

      <Page className="py-14">
        <H2>What to do next</H2>
        <ul className="mt-10 grid md:grid-cols-3 gap-x-6 gap-y-9">
          {next.map(([t, d, to], i) => (
            <li key={t}>
              <Block tone={['coral', 'mint', 'sky'][i]} onClick={() => setActiveTab(to)} className="min-h-[19rem]">
                <span className="block h-24">{[<CardsDemo key="c" />, <DotsDemo key="d" marked={Object.values(risk).filter(Boolean).length} />, <ChatDemo key="t" />][i]}</span>
                <span className="display text-[2.1rem] mt-6 mb-8">{t}</span>
                <span className="mt-auto flex items-center justify-between font-semibold">{d}<span className="go" aria-hidden="true"><ArrowRight className="w-5 h-5" /></span></span>
              </Block>
            </li>
          ))}
        </ul>
      </Page>

      <Page className="py-14 grid lg:grid-cols-[1fr_1.3fr] gap-x-20 gap-y-8">
        <div>
          <H2>Your documents</H2>
          <Reveal as="p" className="mt-5 text-dim leading-relaxed" delay={150}>Keep everything for your next visit in one place. This is a public demo, so please don't upload real medical records.</Reveal>
        </div>
        <div>
          <button onClick={() => input.current?.click()} disabled={busy}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files[0]); }}
            className="surface w-full min-h-[10rem] grid place-items-center text-center p-6 transition-shadow" style={over ? { boxShadow: 'inset 0 0 0 2px var(--w-a)' } : {}}>
            <span className="flex flex-col items-center gap-3">{busy ? <Loader2 className="w-7 h-7 animate-spin" /> : <Upload className="w-7 h-7 text-accent" aria-hidden="true" />}<span className="text-lg font-semibold">{busy ? 'Uploading…' : 'Drop a file, or choose one'}</span><span className="text-dim">PDF, JPG, PNG, DICOM or CSV</span></span>
          </button>
          <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,.dcm,.dicom,.csv" className="sr-only" tabIndex={-1} aria-label="Choose a document" onChange={(e) => { upload(e.target.files[0]); e.target.value = ''; }} />
          {msg && <Note tone={msg[0]} className="mt-4">{msg[1]}</Note>}
          {docs.length > 0 && (
            <ul className="mt-6 rows">
              {docs.map((d) => (
                <li key={d.id} className="py-4 flex items-center gap-4">
                  <span className="min-w-0 flex-1"><span className="block font-semibold truncate">{d.name}</span><span className="text-sm text-dim">{d.local ? 'Not uploaded yet, ' : ''}{fmtDate(d.date)}</span></span>
                  <button onClick={() => setDocs((l) => l.filter((x) => x.id !== d.id))} className="s-btn s-btn-text s-btn-sm !w-11 !p-0" aria-label={`Remove ${d.name} from this list`}><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Page>
    </>
  );
}

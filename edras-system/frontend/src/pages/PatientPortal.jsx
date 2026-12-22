import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, Trash2, Upload } from 'lucide-react';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { Hero, H2, Note, Page, StageScale } from '../components/ui';
import Reveal from '../components/Reveal';
import Block from '../components/Block';
import { riskToAtrophy, useBrain } from '../lib/brain';
import { fmtDate, useLocalState } from '../lib/hooks';
import { FACTORS } from '../lib/riskFactors';

// Only the built-in demo account has a sample record. Real accounts never see someone else's numbers.
const SAMPLE = { stage: 'Very Mild Dementia', risk: 42, mmse: 25, moca: 23, date: '2026-08-04' };
const isDemo = () => (localStorage.getItem('edras_token') || '').startsWith('demo_');

function Score({ name, value, normal, what }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4"><h3 className="text-xl font-semibold">{name}</h3><p className="display text-[2.6rem] tnum">{value}<span className="text-lg text-dim font-normal tracking-normal"> of 30</span></p></div>
      <div className="relative mt-4 h-2 rounded-full bg-line">
        <div className="h-full rounded-full spectrum bar-fill" style={{ width: `${(value / 30) * 100}%` }} />
        <span className="absolute -top-1.5 h-5 w-0.5 bg-ink" style={{ left: `${(normal / 30) * 100}%` }} aria-hidden="true" />
      </div>
      <p className="mt-3 text-dim">{what} {value >= normal ? `You're in the usual range, which starts at ${normal}.` : `The usual range starts at ${normal}, so you're ${normal - value} point${normal - value > 1 ? 's' : ''} below it.`}</p>
    </div>
  );
}

export default function PatientPortal({ setActiveTab, user }) {
  const rec = isDemo() ? SAMPLE : null;
  const first = (user?.full_name || 'there').split(' ')[0];
  useBrain({ atrophy: rec ? riskToAtrophy(rec.risk) : 0, spin: 0.0018 });

  // What to do next, from what this person has already done in this browser.
  const [gym] = useLocalState('edras_gym', []);
  const [risk] = useLocalState('edras_risk', {});
  const next = useMemo(() => {
    const last = gym[gym.length - 1];
    const days = last ? Math.floor((Date.now() - new Date(last.date)) / 864e5) : null;
    const top = FACTORS.filter((f) => risk[f.id] === 'yes').sort((a, b) => b.paf - a.paf)[0];
    return [
      days === null ? ['Take your first Brain Gym test', 'It takes a minute and gives you a baseline to compare with later.', 'brain-gym']
        : days >= 7 ? ['Time for this week’s Brain Gym', `Your last test was ${days} days ago.`, 'brain-gym']
          : ['Brain Gym is up to date', `Last score ${last.score} out of 100. Come back next week.`, 'brain-gym'],
      top ? [`Work on ${top.name.toLowerCase()}`, top.act, 'risk-plan'] : ['Find out what you can change', 'Answer 14 short questions to get a personal plan.', 'risk-plan'],
      ['Ask a question', 'The assistant explains scans, stages and scores in plain words.', 'ai-chatbot'],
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
      <Hero title={`Hello, ${first}.`} actions={<>
        <button onClick={() => setActiveTab('brain-gym')} className="s-btn s-btn-main">Train your memory</button>
        <button onClick={() => setActiveTab('telehealth')} className="s-btn s-btn-line">Talk to your clinician</button>
      </>}>
        {rec ? 'Your August scan points to very mild change. Everyday life looks the same at this stage, and it is when small steps help most.' : 'This is where your results will live. Nothing has been shared with you yet, so start with a one-minute memory test.'}
      </Hero>

      {rec ? (
        <Page className="py-14 grid lg:grid-cols-2 gap-x-20 gap-y-14">
          <section>
            <H2>Where you are</H2>
            <div className="mt-12"><StageScale stage={rec.stage} /></div>
            <p className="mt-8 text-dim leading-relaxed max-w-[34rem]">Estimated from an MRI on {fmtDate(rec.date)}. The brain above is shaded to match: the amber parts are the memory centre and the fluid spaces around it.</p>
          </section>
          <section>
            <H2>How you remember</H2>
            <div className="mt-8 space-y-10">
              <Score name="MMSE" value={rec.mmse} normal={24} what="A short check of memory, attention and language." />
              <Score name="MoCA" value={rec.moca} normal={26} what="A finer test that picks up small changes earlier." />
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
              <Block tone={['coral', 'mint', 'sky'][i]} onClick={() => setActiveTab(to)} className="min-h-[15rem]">
                <span className="display text-[2rem]">{t}</span>
                <span className="mt-4 text-dim leading-relaxed">{d}</span>
                <ArrowRight className="mt-auto pt-6 w-7 h-13" aria-hidden="true" />
              </Block>
            </li>
          ))}
        </ul>
      </Page>

      <Page className="py-14 grid lg:grid-cols-[1fr_1.3fr] gap-x-20 gap-y-8">
        <div>
          <H2>Your documents</H2>
          <Reveal as="p" className="mt-5 text-dim leading-relaxed" delay={150}>Bring reports together before a visit. This is a public research demo, so please don't upload real medical records.</Reveal>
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

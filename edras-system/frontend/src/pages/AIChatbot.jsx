import { lessMotion } from '../lib/motion';
import { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import AskLine from '../components/AskLine';
import { http, isNetworkError, markOffline, serverMessage } from '../lib/backend';
import { localReply } from '../lib/knowledge';
import { Page } from '../components/ui';
import Reveal from '../components/Reveal';
import { Typed } from '../components/Lively';
import { useBrain } from '../lib/brain';

// What the button says, and the full question it writes on the line.
const ASK = [['Early signs', 'What are early signs of cognitive decline?'], ['How EDRAS reads an MRI', 'How does EDRAS read an MRI?'], ['MMSE and MoCA scores', 'How do MMSE and MoCA scores work?'], ['Habits that protect', 'What habits protect the brain?']];

export default function AIChatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const typing = useRef(null);
  const end = useRef(null), rec = useRef(null), box = useRef(null);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canSpeak = 'speechSynthesis' in window;
  const empty = messages.length === 0;

  // Awake while you talk, racing while it thinks, dim while you read.
  useBrain(empty ? { spin: listening ? 0.008 : 0.002 } : { x: 0.66, scale: 0.55, opacity: 1, spin: loading ? 0.014 : 0.002 }, empty ? {} : { opacity: 0 });

  useEffect(() => () => { window.speechSynthesis?.cancel(); rec.current?.stop(); }, []);
  // Bring the newest question to the top of the view, with its answer unfolding below it.
  useEffect(() => { if (!empty) end.current?.scrollIntoView({ behavior: lessMotion() ? 'auto' : 'smooth', block: 'start' }); }, [messages.length, empty]);
  // A short answer leaves room for the next line, so show that too.
  useEffect(() => {
    if (empty || loading) return undefined;
    const t = setTimeout(() => { const f = box.current?.form, q = end.current; if (f && q && f.getBoundingClientRect().bottom - q.getBoundingClientRect().top < window.innerHeight - 180) f.scrollIntoView({ behavior: lessMotion() ? 'auto' : 'smooth', block: 'nearest' }); }, 700);
    return () => clearTimeout(t);
  }, [loading, empty]);

  const listen = () => {
    if (listening) { rec.current?.stop(); return; }
    const r = new SR(); r.lang = 'en-IN'; r.interimResults = true;
    r.onresult = (e) => setInput(Array.from(e.results).map((x) => x[0].transcript).join(''));
    r.onend = () => setListening(false); r.onerror = () => setListening(false);
    rec.current = r; r.start(); setListening(true);
  };
  const speak = (i, text) => {
    const synth = window.speechSynthesis; synth.cancel();
    if (speaking === i) { setSpeaking(null); return; }
    const u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.onend = () => setSpeaking(null);
    synth.speak(u); setSpeaking(i);
  };
  const send = async (q) => {
    const text = (q || input).trim(); if (!text || loading) return;
    setMessages((m) => [...m, { me: true, text }]); setInput(''); setLoading(true);
    const reply = (t) => setMessages((m) => [...m, { text: t }]);
    try { const { data } = await http.post('/api/assessments/ai-chatbot', { message: text }); reply(data?.reply || localReply(text)); }
    catch (err) {
      if (isNetworkError(err)) { markOffline(); reply(localReply(text)); }
      else reply(serverMessage(err, 'That did not go through. Wait a moment and ask again.'));
    } finally { setLoading(false); if (matchMedia('(pointer: fine)').matches) box.current?.focus({ preventScroll: true }); }
  };

  // A suggestion writes itself onto the line, then sends.
  const pick = (q) => {
    if (loading || typing.current) return;
    if (lessMotion()) { send(q); return; }
    let i = 0; typing.current = setInterval(() => { i += 2; setInput(q.slice(0, i)); if (i >= q.length) { clearInterval(typing.current); typing.current = setTimeout(() => { typing.current = null; box.current?.form.requestSubmit(); }, 260); } }, 22);
  };
  useEffect(() => () => { clearInterval(typing.current); clearTimeout(typing.current); }, []);
  const line = <AskLine value={input} onChange={setInput} onSend={() => send()} busy={loading} listening={listening} onMic={SR ? listen : null} boxRef={box} />;
  const lastQ = messages.findLastIndex((m) => m.me);

  return (
    <Page>
      <div className={empty ? 'ask-open pt-[17rem] lg:pt-[9vh] max-w-[44rem] lg:max-w-[min(44rem,49vw)]' : 'ask-talk pt-6 lg:pt-10 max-w-[44rem]'}>
        {empty ? (<>
          <Typed as="h1" className="display text-[2.9rem] sm:text-[4.2rem] lg:text-[5rem]" text="What would you like to know?" />
          <Reveal as="p" className="lede mt-6" delay={250}>Ask about scans, stages, scores or habits. You'll get plain answers, not a diagnosis.</Reveal>
        </>) : (
          <div className="space-y-9 mb-14" aria-live="polite">
            <h1 className="sr-only">Assistant</h1>
            {messages.map((m, i) => (m.me
              ? <p key={i} ref={i === lastQ ? end : null} className="display text-[1.8rem] sm:text-[2.4rem] pt-6 scroll-mt-4 rise">{m.text}</p>
              : (
                <div key={i} className="rise">
                  <p className="text-lg sm:text-xl leading-relaxed whitespace-pre-line">{m.text}</p>
                  {canSpeak && <button onClick={() => speak(i, m.text)} className="mt-3 inline-flex items-center gap-2 min-h-11 text-dim hover:text-ink">{speaking === i ? <><Square className="w-4 h-4" />Stop reading</> : <><Volume2 className="w-4 h-4" />Read aloud</>}</button>}
                </div>
              )))}
            {loading && <p className="text-xl text-dim" role="status">Thinking…</p>}
          </div>
        )}
        <div className="mt-10">{line}</div>
        {empty && <ul className="mt-7 flex flex-wrap gap-3" aria-label="Ideas">{ASK.map(([l, q]) => <li key={q}><button onClick={() => pick(q)} className="idea">{l}</button></li>)}</ul>}
      </div>
    </Page>
  );
}

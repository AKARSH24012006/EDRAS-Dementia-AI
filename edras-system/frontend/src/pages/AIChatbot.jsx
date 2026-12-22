import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, Square, Volume2 } from 'lucide-react';
import { http, isNetworkError, markOffline, serverMessage } from '../lib/backend';
import { localReply } from '../lib/knowledge';
import { Page } from '../components/ui';
import Reveal from '../components/Reveal';
import { Typed } from '../components/Lively';
import { useBrain } from '../lib/brain';

const ASK = ['What are early signs of cognitive decline?', 'How does EDRAS read an MRI?', 'How do MMSE and MoCA scores work?', 'What habits protect the brain?'];

export default function AIChatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const end = useRef(null), rec = useRef(null), box = useRef(null);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canSpeak = 'speechSynthesis' in window;
  const empty = messages.length === 0;

  // Awake while you talk, racing while it thinks, dim while you read.
  useBrain(empty ? { spin: listening ? 0.008 : 0.002 } : { x: 0.66, scale: 0.55, opacity: 1, spin: loading ? 0.014 : 0.002 }, empty ? {} : { opacity: 0 });

  useEffect(() => () => { window.speechSynthesis?.cancel(); rec.current?.stop(); }, []);
  useEffect(() => { if (!empty) end.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'end' }); }, [messages, loading, empty]);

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
    } finally { setLoading(false); box.current?.focus({ preventScroll: true }); }
  };

  return (
    <Page className="flex flex-col min-h-[calc(100svh-5rem-8rem)] lg:min-h-[calc(100svh-11rem)]">
      {empty ? (
        <div className="flex-1 pt-[17rem] lg:pt-[12vh] max-w-[41rem]">
          <Typed as="h1" className="display text-[2.9rem] sm:text-[4.2rem] lg:text-[5rem]" text="What would you like to know?" />
          <Reveal as="p" className="lede mt-6" delay={250}>Ask about scans, stages, scores or habits. You'll get plain answers, not a diagnosis.</Reveal>
          <ul className="mt-9 rows">{ASK.map((q) => <li key={q}><button onClick={() => send(q)} className="w-full text-left py-4 text-lg text-dim hover:text-ink hover:pl-2 transition-all">{q}</button></li>)}</ul>
        </div>
      ) : (
        <div className="flex-1 pt-10 max-w-[46rem] w-full space-y-10" aria-live="polite">
          <h1 className="sr-only">Assistant</h1>
          {messages.map((m, i) => (m.me
            ? <p key={i} className="text-2xl sm:text-3xl font-semibold tracking-tight pt-4 rise">{m.text}</p>
            : (
              <div key={i} className="rise">
                <p className="text-lg leading-relaxed whitespace-pre-line">{m.text}</p>
                {canSpeak && <button onClick={() => speak(i, m.text)} className="mt-3 inline-flex items-center gap-2 min-h-10 text-sm text-dim hover:text-ink">{speaking === i ? <><Square className="w-4 h-4" />Stop reading</> : <><Volume2 className="w-4 h-4" />Read aloud</>}</button>}
              </div>
            )))}
          {loading && <p className="flex gap-2 items-center h-8" role="status"><span className="sr-only">Thinking</span>{[0, 1, 2].map((i) => <span key={i} className="think w-3 h-3 rounded-full spectrum" style={{ animationDelay: `${i * 0.16}s` }} />)}</p>}
        </div>
      )}
      <div ref={end} className="scroll-mb-40" />
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="sticky bottom-24 lg:bottom-6 mt-12 max-w-[46rem] w-full bg-solid border border-line rounded-full p-2 flex items-center gap-1.5 focus-within:border-accent transition-colors">
        {SR && <button type="button" onClick={listen} aria-pressed={listening} aria-label={listening ? 'Stop voice input' : 'Ask by voice'} className={`w-12 h-12 rounded-full grid place-items-center shrink-0 ${listening ? 'spectrum-deep text-white' : 'text-dim hover:text-ink'}`}><Mic className="w-5 h-5" /></button>}
        <input ref={box} type="text" aria-label="Your question" value={input} onChange={(e) => setInput(e.target.value)} placeholder={listening ? 'Listening. Speak your question.' : 'Ask a question'} className="flex-1 min-w-0 bg-transparent text-lg px-3 h-12 focus:outline-none placeholder:text-dim" />
        <button type="submit" disabled={!input.trim() || loading} aria-label="Send question" className="w-12 h-12 rounded-full bg-ink text-[var(--w-btn-ink)] grid place-items-center shrink-0 disabled:opacity-35"><ArrowUp className="w-5 h-5" /></button>
      </form>
    </Page>
  );
}

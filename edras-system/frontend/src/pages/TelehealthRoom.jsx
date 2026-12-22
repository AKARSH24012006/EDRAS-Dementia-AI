import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react';
import { H2, Note, Page } from '../components/ui';
import { Typed } from '../components/Lively';
import { useBrain } from '../lib/brain';
import { useLocalState } from '../lib/hooks';

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function TelehealthRoom({ user }) {
  const isPatient = user?.role === 'patient';
  const peer = isPatient ? 'your clinician' : 'your patient';
  const [stage, setStage] = useState('lobby'); // lobby | room | ended
  const [ready, setReady] = useState(false);
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  const [err, setErr] = useState('');
  const [secs, setSecs] = useState(0);
  const [level, setLevel] = useState(0);
  const video = useRef(null), stream = useRef(null), meter = useRef(null);
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useLocalState(`edras_consult_notes_${user?.username || 'me'}`, []);
  useBrain({ opacity: 0 }, { opacity: 0 });

  const stop = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; cancelAnimationFrame(meter.current?.raf); meter.current?.ctx.close(); meter.current = null; setLevel(0); setReady(false); }, []);
  useEffect(() => stop, [stop]);
  useEffect(() => { if (stage !== 'room') return undefined; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [stage]);
  useEffect(() => { if (video.current && stream.current) video.current.srcObject = stream.current; }, [ready, cam, stage]);

  // The camera turns on only when asked, never by just opening the page.
  const enable = async () => {
    setErr('');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 } }, audio: true });
      stream.current = s; setReady(true); setCam(true); setMic(true);
      const ctx = new AudioContext(), an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount), m = { ctx, raf: 0 }; meter.current = m;
      const tick = () => { an.getByteFrequencyData(buf); setLevel(Math.min(1, buf.reduce((a, b) => a + b, 0) / buf.length / 70)); m.raf = requestAnimationFrame(tick); }; tick();
    } catch { setErr('The browser blocked the camera or microphone. Allow both from the icon in the address bar, then try again.'); }
  };
  const toggle = (kind) => {
    const on = kind === 'video' ? !cam : !mic;
    stream.current?.getTracks().filter((t) => t.kind === kind).forEach((t) => { t.enabled = on; });
    if (kind === 'video') setCam(on); else setMic(on);
  };
  const saveNote = () => { const text = draft.trim(); if (!text) return; setSaved((l) => [{ at: new Date().toISOString(), text }, ...l].slice(0, 50)); setDraft(''); };

  const title = { lobby: 'Ready to talk?', room: 'You’re in the room.', ended: 'Visit ended.' }[stage];
  const round = 'w-14 h-14 rounded-full grid place-items-center';
  return (
    <Page className="pt-10 lg:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div><Typed key={stage} as="h1" className="display text-[2.9rem] sm:text-[4.2rem]" text={title} />
          <p className="lede mt-4">{stage === 'lobby' ? 'Check your camera and microphone first. Nothing turns on until you say so.' : stage === 'room' ? `Waiting for ${peer} to join.` : `You were in the room for ${clock(secs)}.`}</p></div>
        {stage === 'room' && <p className="display text-[2.6rem] tnum" aria-label="Time in room">{clock(secs)}</p>}
      </div>

      <div className="mt-10 grid lg:grid-cols-[1.7fr_1fr] gap-8 lg:gap-12 items-start">
        <div>
          <div className="relative rounded-[2rem] overflow-hidden bg-black aspect-video grid place-items-center text-white">
            {ready && cam ? <video ref={video} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover -scale-x-100" aria-label="Your camera" />
              : <div className="text-center px-6">{ready ? <p className="text-white/75">Your camera is off</p> : stage === 'ended' ? <button onClick={() => { setSecs(0); setStage('lobby'); }} className="s-btn bg-white text-black">Back to the lobby</button> : <button onClick={enable} className="s-btn bg-white text-black"><Video className="w-5 h-5" />Turn on camera and mic</button>}</div>}
            {ready && (
              <div className="absolute bottom-5 inset-x-0 flex justify-center gap-3">
                <button onClick={() => toggle('audio')} aria-label={mic ? 'Mute microphone' : 'Unmute microphone'} className={`${round} ${mic ? 'bg-black/70 text-white' : 'bg-white text-black'}`} style={mic ? { boxShadow: `0 0 0 ${2 + level * 12}px color-mix(in srgb, var(--w-a) 45%, transparent)` } : {}}>{mic ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}</button>
                <button onClick={() => toggle('video')} aria-label={cam ? 'Turn camera off' : 'Turn camera on'} className={`${round} ${cam ? 'bg-black/70 text-white' : 'bg-white text-black'}`}>{cam ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}</button>
                {stage === 'room' && <button onClick={() => { stop(); setStage('ended'); }} aria-label="Leave the room" className={`${round} bg-[#d3224a] text-white`}><PhoneOff className="w-5 h-5" /></button>}
              </div>
            )}
          </div>
          {err && <Note tone="error" className="mt-4">{err}</Note>}
          {stage === 'lobby' && <button onClick={() => setStage('room')} disabled={!ready} className="s-btn s-btn-main mt-6">Enter the room</button>}
          <Note className="mt-6">This is a prototype. You can test your camera, sound and notes, but the live link to the other person isn't built yet, so nobody will join.</Note>
        </div>

        <section>
          <H2>{isPatient ? 'Questions to ask' : 'Visit notes'}</H2>
          <textarea aria-label={isPatient ? 'Questions to ask' : 'Visit notes'} rows={7} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={isPatient ? 'Write down what you want to ask, so you don’t forget.' : 'What did you see, and what happens next?'} className="field mt-6 leading-relaxed !rounded-[1.5rem] !p-5" />
          <button onClick={saveNote} disabled={!draft.trim()} className="s-btn s-btn-line s-btn-sm mt-3">Save note</button>
          <p className="mt-3 text-sm text-dim">Notes stay in this browser.</p>
          {saved.length > 0 && <ul className="mt-7 rows">{saved.slice(0, 5).map((n) => <li key={n.at} className="py-4"><p className="whitespace-pre-line">{n.text}</p><p className="mt-1 text-sm text-dim">{new Date(n.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p></li>)}</ul>}
        </section>
      </div>
    </Page>
  );
}

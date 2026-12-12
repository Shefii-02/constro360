import { useCallback, useEffect, useRef, useState } from 'react';
import { askAssistant, getAssistantStatus, LANGUAGES, PROVIDER_LABEL, SUGGESTIONS, toSpeech, type AiMode, type ChatTurn } from './aiClient';
import { speechRecognitionSupported, speechSynthesisSupported, useSpeechRecognition, useSpeechSynthesis } from './useSpeech';
import { ResultCards, RichText } from './ResultCards';
import { Badge, PageHeader } from '../shared/components/ui';
import { getStoredUser } from '@/utilils/storage';

type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';

const GREETING: Record<string, string> = {
  en: 'Hi {name}, how can I help?', hi: 'नमस्ते {name}, मैं आपकी कैसे मदद कर सकता हूँ?', ml: 'നമസ്കാരം {name}, ഞാൻ എങ്ങനെ സഹായിക്കണം?',
  ta: 'வணக்கம் {name}, நான் எப்படி உதவலாம்?', te: 'నమస్కారం {name}, నేను ఎలా సహాయం చేయగలను?', kn: 'ನಮಸ್ಕಾರ {name}, ನಾನು ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?',
  bn: 'নমস্কার {name}, আমি কীভাবে সাহায্য করতে পারি?', mr: 'नमस्कार {name}, मी कशी मदत करू?', gu: 'નમસ્તે {name}, હું કેવી રીતે મદદ કરી શકું?', ar: 'مرحباً {name}، كيف يمكنني مساعدتك؟',
};
const BYE: Record<string, string> = { en: 'Okay, talk to you later.', hi: 'ठीक है, फिर बात करते हैं।', ml: 'ശരി, പിന്നെ സംസാരിക്കാം.', ta: 'சரி, பிறகு பேசலாம்.', te: 'సరే, మళ్ళీ మాట్లాడదాం.', kn: 'ಸರಿ, ಮತ್ತೆ ಮಾತನಾಡೋಣ.' };
const STOP = /^(stop|bye|goodbye|good bye|exit|quit|cancel|that'?s all|that is all|no thanks|thank you|thanks|बस|रुको|अलविदा|धन्यवाद|നിർത്തൂ|നിർത്തു|മതി|നന്ദി|நிறுத்து|போதும்|நன்றி|ఆపు|చాలు|ನಿಲ್ಲಿಸು|ಸಾಕು|থামো|যথেষ্ট)[.!\s]*$/i;

const phaseLabel: Record<Phase, string> = { idle: 'Tap to talk', listening: 'Listening…', thinking: 'Thinking…', speaking: 'Speaking — tap to interrupt' };

/** Alexa-style hands-free voice conversation with the portal assistant. */
export function VoiceAgentPage() {
  const user = getStoredUser<{ name?: string }>();
  const first = (user?.name ?? '').split(' ')[0] || 'there';
  const [phase, setPhase] = useState<Phase>('idle');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [lang, setLang] = useState(() => localStorage.getItem('ai_lang') || 'en-IN');
  const [voiceURI, setVoiceURI] = useState('');
  const [rate, setRate] = useState(1);
  const [handsFree, setHandsFree] = useState(true);
  const [muted, setMuted] = useState(false);
  const [typed, setTyped] = useState('');
  const [mode, setMode] = useState<AiMode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const session = useRef(false);
  const silent = useRef(0);
  const turnsRef = useRef<ChatTurn[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const tts = useSpeechSynthesis();
  const short = lang.slice(0, 2);

  turnsRef.current = turns;
  useEffect(() => { getAssistantStatus().then((s) => setMode(s.mode)).catch(() => undefined); }, []);
  useEffect(() => { try { localStorage.setItem('ai_lang', lang); } catch { /* ignore */ } }, [lang]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [turns, phase]);

  const say = useCallback((text: string, onEnd?: () => void) => {
    if (muted || !speechSynthesisSupported()) { onEnd?.(); return; }
    setPhase('speaking');
    tts.speak(toSpeech(text), lang, { rate, voiceURI: voiceURI || undefined, onEnd });
  }, [muted, tts, lang, rate, voiceURI]);

  const listenRef = useRef<() => void>(() => undefined);

  const finish = useCallback((text?: string) => {
    session.current = false;
    if (text) setTurns((t) => [...t, { role: 'assistant', content: text, at: Date.now() }]);
    if (text) say(text, () => setPhase('idle')); else setPhase('idle');
  }, [say]);

  const ask = useCallback(async (text: string) => {
    const said = text.trim();
    if (!said) return;
    if (STOP.test(said)) { finish(BYE[short] ?? BYE.en); return; }
    silent.current = 0;
    const history = turnsRef.current;
    setTurns((t) => [...t, { role: 'user', content: said, at: Date.now() }]);
    setPhase('thinking');
    try {
      const r = await askAssistant(said, history, lang, true);
      setMode(r.mode);
      setTurns((t) => [...t, { role: 'assistant', content: r.reply, results: r.results, at: Date.now() }]);
      say(r.reply, () => { if (session.current && handsFree) listenRef.current(); else { session.current = false; setPhase('idle'); } });
    } catch (e) {
      const err = e as { response?: { status?: number; data?: { message?: string } } };
      const m = err.response?.status === 429 ? 'You are asking too quickly. Give me a moment.' : 'Sorry, something went wrong. Please try again.';
      setTurns((t) => [...t, { role: 'assistant', content: m, at: Date.now() }]);
      say(m, () => { if (session.current && handsFree) listenRef.current(); else setPhase('idle'); });
    }
  }, [lang, short, say, handsFree, finish]);

  const mic = useSpeechRecognition(lang, (t) => void ask(t), () => {
    if (!session.current) { setPhase('idle'); return; }
    silent.current += 1;
    if (silent.current >= 2) { finish(BYE[short] ?? BYE.en); } else listenRef.current();
  });
  listenRef.current = () => { if (!session.current) return; tts.cancel(); setPhase('listening'); mic.start(); };

  // keep phase in sync if the mic stops by itself (e.g. an error)
  useEffect(() => { if (mic.error) { session.current = false; setPhase('idle'); } }, [mic.error]);

  const begin = useCallback(() => {
    setNotice(null);
    session.current = true; silent.current = 0;
    if (turnsRef.current.length === 0) {
      const g = (GREETING[short] ?? GREETING.en).replace('{name}', first);
      setTurns([{ role: 'assistant', content: g, at: Date.now() }]);
      say(g, () => listenRef.current());
    } else listenRef.current();
  }, [short, first, say]);

  const onOrb = () => {
    if (phase === 'idle') begin();
    else if (phase === 'speaking') { tts.cancel(); listenRef.current(); }      // barge-in
    else if (phase === 'listening') { mic.stop(); session.current = false; setPhase('idle'); }
  };

  const stopAll = () => { session.current = false; mic.stop(); tts.cancel(); setPhase('idle'); };
  useEffect(() => () => { session.current = false; tts.cancel(); }, [tts]);

  const supported = speechRecognitionSupported();
  const voices = tts.voices.filter((v) => v.lang.toLowerCase().startsWith(short.toLowerCase()));
  const noVoice = supported && speechSynthesisSupported() && tts.voices.length > 0 && voices.length === 0;
  const color = { idle: 'bg-[--navy]', listening: 'bg-[--rust]', thinking: 'bg-[--amber-dark]', speaking: 'bg-[--green]' }[phase];

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-5">
      <PageHeader title="Talk to the agent" subtitle="Speak naturally in your own language. The agent listens, looks up your portal data, answers out loud and shows the results."
        action={mode && <Badge tone={mode !== 'basic' ? 'green' : 'amber'}>{mode !== 'basic' ? `${PROVIDER_LABEL[mode]} · any language` : 'Basic · English keywords'}</Badge>} />

      {mode === 'basic' && <div className="text-xs bg-[--amber-bg] text-[--amber-dark] rounded-lg px-3 py-2">No AI provider is active, so only English keyword questions work. An admin can connect Claude, Gemini or OpenAI in <b>AI Settings</b> to enable free-form questions in every language.</div>}
      {!supported && <div className="text-sm bg-[--rust-bg] text-[--rust] rounded-lg px-4 py-3">Voice input isn’t available in this browser. Use Chrome, Edge or Safari — or type your question below.</div>}
      {mic.error && <div className="text-sm bg-[--rust-bg] text-[--rust] rounded-lg px-4 py-3">{mic.error}</div>}
      {notice && <div className="text-sm bg-[--amber-bg] text-[--amber-dark] rounded-lg px-4 py-3">{notice}</div>}
      {noVoice && <div className="text-xs bg-[--amber-bg] text-[--amber-dark] rounded-lg px-3 py-2">This device has no spoken voice for {LANGUAGES.find((l) => l.code === lang)?.label}. You can still talk to the agent; replies will appear on screen (or install a voice in your system settings).</div>}

      <div className="bg-white border border-[--line] rounded-2xl p-6 flex flex-col items-center gap-5">
        <button onClick={onOrb} disabled={!supported && phase === 'idle'} aria-label={phaseLabel[phase]}
          className={`relative h-36 w-36 rounded-full text-white shadow-xl flex items-center justify-center transition-colors disabled:opacity-40 ${color}`}>
          {phase !== 'idle' && <span className={`absolute inset-0 rounded-full ${color} opacity-30 ${phase === 'thinking' ? 'animate-ping' : 'animate-pulse'}`} />}
          <span className="relative text-5xl">{phase === 'speaking' ? '🔊' : phase === 'thinking' ? '…' : '🎙'}</span>
        </button>
        <div className="text-center min-h-[48px]">
          <div className="font-display text-lg font-semibold">{phaseLabel[phase]}</div>
          <div className="text-sm text-[--steel] mt-0.5 max-w-md">{phase === 'listening' ? (mic.interim || 'Say something like “which invoices are overdue?”') : phase === 'idle' ? 'Say “stop” or “bye” any time to end the conversation.' : ' '}</div>
        </div>
        {phase !== 'idle' && <button onClick={stopAll} className="text-xs text-[--steel] hover:text-[--rust] underline">End conversation</button>}

        <div className="w-full grid sm:grid-cols-4 gap-3 pt-4 border-t border-[--line] text-[12.5px]">
          <label className="block sm:col-span-2"><span className="block text-[11px] font-mono uppercase text-[--steel] mb-1">Language (speak & listen)</span>
            <select value={lang} onChange={(e) => { stopAll(); setLang(e.target.value); setVoiceURI(''); }} className="w-full border border-[--line] rounded-lg px-2 py-2 bg-white">{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select></label>
          <label className="block"><span className="block text-[11px] font-mono uppercase text-[--steel] mb-1">Voice</span>
            <select value={voiceURI} onChange={(e) => setVoiceURI(e.target.value)} className="w-full border border-[--line] rounded-lg px-2 py-2 bg-white"><option value="">Auto</option>{voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}</select></label>
          <label className="block"><span className="block text-[11px] font-mono uppercase text-[--steel] mb-1">Speed {rate.toFixed(1)}×</span>
            <input type="range" min="0.7" max="1.4" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full" /></label>
          <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={handsFree} onChange={(e) => setHandsFree(e.target.checked)} />Hands-free: keep listening after each answer</label>
          <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={muted} onChange={(e) => { setMuted(e.target.checked); if (e.target.checked) tts.cancel(); }} />Mute voice (show answers on screen only)</label>
        </div>
      </div>

      <div className="space-y-3">
        {!turns.length && <div className="flex flex-wrap gap-1.5">{SUGGESTIONS.map((s) => <button key={s} onClick={() => { session.current = false; void ask(s); }} className="text-[12px] bg-white border border-[--line] hover:border-[--navy] rounded-full px-3 py-1.5">{s}</button>)}</div>}
        {turns.map((t, i) => (
          <div key={i} className={t.role === 'user' ? 'flex justify-end' : ''}>
            <div className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-[14px] ${t.role === 'user' ? 'bg-[--navy] text-white rounded-br-sm' : 'bg-white border border-[--line] rounded-bl-sm'}`}>
              {t.role === 'user' ? t.content : <RichText text={t.content} />}
              {t.role === 'assistant' && <ResultCards results={t.results} />}
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = typed; setTyped(''); session.current = false; mic.stop(); void ask(v); }}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="…or type your question" className="flex-1 border border-[--line] rounded-lg px-3 py-2.5 text-sm bg-white outline-none focus:border-[--navy]" />
        <button type="submit" disabled={!typed.trim() || phase === 'thinking'} className="px-4 rounded-lg bg-[--navy] text-white text-sm disabled:opacity-40">Ask</button>
      </form>
      <p className="text-[11.5px] text-[--steel]">Voice uses your browser’s speech recognition and text-to-speech (best in Chrome / Edge; audio is processed by the browser vendor’s speech service). Only the text of your question is sent to this portal’s assistant. It can read your data but cannot change anything.</p>
    </div>
  );
}

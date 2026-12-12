import { useCallback, useEffect, useRef, useState } from 'react';

/* Minimal typings for the Web Speech API (not in lib.dom for all TS versions). */
interface SRResult { isFinal: boolean; 0: { transcript: string } }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> }
interface SRInstance {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: SREvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; onstart: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}
type SRCtor = new () => SRInstance;
const getSR = (): SRCtor | null => {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export const speechRecognitionSupported = () => typeof window !== 'undefined' && !!getSR();
export const speechSynthesisSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** One-shot speech-to-text. `onFinal` fires with the recognised sentence; `interim` live-updates while talking. */
export function useSpeechRecognition(lang: string, onFinal: (text: string) => void, onNoSpeech?: () => void) {
  const rec = useRef<SRInstance | null>(null);
  const finalRef = useRef(onFinal);
  const idleRef = useRef(onNoSpeech);
  finalRef.current = onFinal;
  idleRef.current = onNoSpeech;
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const gotText = useRef(false);

  const stop = useCallback(() => { try { rec.current?.abort(); } catch { /* ignore */ } rec.current = null; setListening(false); setInterim(''); }, []);

  const start = useCallback(() => {
    const SR = getSR();
    if (!SR) { setError('Voice input is not supported in this browser. Use Chrome, Edge or Safari.'); return; }
    stop();
    const r = new SR();
    r.lang = lang; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;
    gotText.current = false;
    r.onstart = () => { setListening(true); setError(null); };
    r.onresult = (e) => {
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) { gotText.current = true; setInterim(''); finalRef.current(res[0].transcript.trim()); return; }
        live += res[0].transcript;
      }
      setInterim(live);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('Microphone permission was denied. Allow the mic in your browser settings.');
      else if (e.error === 'language-not-supported') setError(`Your browser does not support voice input for ${lang}. Pick another language.`);
      else if (e.error === 'network') setError('Speech service unreachable — check your internet connection.');
      else if (e.error !== 'no-speech' && e.error !== 'aborted') setError(`Voice input error: ${e.error}`);
    };
    r.onend = () => { setListening(false); setInterim(''); rec.current = null; if (!gotText.current) idleRef.current?.(); };
    rec.current = r;
    try { r.start(); } catch { setError('Could not start the microphone.'); }
  }, [lang, stop]);

  useEffect(() => stop, [stop]);
  return { start, stop, listening, interim, error, supported: speechRecognitionSupported() };
}

/** macOS novelty / effect voices — not suitable for reading answers aloud. */
const NOVELTY_VOICE = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley)\b/i;

/** Speak text with a voice matching `lang`; chunks long text (browsers cut off long utterances). */
export function useSpeechSynthesis() {
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const token = useRef(0);

  useEffect(() => {
    if (!speechSynthesisSupported()) return;
    const load = () => setVoices(window.speechSynthesis.getVoices().filter((v) => !NOVELTY_VOICE.test(v.name)));
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  const pick = useCallback((lang: string, preferred?: string) => {
    if (preferred) { const v = voices.find((x) => x.voiceURI === preferred); if (v) return v; }
    const exact = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
    const base = voices.filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    const pool = exact.length ? exact : base;
    return pool.find((v) => /google|natural|neural|enhanced/i.test(v.name)) ?? pool[0] ?? null;
  }, [voices]);

  const cancel = useCallback(() => { token.current++; if (speechSynthesisSupported()) window.speechSynthesis.cancel(); setSpeaking(false); }, []);

  const speak = useCallback((text: string, lang: string, opts?: { rate?: number; voiceURI?: string; onEnd?: () => void }) => {
    if (!speechSynthesisSupported() || !text.trim()) { opts?.onEnd?.(); return; }
    cancel();
    const my = ++token.current;
    const chunks = text.match(/[^.!?।॥\n]+[.!?।॥]*/g)?.map((c) => c.trim()).filter(Boolean) ?? [text];
    const voice = pick(lang, opts?.voiceURI);
    let i = 0;
    const next = () => {
      if (my !== token.current) return;
      if (i >= chunks.length) { setSpeaking(false); opts?.onEnd?.(); return; }
      const u = new SpeechSynthesisUtterance(chunks[i++]);
      u.lang = voice?.lang ?? lang; if (voice) u.voice = voice; u.rate = opts?.rate ?? 1;
      u.onend = next; u.onerror = () => { if (my === token.current) { setSpeaking(false); opts?.onEnd?.(); } };
      window.speechSynthesis.speak(u);
    };
    setSpeaking(true);
    next();
  }, [cancel, pick]);

  return { speak, cancel, speaking, voices, pick };
}

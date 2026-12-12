import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { askAssistant, getAssistantStatus, LANGUAGES, PROVIDER_LABEL, SUGGESTIONS, type AiMode, type ChatTurn } from './aiClient';
import { useSpeechRecognition, useSpeechSynthesis } from './useSpeech';
import { ResultCards, RichText } from './ResultCards';

const KEY = 'ai_widget_chat';
const LANG_KEY = 'ai_lang';

const load = (): ChatTurn[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; } };
const defaultLang = () => { try { return localStorage.getItem(LANG_KEY) || (LANGUAGES.find((l) => l.code === navigator.language)?.code ?? 'en-IN'); } catch { return 'en-IN'; } };

/** Floating chat assistant (bottom-right) available on every page. */
export function AssistantWidget() {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>(load);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState(defaultLang);
  const [mode, setMode] = useState<AiMode | null>(null);
  const [readAloud, setReadAloud] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const tts = useSpeechSynthesis();

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(turns.slice(-30))); } catch { /* quota */ } }, [turns]);
  useEffect(() => { try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ } }, [lang]);
  useEffect(() => { if (open && mode === null) getAssistantStatus().then((s) => setMode(s.mode)).catch(() => setMode(null)); }, [open, mode]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [turns, busy, open]);

  const send = useCallback(async (text: string) => {
    const msg = text.trim();
    if (!msg || busy) return;
    const next: ChatTurn[] = [...turns, { role: 'user', content: msg, at: Date.now() }];
    setTurns(next); setInput(''); setBusy(true);
    try {
      const r = await askAssistant(msg, turns, lang);
      setMode(r.mode);
      setTurns([...next, { role: 'assistant', content: r.reply, results: r.results, at: Date.now() }]);
      if (readAloud) tts.speak(r.reply.replace(/[*#_`]/g, ''), lang);
    } catch (e) {
      const err = e as { response?: { status?: number; data?: { message?: string } } };
      const m = err.response?.status === 429 ? 'You are asking too fast — wait a few seconds.' : err.response?.data?.message ?? 'Sorry, something went wrong. Please try again.';
      setTurns([...next, { role: 'assistant', content: m, at: Date.now() }]);
    } finally { setBusy(false); }
  }, [busy, turns, lang, readAloud, tts]);

  const mic = useSpeechRecognition(lang, (t) => void send(t));

  if (loc.pathname === '/assistant' || loc.pathname === '/login') return null;

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} aria-label="Open AI assistant"
          className="fixed bottom-5 right-5 z-40 h-14 w-14 rounded-full bg-[--navy] text-white shadow-lg hover:bg-[--navy-deep] transition-transform hover:scale-105 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4L12 3z" /><path d="M19 15l.8 1.9 1.9.8-1.9.8L19 20l-.8-1.9-1.9-.8 1.9-.8L19 15z" /></svg>
        </button>
      )}

      {open && (
        <div className="fixed z-40 bottom-0 right-0 sm:bottom-5 sm:right-5 w-full sm:w-[400px] h-[100dvh] sm:h-[600px] sm:max-h-[calc(100vh-40px)] bg-[--paper] sm:rounded-2xl shadow-2xl border border-[--line] flex flex-col overflow-hidden">
          <div className="bg-[--navy] text-white px-4 py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="font-display font-semibold text-[15px]">Constro AI assistant</div>
              <div className="text-[11px] text-white/70">{mode && mode !== 'basic' ? `${PROVIDER_LABEL[mode]} · any language` : mode === 'basic' ? 'Basic mode · English keywords' : 'Ask about your portal data'}</div>
            </div>
            <label className="flex items-center gap-1 text-[11px] text-white/80" title="Read answers aloud"><input type="checkbox" checked={readAloud} onChange={(e) => { setReadAloud(e.target.checked); if (!e.target.checked) tts.cancel(); }} />🔊</label>
            <button onClick={() => { setTurns([]); tts.cancel(); }} className="text-[11px] text-white/80 hover:text-white">Clear</button>
            <button onClick={() => { setOpen(false); tts.cancel(); mic.stop(); }} className="text-white/80 hover:text-white text-xl leading-none" aria-label="Close">×</button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            {!turns.length && (
              <div className="space-y-3">
                <div className="bg-white border border-[--line] rounded-xl p-3 text-[13px] text-[--ink]">
                  Hi! Ask me anything about your projects, clients, invoices, stock, attendance or staff — in <b>your own language</b>. I’ll look it up and show the results.
                </div>
                <div className="flex flex-wrap gap-1.5">{SUGGESTIONS.map((s) => <button key={s} onClick={() => void send(s)} className="text-[12px] bg-white border border-[--line] hover:border-[--navy] rounded-full px-3 py-1.5 text-[--ink]">{s}</button>)}</div>
                <Link to="/assistant" onClick={() => setOpen(false)} className="block text-[12px] text-[--navy] font-medium">🎙 Talk to the agent (voice conversation) →</Link>
              </div>
            )}
            {turns.map((t, i) => (
              <div key={i} className={t.role === 'user' ? 'flex justify-end' : ''}>
                <div className={`max-w-[92%] rounded-2xl px-3 py-2 text-[13.5px] ${t.role === 'user' ? 'bg-[--navy] text-white rounded-br-sm' : 'bg-white border border-[--line] text-[--ink] rounded-bl-sm'}`}>
                  {t.role === 'user' ? t.content : <RichText text={t.content} />}
                  {t.role === 'assistant' && <ResultCards results={t.results} compact onNavigate={() => setOpen(false)} />}
                </div>
              </div>
            ))}
            {busy && <div className="bg-white border border-[--line] rounded-2xl px-3 py-2 text-[13px] text-[--steel] inline-block animate-pulse">Looking that up…</div>}
            <div ref={end} />
          </div>

          {mic.error && <div className="px-3 py-1.5 text-[11.5px] text-[--rust] bg-[--rust-bg]">{mic.error}</div>}
          <div className="border-t border-[--line] bg-white p-2.5 space-y-2">
            <div className="flex items-center gap-2">
              <select value={lang} onChange={(e) => setLang(e.target.value)} className="text-[11.5px] border border-[--line] rounded-md px-1.5 py-1 bg-white max-w-[44%]" title="Language for voice input / spoken replies">
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
              {mic.listening && <span className="text-[11.5px] text-[--rust] animate-pulse truncate">● Listening… {mic.interim}</span>}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask in any language…" className="flex-1 border border-[--line] rounded-lg px-3 py-2 text-[13.5px] outline-none focus:border-[--navy]" />
              {mic.supported && (
                <button type="button" onClick={() => (mic.listening ? mic.stop() : mic.start())} aria-label="Dictate"
                  className={`w-10 rounded-lg border ${mic.listening ? 'bg-[--rust] border-[--rust] text-white' : 'border-[--line] text-[--navy] hover:bg-[--paper]'}`}>🎤</button>
              )}
              <button type="submit" disabled={busy || !input.trim()} className="px-3 rounded-lg bg-[--navy] text-white text-sm disabled:opacity-40">Send</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

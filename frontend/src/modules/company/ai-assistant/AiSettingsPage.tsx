import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { activateProvider, getAiConfig, saveProvider, testProvider, type AiConfigResponse, type ProviderConfig } from './aiClient';
import { Badge, Button, ErrorState, Field, Input, LoadingState, PageHeader } from '../shared/components/ui';

const errMsg = (e: unknown) => { const x = e as { response?: { data?: { message?: string } } }; return x.response?.data?.message ?? 'Something went wrong.'; };

const BLURB: Record<string, string> = {
  claude: 'Anthropic Claude — strong at following instructions and tool use; good multilingual replies.',
  gemini: 'Google Gemini — fast and low-cost; good for Indian languages.',
  openai: 'OpenAI GPT models.',
  custom: 'Any OpenAI-compatible endpoint (Azure OpenAI, OpenRouter, Groq, DeepSeek, Together, a local Ollama / vLLM server…). Enter its base URL, model and key.',
};

/** Admin page: choose which AI provider powers the assistant, store its key, and test the connection. */
export function AiSettingsPage() {
  const [cfg, setCfg] = useState<AiConfigResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => getAiConfig().then(setCfg).catch((e) => setErr(errMsg(e))), []);
  useEffect(() => { void load(); }, [load]);

  if (err) return <div className="p-6"><ErrorState message={err} /></div>;
  if (!cfg) return <div className="p-6"><LoadingState /></div>;

  const activate = async (p: string) => { try { await activateProvider(p); toast.success(p === 'basic' ? 'Using the basic keyword engine' : 'Provider activated'); await load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="p-6 lg:p-8 max-w-4xl space-y-6">
      <PageHeader title="AI settings" subtitle="Choose which AI answers the chat widget and the voice agent. Keys are stored encrypted on the server and are never sent back to the browser." />

      <div className="bg-white border border-[--line] rounded-xl p-4">
        <div className="text-[11px] font-mono uppercase text-[--steel] mb-2">Active provider</div>
        <div className="flex flex-wrap gap-2">
          {([['basic', 'Basic (no AI)'], ...cfg.data.map((p) => [p.provider, p.label] as const)] as const).map(([id, label]) => {
            const on = (cfg.active ?? 'basic') === id;
            const p = cfg.data.find((x) => x.provider === id);
            const disabled = id !== 'basic' && !p?.usable;
            return (
              <button key={id} disabled={disabled} onClick={() => !on && void activate(id)} title={disabled ? 'Add a key first' : undefined}
                className={`px-3 py-2 rounded-lg border text-sm ${on ? 'bg-[--navy] text-white border-[--navy]' : 'bg-white border-[--line] hover:border-[--navy]'} disabled:opacity-40 disabled:cursor-not-allowed`}>
                {on ? '● ' : ''}{label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[--steel] mt-3">
          {cfg.active ? <>The assistant currently uses <b>{cfg.data.find((p) => p.provider === cfg.active)?.label}</b>. Questions in any language work, and answers come back in the same language.</>
            : <>No AI provider is active — only the built-in English keyword engine answers.{cfg.env_claude_key ? ' (An ANTHROPIC_API_KEY in the server .env is also available as a fallback.)' : ''}</>}
        </p>
      </div>

      {cfg.data.map((p) => <ProviderCard key={p.provider + p.last_tested_at + p.has_key} p={p} hints={cfg.hints[p.provider]} onChanged={load} onActivate={() => activate(p.provider)} />)}

      <p className="text-xs text-[--steel]">What the assistant can do is the same for every provider: it can search and read portal data you are allowed to see (it cannot create, change or delete anything). Question text and the data it looks up are sent to the selected provider to produce the answer — pick a provider that meets your company’s data policy. Model names change often; if a test says “model not found”, enter a current model name from the provider’s docs.</p>
    </div>
  );
}

function ProviderCard({ p, hints, onChanged, onActivate }: { p: ProviderConfig; hints?: { models: string[]; keys_url: string | null }; onChanged: () => Promise<unknown>; onActivate: () => void }) {
  const [key, setKey] = useState('');
  const [model, setModel] = useState(p.model ?? '');
  const [url, setUrl] = useState(p.base_url ?? '');
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  const needsUrl = p.provider === 'openai' || p.provider === 'custom';
  const dirty = key !== '' || model !== (p.model ?? '') || url !== (p.base_url ?? '');

  const save = async () => {
    setBusy('save');
    try { await saveProvider(p.provider, { api_key: key || undefined, model: model || null, base_url: needsUrl ? url || null : undefined }); toast.success('Saved'); setKey(''); await onChanged(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(null); }
  };
  const test = async () => {
    setBusy('test');
    try { if (dirty) await saveProvider(p.provider, { api_key: key || undefined, model: model || null, base_url: needsUrl ? url || null : undefined }); const r = await testProvider(p.provider); r.ok ? toast.success(r.message) : toast.error(r.message); setKey(''); await onChanged(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(null); }
  };
  const removeKey = async () => { if (!confirm('Remove the saved key for this provider?')) return; try { await saveProvider(p.provider, { clear_key: true }); await onChanged(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className={`bg-white border rounded-xl p-5 space-y-4 ${p.is_active ? 'border-[--navy]' : 'border-[--line]'}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2"><h3 className="font-display text-[16px] font-semibold">{p.label}</h3>{p.is_active && <Badge tone="green">Active</Badge>}{p.has_key && <Badge tone="neutral">key {p.key_hint}</Badge>}</div>
          <p className="text-xs text-[--steel] mt-0.5 max-w-xl">{BLURB[p.provider]}</p>
        </div>
        {hints?.keys_url && <a href={hints.keys_url} target="_blank" rel="noreferrer" className="text-xs text-[--navy] font-medium hover:underline">Get an API key →</a>}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label={p.has_key ? 'API key (leave blank to keep the saved key)' : 'API key'}>
          <Input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={p.has_key ? p.key_hint ?? '' : 'Paste key'} />
        </Field>
        <Field label="Model">
          <Input list={`m-${p.provider}`} value={model} onChange={(e) => setModel(e.target.value)} placeholder={p.provider === 'custom' ? 'e.g. llama3.1:8b' : ''} />
          <datalist id={`m-${p.provider}`}>{hints?.models.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
        {needsUrl && <div className="sm:col-span-2"><Field label="Base URL" hint={p.provider === 'custom' ? 'Must expose /chat/completions, e.g. https://openrouter.ai/api/v1 or http://localhost:11434/v1' : 'Change only for Azure / a proxy'}><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.openai.com/v1" /></Field></div>}
      </div>

      {p.last_tested_at && (
        <p className={`text-xs ${p.last_test_ok ? 'text-[--green]' : 'text-[--rust]'}`}>{p.last_test_ok ? '✓' : '✕'} {p.last_test_message} <span className="text-[--steel]">· tested {new Date(p.last_tested_at).toLocaleString()}</span></p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button disabled={!dirty || busy !== null} onClick={save}>{busy === 'save' ? 'Saving…' : 'Save'}</Button>
        <Button variant="secondary" disabled={(!p.has_key && !key) || busy !== null} onClick={test}>{busy === 'test' ? 'Testing…' : 'Test connection'}</Button>
        {!p.is_active && <Button variant="secondary" disabled={!p.usable || dirty} onClick={onActivate}>Use this provider</Button>}
        {p.has_key && <button className="text-xs text-[--rust] font-medium ml-auto" onClick={removeKey}>Remove key</button>}
      </div>
    </div>
  );
}

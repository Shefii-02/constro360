import apiClient from '@/services/apiClient';

export interface AiResult {
  title: string;
  kind: 'table' | 'kpis' | 'text';
  columns?: Record<string, string>;
  rows?: Record<string, string | number | null>[];
  kpis?: { label: string; value: string | number }[];
  link?: string | null;
  note?: string | null;
  count?: number;
}
export type AiMode = 'basic' | 'claude' | 'gemini' | 'openai' | 'custom';
export interface AiReply { reply: string; results: AiResult[]; mode: AiMode; error?: boolean }
export interface ChatTurn { role: 'user' | 'assistant'; content: string; results?: AiResult[]; at: number }

export async function askAssistant(message: string, history: ChatTurn[], language: string, voice = false): Promise<AiReply> {
  const { data } = await apiClient.post<AiReply>('/ai/chat', {
    message,
    language,
    voice,
    history: history.slice(-12).map((t) => ({ role: t.role, content: t.content })),
  });
  return data;
}

export async function getAssistantStatus(): Promise<{ mode: AiMode; model: string | null }> {
  const { data } = await apiClient.get('/ai/status');
  return data;
}

/** Languages offered for dictation + spoken replies (BCP-47). Availability depends on the browser/OS voices. */
export const LANGUAGES: { code: string; label: string }[] = [
  { code: 'en-IN', label: 'English (India)' }, { code: 'hi-IN', label: 'हिन्दी — Hindi' }, { code: 'ml-IN', label: 'മലയാളം — Malayalam' },
  { code: 'ta-IN', label: 'தமிழ் — Tamil' }, { code: 'te-IN', label: 'తెలుగు — Telugu' }, { code: 'kn-IN', label: 'ಕನ್ನಡ — Kannada' },
  { code: 'bn-IN', label: 'বাংলা — Bengali' }, { code: 'mr-IN', label: 'मराठी — Marathi' }, { code: 'gu-IN', label: 'ગુજરાતી — Gujarati' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ — Punjabi' }, { code: 'ur-IN', label: 'اردو — Urdu' }, { code: 'ar-SA', label: 'العربية — Arabic' }, { code: 'en-US', label: 'English (US)' },
];

export const SUGGESTIONS = [
  'Give me an overall summary',
  'Which invoices are overdue?',
  'Show pending expense approvals',
  'Who is present today?',
  'Where is my field staff right now?',
  'Which materials are low on stock?',
  'Show open leads',
  'What tasks are overdue?',
];

/** Strip markdown / symbols so text-to-speech reads naturally. */
export function toSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[*_#>`|~]/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/₹/g, ' rupees ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const PROVIDER_LABEL: Record<AiMode, string> = { basic: 'Basic (keywords)', claude: 'Claude', gemini: 'Gemini', openai: 'OpenAI', custom: 'Custom AI' };

export interface ProviderConfig {
  provider: Exclude<AiMode, 'basic'>; label: string; model: string | null; base_url: string | null; has_key: boolean; key_hint: string | null;
  is_active: boolean; usable: boolean; last_tested_at: string | null; last_test_ok: boolean | null; last_test_message: string | null;
}
export interface AiConfigResponse {
  data: ProviderConfig[]; active: Exclude<AiMode, 'basic'> | null; env_claude_key: boolean;
  hints: Record<string, { models: string[]; keys_url: string | null }>;
}
export const getAiConfig = async () => (await apiClient.get<AiConfigResponse>('/ai/config')).data;
export const saveProvider = async (provider: string, body: { api_key?: string; clear_key?: boolean; model?: string | null; base_url?: string | null }) => (await apiClient.put(`/ai/config/${provider}`, body)).data;
export const activateProvider = async (provider: string) => (await apiClient.post('/ai/config/active', { provider })).data;
export const testProvider = async (provider: string) => (await apiClient.post<{ ok: boolean; message: string }>(`/ai/config/${provider}/test`)).data;

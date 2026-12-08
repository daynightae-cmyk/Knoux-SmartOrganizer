/**
 * KNOuX AI client (renderer side).
 *
 * The renderer never holds a persistent credential and never calls NVIDIA
 * directly. Every request crosses the fixed `window.knouxAI` preload namespace
 * into the Electron main process, which owns the key (Windows DPAPI) and the
 * network call. In a plain browser (Vite dev without Electron) the bridge is
 * absent and the UI must degrade to an explicitly local, non-AI mode.
 */

export type AiKeySource = 'environment' | 'secure-store' | 'session' | 'none';

export interface AiModelInfo {
  id: string;
  label: string;
  labelAr: string;
  tier: 'max' | 'balanced' | 'fast';
  note: string;
  noteEn: string;
}

export interface AiStatus {
  provider: string;
  endpointHost: string;
  available: boolean;
  keySource: AiKeySource;
  persisted: boolean;
  storage: string;
  canPersist: boolean;
  model: string;
  models: AiModelInfo[];
  availableModels: string[];
  verifiedAt: string | null;
  lastError: { code: string; message: string } | null;
  envFallbackPresent: boolean;
  bridgeAvailable: boolean;
}

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiChatResult {
  ok: true;
  requestId: string;
  text: string;
  model: string;
  usage: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } | null;
  finishReason: string | null;
  latencyMs: number;
  firstTokenMs: number | null;
}

export interface AiStreamEvent {
  type: 'delta' | 'reasoning' | 'done' | 'error';
  requestId: string;
  delta?: string;
  text?: string;
  code?: string;
  message?: string;
  retryable?: boolean;
  model?: string;
  latencyMs?: number;
  firstTokenMs?: number | null;
}

interface BridgeEnvelope<T> {
  status?: string;
  capability?: string;
  data?: T;
  error?: { code?: string; message?: string; retryable?: boolean };
}

interface KnouxAiBridge {
  provider: string;
  getStatus: () => Promise<BridgeEnvelope<AiStatus>>;
  verify: (apiKey: string) => Promise<BridgeEnvelope<{
    ok: boolean;
    latencyMs: number;
    verifiedAt: string;
    keySource: string;
    models: Array<{ id: string; available: boolean }>;
    modelCount: number;
  }>>;
  configure: (request: { apiKey: string; model: string }) => Promise<BridgeEnvelope<AiStatus & { latencyMs?: number }>>;
  clear: () => Promise<BridgeEnvelope<AiStatus>>;
  chat: (request: {
    requestId: string;
    messages: AiChatMessage[];
    context: Record<string, unknown> | null;
    locale: 'ar' | 'en';
    section: string;
    model: string;
  }) => Promise<BridgeEnvelope<AiChatResult>>;
  cancel: (requestId: string) => Promise<BridgeEnvelope<{ ok: boolean; cancelled: boolean }>>;
  onEvent: (callback: (event: AiStreamEvent) => void) => () => void;
}

declare global {
  interface Window {
    knouxAI?: KnouxAiBridge;
  }
}

export const AI_STATUS_EVENT = 'knoux:ai-status-changed';

export class AiClientError extends Error {
  code: string;
  retryable: boolean;

  constructor(code: string, message: string, retryable = false) {
    super(message);
    this.name = 'AiClientError';
    this.code = code;
    this.retryable = retryable;
  }
}

const EMPTY_STATUS: AiStatus = {
  provider: 'nvidia-nim',
  endpointHost: 'integrate.api.nvidia.com',
  available: false,
  keySource: 'none',
  persisted: false,
  storage: 'unavailable',
  canPersist: false,
  model: '',
  models: [],
  availableModels: [],
  verifiedAt: null,
  lastError: null,
  envFallbackPresent: false,
  bridgeAvailable: false,
};

export function isAiBridgeAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.knouxAI);
}

function bridge(): KnouxAiBridge {
  if (typeof window === 'undefined' || !window.knouxAI) {
    throw new AiClientError('AI_BRIDGE_UNAVAILABLE', 'The NVIDIA NIM bridge is available only inside the KNOuX desktop application.');
  }
  return window.knouxAI;
}

function unwrap<T>(envelope: BridgeEnvelope<T> | null | undefined): T {
  if (envelope?.status === 'complete' && envelope.data !== undefined) {
    return envelope.data;
  }
  throw new AiClientError(
    envelope?.error?.code || 'AI_REQUEST_FAILED',
    envelope?.error?.message || 'The assistant request failed.',
    Boolean(envelope?.error?.retryable)
  );
}

function isErrorPayload(value: unknown): value is { ok: false; code?: string; message?: string; retryable?: boolean } {
  return Boolean(value) && typeof value === 'object' && (value as { ok?: boolean }).ok === false;
}

export async function getAiStatus(): Promise<AiStatus> {
  if (!isAiBridgeAvailable()) return { ...EMPTY_STATUS };
  try {
    return { ...EMPTY_STATUS, ...unwrap(await bridge().getStatus()), bridgeAvailable: true };
  } catch {
    return { ...EMPTY_STATUS, bridgeAvailable: true };
  }
}

export async function verifyAiKey(apiKey: string): Promise<{
  ok: boolean;
  latencyMs?: number;
  code?: string;
  message?: string;
  keySource?: string;
  models?: Array<{ id: string; available: boolean }>;
}> {
  if (!isAiBridgeAvailable()) {
    return { ok: false, code: 'AI_BRIDGE_UNAVAILABLE', message: 'Open the KNOuX desktop app to verify a key.' };
  }
  try {
    const result = unwrap(await bridge().verify(apiKey));
    if (isErrorPayload(result)) return result;
    return { ok: true, latencyMs: result.latencyMs, keySource: result.keySource, models: result.models };
  } catch (error) {
    return {
      ok: false,
      code: error instanceof AiClientError ? error.code : 'AI_VERIFY_FAILED',
      message: error instanceof Error ? error.message : 'Verification failed.',
    };
  }
}

export async function configureAiKey(apiKey: string, model: string): Promise<{
  ok: boolean;
  status?: AiStatus;
  code?: string;
  message?: string;
  warning?: string;
}> {
  if (!isAiBridgeAvailable()) {
    return { ok: false, code: 'AI_BRIDGE_UNAVAILABLE', message: 'Open the KNOuX desktop app to configure the assistant.' };
  }
  try {
    const status = unwrap(await bridge().configure({ apiKey, model }));
    if (isErrorPayload(status)) {
      return { ok: false, code: status.code, message: status.message };
    }
    window.dispatchEvent(new CustomEvent(AI_STATUS_EVENT));
    return {
      ok: true,
      status: { ...EMPTY_STATUS, ...status, bridgeAvailable: true },
      warning: status.lastError?.code === 'AI_CREDENTIAL_WRITE_FAILED' || status.lastError?.code === 'AI_SECURE_STORAGE_UNAVAILABLE'
        ? status.lastError.message
        : undefined,
    };
  } catch (error) {
    return {
      ok: false,
      code: error instanceof AiClientError ? error.code : 'AI_CONFIGURE_FAILED',
      message: error instanceof Error ? error.message : 'Saving the key failed.',
    };
  }
}

export async function clearAiKey(): Promise<{ ok: boolean; status?: AiStatus; code?: string; message?: string }> {
  if (!isAiBridgeAvailable()) return { ok: false, code: 'AI_BRIDGE_UNAVAILABLE', message: 'The desktop bridge is unavailable.' };
  try {
    const status = unwrap(await bridge().clear());
    window.dispatchEvent(new CustomEvent(AI_STATUS_EVENT));
    return { ok: true, status: { ...EMPTY_STATUS, ...status, bridgeAvailable: true } };
  } catch (error) {
    return {
      ok: false,
      code: error instanceof AiClientError ? error.code : 'AI_CLEAR_FAILED',
      message: error instanceof Error ? error.message : 'Removing the key failed.',
    };
  }
}

export function subscribeAiEvents(callback: (event: AiStreamEvent) => void): () => void {
  if (!isAiBridgeAvailable()) return () => {};
  return window.knouxAI!.onEvent(callback);
}

export async function sendAiChat(input: {
  requestId: string;
  messages: AiChatMessage[];
  context: Record<string, unknown> | null;
  locale: 'ar' | 'en';
  section: string;
  model?: string;
}): Promise<AiChatResult> {
  const result = unwrap<AiChatResult>(await bridge().chat({
    requestId: input.requestId,
    messages: input.messages,
    context: input.context,
    locale: input.locale,
    section: input.section,
    model: input.model || '',
  }));
  const maybeFailure = result as unknown as { ok?: boolean; code?: string; message?: string; retryable?: boolean };
  if (maybeFailure?.ok === false) {
    throw new AiClientError(maybeFailure.code || 'AI_REQUEST_FAILED', maybeFailure.message || 'The assistant request failed.', Boolean(maybeFailure.retryable));
  }
  return result;
}

export async function cancelAiChat(requestId: string): Promise<void> {
  if (!isAiBridgeAvailable()) return;
  try {
    await bridge().cancel(requestId);
  } catch {
    // Cancellation is best effort.
  }
}

export function createRequestId(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `chat_${Date.now().toString(36)}_${random}`;
}

/** Localized, honest error copy. The technical code stays available for QA. */
export function describeAiError(code: string | undefined, isAr: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    AI_KEY_MISSING: {
      ar: 'مفيش مفتاح NVIDIA مفعّل. افتح إعدادات المساعد وأضف مفتاحك، أو شغّل التطبيق ومفتاح NVIDIA_API_KEY موجود في البيئة.',
      en: 'No NVIDIA key is active. Open assistant settings and add a key, or launch with NVIDIA_API_KEY in the environment.',
    },
    AI_KEY_REJECTED: {
      ar: 'NVIDIA رفضت المفتاح ده. راجع المفتاح من build.nvidia.com وجرب تاني.',
      en: 'NVIDIA rejected this key. Check it at build.nvidia.com and try again.',
    },
    AI_KEY_FORMAT: {
      ar: 'شكل المفتاح غير صحيح. مفتاح NVIDIA لازم يبدأ بـ nvapi-.',
      en: 'Invalid key format. An NVIDIA key must start with nvapi-.',
    },
    AI_RATE_LIMITED: {
      ar: 'الطلبات كتير على المفتاح ده دلوقتي. استنى لحظات وجرب تاني.',
      en: 'This key is being rate-limited. Wait a moment and retry.',
    },
    AI_PROVIDER_UNAVAILABLE: {
      ar: 'خدمة NVIDIA NIM مش متاحة مؤقتًا. جرب تاني بعد شوية.',
      en: 'NVIDIA NIM is temporarily unavailable. Retry shortly.',
    },
    AI_TIMEOUT: {
      ar: 'الرد اتأخر أكتر من دقيقتين. جرب موديل أسرع زي Bolt.',
      en: 'The answer took over two minutes. Try a faster model such as Bolt.',
    },
    AI_NETWORK: {
      ar: 'مش قادر أوصل لـ NVIDIA NIM. اتأكد من الإنترنت أو البروكسي وجرب تاني.',
      en: 'Could not reach NVIDIA NIM. Check the connection or proxy and retry.',
    },
    AI_EMPTY_RESPONSE: {
      ar: 'النموذج خلّص من غير رد ظاهر. جرب تاني أو غيّر الموديل.',
      en: 'The model finished without a visible answer. Retry or switch models.',
    },
    AI_CANCELLED: {
      ar: 'تم إلغاء الرد.',
      en: 'The answer was cancelled.',
    },
    AI_BRIDGE_UNAVAILABLE: {
      ar: 'المساعد الذكي متاح جوه تطبيق KNOuX المكتبي فقط.',
      en: 'The AI assistant is available only inside the KNOuX desktop application.',
    },
    AI_SECURE_STORAGE_UNAVAILABLE: {
      ar: 'تخزين Windows الآمن مش متاح، فالمفتاح شغال للجلسة دي بس.',
      en: 'Windows secure storage is unavailable, so the key is active for this session only.',
    },
  };
  const entry = map[code || ''];
  if (entry) return isAr ? entry.ar : entry.en;
  return isAr ? 'حصل خطأ في المساعد. جرب تاني.' : 'The assistant hit an error. Please retry.';
}

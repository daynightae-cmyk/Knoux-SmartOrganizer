/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNOuX AI Copilot — NVIDIA NIM inside KNOuX SmartOrganizer.
 *
 * The renderer only sends messages through the fixed preload namespace. The
 * key and the network call live in the Electron main process; this component
 * never sees a persisted credential. When the bridge or the key is missing it
 * degrades to an explicitly labelled local guide instead of pretending to be AI.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Minimize2,
  Send,
  Key,
  Settings,
  Shield,
  Bot,
  User,
  Check,
  Copy,
  Square,
  Cpu,
  Zap,
  BrainCircuit,
  CircleAlert,
  Loader2,
  Trash2,
  Wifi,
  Lock,
} from 'lucide-react';
import {
  AI_STATUS_EVENT,
  AiClientError,
  cancelAiChat,
  clearAiKey,
  configureAiKey,
  createRequestId,
  describeAiError,
  getAiStatus,
  isAiBridgeAvailable,
  sendAiChat,
  subscribeAiEvents,
  verifyAiKey,
  type AiChatMessage,
  type AiModelInfo,
  type AiStatus,
} from '../../lib/ai-session';
import { readServicesSummary, readSystemSummary } from '../../native/client';
import { KNOUX_ASSISTANT_TOGGLE_EVENT } from '../shell/KNOuXShellComponents';

interface MessageMeta {
  model?: string;
  latencyMs?: number;
  streaming?: boolean;
  error?: boolean;
  local?: boolean;
}

interface Message {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  meta?: MessageMeta;
}

interface KNOuXAssistantChatProps {
  currentSection?: string;
  locale?: 'en' | 'ar';
}

const QUICK_PROMPTS = [
  { ar: 'كيف أنظف مخلفات النظام بأمان؟', en: 'How can I safely clean junk files?', icon: '🧹' },
  { ar: 'إيه اللي شغال عند بدء التشغيل؟', en: 'Inspect startup apps', icon: '🚀' },
  { ar: 'حلّل مساحة التخزين عندي', en: 'Analyze my storage volumes', icon: '💾' },
  { ar: 'ملفات Temp بتاخد مساحة؟', en: 'Is Temp eating my disk?', icon: '📁' },
];

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** NVIDIA models occasionally emit light markdown despite the system prompt. */
function cleanAssistantText(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .trim();
}

function shortModel(model: string): string {
  if (!model) return 'NVIDIA NIM';
  const tail = model.split('/').pop() || model;
  return tail
    .replace(/^nemotron-/, 'Nemotron ')
    .replace(/-a\d+b$/, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function buildLocalReply(section: string, isAr: boolean): string {
  const bySection: Record<string, { ar: string; en: string }> = {
    smart_scan: {
      ar: 'الفحص الذكي هو المكان اللي بيقيس الملفات المؤقتة والمخلفات قبل أي حذف. افتحه من القائمة وابدأ الفحص، وراجع النتائج قبل ما توافق على أي تنظيف — مفيش أي حذف بيحصل تلقائيًا.',
      en: 'Smart Scan is where temporary files and junk are measured before any deletion. Open it from the sidebar, run a scan, and review results before approving anything — nothing is deleted automatically.',
    },
    cleanup: {
      ar: 'للتنظيف الآمن: افتح Run بـ Win+R واكتب %temp%، وامسح الملفات غير المفتوحة فقط. الأدوات المدمجة زي Storage Sense أفضل للملفات المؤقتة وملفات النظام، وسبت أي ملف بيقول إنه مستخدم.',
      en: 'For safe cleanup: open Run with Win+R, type %temp%, and remove only files that are not in use. Built-in tools such as Storage Sense are safer for system temp files, and leave any file reported as in use.',
    },
    storage: {
      ar: 'أطلس التخزين بيعرض المساحات المقيسة فعليًا على الأقراص. افتح قسم Storage وشوف الأقراص والتحليل قبل أي نقل أو حذف، وخلي دايمًا مساحة فاضية على قرص النظام.',
      en: 'The Storage Atlas shows measured volume capacity. Open Storage to inspect disks and analysis before moving or deleting anything, and always keep free space on the system drive.',
    },
    startup: {
      ar: 'راجع Startup من القائمة عشان تشوف البرامج اللي بتفتح مع ويندوز. عطّل اللي مش محتاجه منه، ومتلمسش خدمات النظام أو التعريفات.',
      en: 'Open Startup to review programs that launch with Windows. Disable what you do not need, and leave system services and drivers alone.',
    },
    services: {
      ar: 'خدمات ويندوز حساسة. راجع الخدمة ووصفها قبل أي تغيير، ومتشلش خدمات النظام الأساسية. قسم Services بيعرض الحالة المقيسة والخدمات المحمية.',
      en: 'Windows services are sensitive. Review each service and its description before changing anything, and never disable core system services. The Services section shows measured state and protected services.',
    },
  };
  const fallback = {
    ar: 'أنا شغال حاليًا في الوضع المحلي بدون نموذج ذكاء اصطناعي. أقدر أوريك مكان كل أداة في التطبيق، لكن الإجابات التحليلية الحقيقية تحتاج مفتاح NVIDIA من إعدادات المساعد (⚙).',
    en: 'I am running in local mode without an AI model. I can point you to each tool in the app, but real analytical answers require an NVIDIA key from assistant settings (⚙).',
  };
  const picked = bySection[section] || fallback;
  const prefix = isAr
    ? 'وضع محلي — بدون نموذج AI\n\n'
    : 'Local mode — no AI model\n\n';
  return `${prefix}${isAr ? picked.ar : picked.en}`;
}

async function buildDeviceContext(section: string): Promise<Record<string, unknown> | null> {
  try {
    const [system, services] = await Promise.all([readSystemSummary(), readServicesSummary()]);
    const data = system?.data;
    if (!data) return { section };
    const gb = (bytes: number | null | undefined) =>
      typeof bytes === 'number' && Number.isFinite(bytes) ? Number((bytes / 1e9).toFixed(1)) : undefined;
    return {
      section,
      os: [data.osCaption, data.osVersion].filter(Boolean).join(' ') || undefined,
      architecture: data.osArchitecture || undefined,
      cpu: data.cpuModel || undefined,
      logicalCores: data.cpuLogicalProcessors ?? undefined,
      cpuLoadPercent: data.cpuLoadPercent ?? undefined,
      memoryUsedPercent: data.memoryUsedPercent ?? undefined,
      memoryTotalGb: gb(data.memoryTotalBytes),
      memoryFreeGb: gb(data.memoryFreeBytes),
      systemDrive: data.systemDrive || undefined,
      systemDriveFreeGb: gb(data.systemDriveFreeBytes),
      systemDriveTotalGb: gb(data.systemDriveTotalBytes),
      volumes: data.volumes.slice(0, 4).map((volume) => ({
        drive: volume.deviceId,
        label: volume.label,
        fileSystem: volume.fileSystem,
        totalGb: gb(volume.sizeBytes),
        freeGb: gb(volume.freeBytes),
      })),
      servicesTotal: services?.data?.total ?? undefined,
      servicesRunning: services?.data?.running ?? undefined,
    };
  } catch {
    return { section };
  }
}

export const KNOuXAssistantChat: React.FC<KNOuXAssistantChatProps> = ({
  currentSection = 'home',
  locale = 'en',
}) => {
  const isAr = locale === 'ar';
  const [isOpen, setIsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [status, setStatus] = useState<AiStatus | null>(null);
  const [isStatusLoading, setIsStatusLoading] = useState(true);

  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'reasoning' | 'streaming'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Settings form state
  const [draftKey, setDraftKey] = useState('');
  const [showDraftKey, setShowDraftKey] = useState(false);
  const [draftModel, setDraftModel] = useState('');
  const [verifyState, setVerifyState] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [verifyMessage, setVerifyMessage] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(0);
  const streamedRef = useRef<string>('');

  const refreshStatus = useCallback(async () => {
    setIsStatusLoading(true);
    const next = await getAiStatus();
    setStatus(next);
    setDraftModel((current) => current || next.model);
    setIsStatusLoading(false);
    return next;
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    const onStatusChange = () => {
      void refreshStatus();
    };
    window.addEventListener(AI_STATUS_EVENT, onStatusChange);
    return () => window.removeEventListener(AI_STATUS_EVENT, onStatusChange);
  }, [refreshStatus]);

  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev);
    window.addEventListener(KNOUX_ASSISTANT_TOGGLE_EVENT, handleToggle);
    return () => window.removeEventListener(KNOUX_ASSISTANT_TOGGLE_EVENT, handleToggle);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (activeRequestRef.current) {
          void cancelAiChat(activeRequestRef.current);
        }
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  // Stream deltas for the one active request. Other events are ignored.
  useEffect(() => {
    return subscribeAiEvents((event) => {
      if (!event.requestId || event.requestId !== activeRequestRef.current) return;
      if (event.type === 'reasoning') {
        setPhase('reasoning');
        return;
      }
      if (event.type === 'delta' && event.delta) {
        setPhase('streaming');
        streamedRef.current += event.delta;
        setMessages((prev) =>
          prev.map((message) =>
            message.id === activeRequestRef.current
              ? { ...message, text: message.text + event.delta, meta: { ...message.meta, streaming: true } }
              : message
          )
        );
        return;
      }
      if (event.type === 'done' && typeof event.text === 'string') {
        setMessages((prev) =>
          prev.map((message) =>
            message.id === activeRequestRef.current
              ? {
                  ...message,
                  text: event.text || message.text,
                  meta: {
                    ...message.meta,
                    streaming: false,
                    model: event.model || message.meta?.model,
                    latencyMs: event.latencyMs ?? message.meta?.latencyMs,
                  },
                }
              : message
          )
        );
      }
    });
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen, phase]);

  useEffect(() => {
    if (!isGenerating) return;
    const timer = window.setInterval(() => {
      setElapsed(Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  // Seed one honest greeting per status/language change, keeping any real
  // conversation. Only the lone welcome message is replaced.
  useEffect(() => {
    if (!status) return;
    setMessages((prev) => {
      const onlyWelcome = prev.length === 0 || (prev.length === 1 && prev[0].id === 'welcome');
      if (!onlyWelcome) return prev;
      const available = status.available;
      const text = available
        ? isAr
          ? `أهلاً بيك. أنا KNOuX AI، مبني على NVIDIA ${shortModel(status.model)}. أقدر أساعدك في تحليل النظام والتخزين والملفات وبدء التشغيل والخدمات. اسألني عن أي حاجة، وهقولك بصراحة لو القياس مش متاح.`
          : `Welcome. I am KNOuX AI, powered by NVIDIA ${shortModel(status.model)}. I can help with system health, storage, files, startup and services. Ask anything — and I will say so plainly when a measurement is not available.`
        : isAr
          ? isAiBridgeAvailable()
            ? 'أهلاً بيك. المساعد جاهز، لكن مفيش مفتاح NVIDIA مفعّل. افتح الإعدادات (⚙) وأضف مفتاحك مرة واحدة — هيتشفر بـ Windows DPAPI. لحد ساعتها هشتغل في وضع محلي بدون نموذج.'
            : 'أهلاً بيك. المساعد الذكي بيشتغل جوه تطبيق KNOuX المكتبي فقط. في المتصفح مفيش وصول للنموذج، ومش هدّعي غير كده.'
          : isAiBridgeAvailable()
            ? 'Welcome. The assistant is ready, but no NVIDIA key is active yet. Open settings (⚙) and add your key once — it is encrypted with Windows DPAPI. Until then I run in an explicit local mode without a model.'
            : 'Welcome. The AI assistant runs only inside the KNOuX desktop application. In a browser there is no model access, and I will not pretend otherwise.';
      return [
        {
          id: 'welcome',
          sender: 'ai',
          text,
          timestamp: nowLabel(),
          meta: available ? { model: status.model } : { local: true },
        },
      ];
    });
  }, [status, isAr]);

  const models: AiModelInfo[] = status?.models?.length
    ? status.models
    : [
        { id: 'nvidia/nemotron-3-ultra-550b-a55b', label: 'Nemotron Ultra 550B', labelAr: 'Nemotron Ultra 550B', tier: 'max', note: 'أقصى عمق في التحليل والاستدلال', noteEn: 'Deepest reasoning and analysis' },
        { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', label: 'Nemotron Lightning 30B', labelAr: 'Nemotron Lightning 30B', tier: 'balanced', note: 'توازن بين السرعة وجودة التحليل', noteEn: 'Balanced speed and depth' },
        { id: 'nvidia/nemotron-3.5-bolt-e4b', label: 'Nemotron Bolt E4B', labelAr: 'Nemotron Bolt E4B', tier: 'fast', note: 'ردود فورية للأسئلة السريعة', noteEn: 'Instant answers for quick questions' },
      ];

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = inputMessage.trim();
    if (!text || isGenerating) return;

    const userMessage: Message = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: nowLabel(),
    };
    setInputMessage('');

    const currentStatus = status ?? (await refreshStatus());
    if (!currentStatus.available) {
      setMessages((prev) => [
        ...prev,
        userMessage,
        {
          id: `l_${Date.now()}`,
          sender: 'ai',
          text: buildLocalReply(currentSection, isAr),
          timestamp: nowLabel(),
          meta: { local: true },
        },
      ]);
      return;
    }

    const requestId = createRequestId();
    activeRequestRef.current = requestId;
    streamedRef.current = '';
    startedAtRef.current = Date.now();
    setElapsed(0);
    setIsGenerating(true);
    setPhase('thinking');

    const assistantPlaceholder: Message = {
      id: requestId,
      sender: 'ai',
      text: '',
      timestamp: nowLabel(),
      meta: { model: currentStatus.model, streaming: true },
    };

    const history: AiChatMessage[] = [...messages, userMessage]
      .filter((message) => message.id !== 'welcome' && !message.meta?.local && !message.meta?.error && message.text.trim())
      .slice(-10)
      .map((message) => ({ role: message.sender === 'user' ? 'user' : 'assistant', content: message.text }));

    setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);

    try {
      const context = await buildDeviceContext(currentSection);
      const result = await sendAiChat({
        requestId,
        messages: history,
        context,
        locale: isAr ? 'ar' : 'en',
        section: currentSection,
      });
      setMessages((prev) =>
        prev.map((message) =>
          message.id === requestId
            ? {
                ...message,
                text: result.text || streamedRef.current || message.text,
                meta: {
                  model: result.model,
                  latencyMs: result.latencyMs,
                  streaming: false,
                },
              }
            : message
        )
      );
    } catch (error) {
      const code = error instanceof AiClientError ? error.code : 'AI_REQUEST_FAILED';
      const cancelled = code === 'AI_CANCELLED';
      const detail = error instanceof Error ? error.message : '';
      setMessages((prev) =>
        prev.map((message) => {
          if (message.id !== requestId) return message;
          if (cancelled) {
            return {
              ...message,
              text: message.text || (isAr ? 'تم إيقاف الرد.' : 'Answer stopped.'),
              meta: { ...message.meta, streaming: false, latencyMs: Date.now() - startedAtRef.current },
            };
          }
          return {
            ...message,
            text: `${describeAiError(code, isAr)}${detail ? `\n\n${detail}` : ''}`,
            meta: { ...message.meta, streaming: false, error: true, latencyMs: Date.now() - startedAtRef.current },
          };
        })
      );
    } finally {
      setIsGenerating(false);
      setPhase('idle');
      activeRequestRef.current = null;
      streamedRef.current = '';
    }
  };

  const handleStop = async () => {
    if (!activeRequestRef.current) return;
    await cancelAiChat(activeRequestRef.current);
  };

  const handleCopy = async (message: Message) => {
    try {
      await navigator.clipboard.writeText(cleanAssistantText(message.text));
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // Clipboard permission can be denied; never throw into the UI.
    }
  };

  const handleVerify = async () => {
    const key = draftKey.trim();
    if (!key) {
      setVerifyState('error');
      setVerifyMessage(isAr ? 'أدخل المفتاح الأول.' : 'Enter a key first.');
      return;
    }
    setVerifyState('testing');
    setVerifyMessage('');
    const result = await verifyAiKey(key);
    if (result.ok) {
      setVerifyState('success');
      setVerifyMessage(
        isAr
          ? `المفتاح سليم — ${result.latencyMs}ms، و${models.filter((model) => result.models?.find((entry) => entry.id === model.id)?.available !== false).length} موديلات متاحة.`
          : `Key verified in ${result.latencyMs}ms with ${models.filter((model) => result.models?.find((entry) => entry.id === model.id)?.available !== false).length} models available.`
      );
    } else {
      setVerifyState('error');
      setVerifyMessage(describeAiError(result.code, isAr));
    }
  };

  const handleSaveKey = async () => {
    const key = draftKey.trim();
    if (!key) {
      setVerifyState('error');
      setVerifyMessage(isAr ? 'أدخل مفتاح NVIDIA الأول.' : 'Enter an NVIDIA key first.');
      return;
    }
    setVerifyState('testing');
    setVerifyMessage('');
    const result = await configureAiKey(key, draftModel || status?.model || '');
    if (!result.ok) {
      setVerifyState('error');
      setVerifyMessage(describeAiError(result.code, isAr));
      return;
    }
    setDraftKey('');
    setShowDraftKey(false);
    await refreshStatus();
    const savedStatus = result.status;
    if (savedStatus) {
      setMessages((prev) => [
        ...prev,
        {
          id: `s_${Date.now()}`,
          sender: 'ai',
          text: isAr
            ? `تم تفعيل NVIDIA ${shortModel(savedStatus.model)}. المفتاح محفوظ بتشفير Windows DPAPI ومش بيتعرض للواجهة تاني.${result.warning ? `\n\nملاحظة: ${result.warning}` : ''}`
            : `NVIDIA ${shortModel(savedStatus.model)} is active. The key is stored with Windows DPAPI and is never returned to the UI.${result.warning ? `\n\nNote: ${result.warning}` : ''}`,
          timestamp: nowLabel(),
          meta: { model: savedStatus.model },
        },
      ]);
    }
    setVerifyState('success');
    setVerifyMessage(isAr ? 'تم الحفظ والتشفير بنجاح.' : 'Saved and encrypted successfully.');
    setIsSettingsOpen(false);
  };

  const handleClearKey = async () => {
    const result = await clearAiKey();
    await refreshStatus();
    setVerifyState('idle');
    setVerifyMessage('');
    if (result.ok && result.status?.available) {
      setMessages((prev) => [
        ...prev,
        {
          id: `c_${Date.now()}`,
          sender: 'ai',
          text: isAr
            ? 'تم حذف المفتاح المحفوظ. لكن مفتاح البيئة NVIDIA_API_KEY لسه مفعّل، فالمساعد هيفضل شغال.'
            : 'The stored key was removed. The NVIDIA_API_KEY environment key is still active, so the assistant keeps working.',
          timestamp: nowLabel(),
          meta: { local: true },
        },
      ]);
    }
  };

  const available = Boolean(status?.available);
  const keySourceLabel = !status
    ? ''
    : status.keySource === 'environment'
      ? isAr ? 'مفتاح البيئة NVIDIA_API_KEY' : 'NVIDIA_API_KEY environment'
      : status.keySource === 'secure-store'
        ? isAr ? 'Windows DPAPI' : 'Windows DPAPI'
        : status.keySource === 'session'
          ? isAr ? 'جلسة مؤقتة' : 'Session only'
          : isAr ? 'غير مفعّل' : 'Not configured';

  return (
    <>
      {isOpen && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          data-testid="knoux-ai-panel"
          className="fixed bottom-[7.5rem] end-6 z-50 w-[390px] sm:w-[440px] h-[min(620px,calc(100vh-10rem))] knx-ai-panel bg-[#040a16]/95 backdrop-blur-2xl border border-[#1b3f70] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_0_1px_rgba(34,211,238,0.06)_inset] flex flex-col overflow-hidden text-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-300 font-sans"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(120%_100%_at_50%_0%,rgba(37,99,235,0.22),transparent_70%)]" />

          {/* Header */}
          <div className="relative px-4 py-3 bg-[#061226]/80 border-b border-[#0f2444] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="knx-halo relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-[0_0_18px_rgba(37,99,235,0.55)]">
                  <Sparkles className="w-4.5 h-4.5 text-white" />
                  <span
                    className={`absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full border-2 border-[#061226] ${
                      available ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white tracking-wide">KNOuX AI Copilot</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 text-emerald-300 border border-emerald-400/40 text-[8px] font-mono font-bold uppercase tracking-wider">
                    NVIDIA NIM
                  </span>
                </div>
                <div className="text-[10px] text-cyan-400/90 font-mono truncate max-w-[230px]">
                  {isStatusLoading
                    ? isAr ? 'جارٍ قراءة حالة النموذج…' : 'Reading model status…'
                    : available
                      ? `${shortModel(status?.model || '')} · ${isAr ? 'متصل' : 'live'}`
                      : isAr ? 'وضع محلي — يحتاج مفتاح' : 'Local mode — key needed'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setIsSettingsOpen((prev) => !prev)}
                className="p-1.5 rounded-lg bg-[#081730] hover:bg-[#11274f] text-slate-300 hover:text-white border border-[#183661] transition cursor-pointer"
                title={isAr ? 'إعدادات المساعد' : 'Assistant settings'}
              >
                <Settings className={`w-4 h-4 ${verifyState === 'testing' ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg bg-[#081730] hover:bg-rose-950 hover:text-rose-300 text-slate-400 border border-[#183661] transition cursor-pointer"
                title={isAr ? 'تصغير' : 'Minimize'}
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Settings drawer */}
          {isSettingsOpen && (
            <div className="relative p-3.5 bg-[#071328]/95 border-b border-[#15325d] animate-in fade-in slide-in-from-top-2 max-h-[58%] overflow-y-auto knx-custom-scrollbar shrink-0">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                  <Key className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعداد NVIDIA NIM' : 'NVIDIA NIM setup'}</span>
                </div>
                <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {!isAiBridgeAvailable() ? (
                <div className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded-lg p-2.5 leading-relaxed">
                  {isAr
                    ? 'المساعد الذكي بيشتغل جوه تطبيق KNOuX المكتبي فقط. شغّل نسخة الديسكتوب عشان تقدر تضيف المفتاح.'
                    : 'The assistant works only inside the KNOuX desktop app. Launch the desktop build to configure a key.'}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 text-[10.5px] leading-relaxed rounded-lg p-2.5 border bg-[#08152c] border-[#15325e] text-slate-300">
                    <Shield className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      {available ? (
                        <>
                          <span className="text-emerald-300 font-bold">
                            {isAr ? 'المفتاح مفعّل' : 'Key active'}
                          </span>
                          {' · '}
                          {keySourceLabel}
                          {' · '}
                          {status?.persisted
                            ? isAr ? 'مخزّن مشفّرًا على القرص' : 'encrypted at rest'
                            : isAr ? 'في ذاكرة الجلسة' : 'session memory'}
                          <div className="text-slate-400 mt-1">
                            {isAr
                              ? 'المفتاح عمره ما بيرجع للواجهة، ولا بيتسجل في أي log.'
                              : 'The key is never returned to the renderer and never logged.'}
                          </div>
                        </>
                      ) : (
                        isAr
                          ? 'الصق مفتاح NVIDIA (nvapi-…). هيتم التحقق منه عبر NVIDIA، وبعدها يتشفر بـ Windows DPAPI. المفتاح مش بيتحفظ في أي ملف نصي أو Git.'
                          : 'Paste an NVIDIA key (nvapi-…). It is verified against NVIDIA, then encrypted with Windows DPAPI. It is never written to plain text or Git.'
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-300 font-medium block mb-1 text-[11px]">
                      {isAr ? 'موديل NVIDIA' : 'NVIDIA model'}
                    </label>
                    <div className="space-y-1.5">
                      {models.map((model) => {
                        const active = (draftModel || status?.model) === model.id;
                        const verifiedUnavailable = status?.availableModels?.length
                          ? !status.availableModels.includes(model.id)
                          : false;
                        return (
                          <button
                            key={model.id}
                            type="button"
                            onClick={() => setDraftModel(model.id)}
                            className={`w-full text-start p-2 rounded-lg border transition cursor-pointer flex items-center gap-2 ${
                              active
                                ? 'border-cyan-400/70 bg-cyan-950/40 text-cyan-100'
                                : 'border-[#173763] bg-[#061124] text-slate-300 hover:border-cyan-500/40'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full shrink-0 ${
                              model.tier === 'max' ? 'bg-violet-400' : model.tier === 'balanced' ? 'bg-cyan-400' : 'bg-emerald-400'
                            }`} />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[11px] font-bold">{isAr ? model.labelAr : model.label}</span>
                              <span className="block text-[9.5px] text-slate-400 leading-tight">
                                {isAr ? model.note : model.noteEn}
                                {verifiedUnavailable ? (isAr ? ' · غير متاح لمفتاحك' : ' · unavailable for this key') : ''}
                              </span>
                            </span>
                            {model.tier === 'max' && <BrainCircuit className="w-3.5 h-3.5 text-violet-300 shrink-0" />}
                            {model.tier === 'balanced' && <Zap className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
                            {model.tier === 'fast' && <Cpu className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-300 font-medium block mb-1 text-[11px]">
                      {available
                        ? isAr ? 'استبدال المفتاح (اختياري)' : 'Replace key (optional)'
                        : isAr ? 'مفتاح NVIDIA' : 'NVIDIA API key'}
                    </label>
                    <div className="relative">
                      <input
                        type={showDraftKey ? 'text' : 'password'}
                        value={draftKey}
                        onChange={(e) => {
                          setDraftKey(e.target.value);
                          setVerifyState('idle');
                        }}
                        placeholder="nvapi-..."
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full bg-[#040a16] border border-[#1b3f70] rounded-lg px-3 py-2 pe-16 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDraftKey((prev) => !prev)}
                        className="absolute end-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-cyan-400 hover:text-cyan-200 cursor-pointer"
                      >
                        {showDraftKey ? (isAr ? 'إخفاء' : 'HIDE') : (isAr ? 'إظهار' : 'SHOW')}
                      </button>
                    </div>
                  </div>

                  {verifyState !== 'idle' && verifyMessage && (
                    <div
                      className={`flex items-start gap-2 text-[10.5px] leading-relaxed rounded-lg p-2.5 border ${
                        verifyState === 'success'
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : verifyState === 'error'
                            ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                            : 'bg-cyan-950/40 border-cyan-500/30 text-cyan-200'
                      }`}
                    >
                      {verifyState === 'testing' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" />
                      ) : verifyState === 'success' ? (
                        <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>{verifyState === 'testing' ? (isAr ? 'جارٍ التحقق من NVIDIA…' : 'Verifying with NVIDIA…') : verifyMessage}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSaveKey}
                      disabled={verifyState === 'testing' || !draftKey.trim()}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-40 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-[0_0_14px_rgba(37,99,235,0.45)] cursor-pointer transition"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {isAr ? 'تحقق واحفظ بأمان' : 'Verify & save securely'}
                    </button>
                    <button
                      type="button"
                      onClick={handleVerify}
                      disabled={verifyState === 'testing' || !draftKey.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[#0b1c38] border border-[#173a6e] text-cyan-300 font-bold text-[11px] flex items-center gap-1.5 disabled:opacity-40 hover:bg-[#122b52] cursor-pointer transition"
                    >
                      <Wifi className="w-3.5 h-3.5" />
                      {isAr ? 'اختبار فقط' : 'Test only'}
                    </button>
                    {status?.persisted && (
                      <button
                        type="button"
                        onClick={handleClearKey}
                        className="px-2.5 py-1.5 rounded-lg text-rose-300 hover:text-rose-200 hover:bg-rose-950/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {isAr ? 'حذف المحفوظ' : 'Remove stored'}
                      </button>
                    )}
                  </div>
                  <a
                    href="https://build.nvidia.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] text-cyan-400/80 hover:text-cyan-300"
                  >
                    <Key className="w-3 h-3" />
                    {isAr ? 'احصل على مفتاح من build.nvidia.com' : 'Get a key at build.nvidia.com'}
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Messages */}
          <div className="relative flex-1 overflow-y-auto p-3.5 space-y-3 knx-custom-scrollbar bg-[#050e1f]/80">
            {messages.map((msg) => (
              <div
                key={msg.id}
                data-testid={msg.sender === 'ai' ? 'ai-message' : 'user-message'}
                className={`group flex gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : msg.meta?.error
                        ? 'bg-rose-950 border border-rose-500/40 text-rose-300'
                        : msg.meta?.local
                          ? 'bg-slate-800 border border-slate-600/60 text-slate-300'
                          : 'bg-cyan-950 border border-cyan-500/40 text-cyan-300'
                  }`}
                >
                  {msg.sender === 'user' ? (
                    <User className="w-3.5 h-3.5" />
                  ) : msg.meta?.error ? (
                    <CircleAlert className="w-3.5 h-3.5" />
                  ) : (
                    <Bot className="w-3.5 h-3.5" />
                  )}
                </div>

                <div className={`max-w-[82%] min-w-0 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    dir="auto"
                    className={`p-3 rounded-2xl text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-none shadow-md'
                        : msg.meta?.error
                          ? 'bg-rose-950/40 border border-rose-500/35 text-rose-100 rounded-tl-none'
                          : msg.meta?.local
                            ? 'bg-[#0a1424] border border-slate-600/40 text-slate-300 rounded-tl-none'
                            : 'bg-[#08162e] border border-[#17345f] text-slate-200 rounded-tl-none shadow-inner'
                    }`}
                  >
                    <div className="whitespace-pre-wrap break-words">
                      {cleanAssistantText(msg.text)}
                      {msg.meta?.streaming && (
                        <span className="inline-block w-[2px] h-3.5 ms-0.5 align-middle bg-cyan-300 animate-pulse" />
                      )}
                    </div>
                  </div>

                  <div className={`flex items-center gap-2 mt-1 px-0.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.sender === 'ai' && (msg.meta?.model || msg.meta?.latencyMs || msg.meta?.local) && (
                      <span className="text-[8.5px] font-mono text-slate-500 truncate max-w-[230px]">
                        {msg.meta?.local
                          ? isAr ? 'وضع محلي · بدون نموذج' : 'local mode · no model'
                          : `${shortModel(msg.meta?.model || '')}${msg.meta?.latencyMs ? ` · ${(msg.meta.latencyMs / 1000).toFixed(1)}s` : ''}`}
                      </span>
                    )}
                    <span className="text-[8.5px] text-slate-600 font-mono">{msg.timestamp}</span>
                    {msg.sender === 'ai' && msg.text && !msg.meta?.streaming && (
                      <button
                        onClick={() => handleCopy(msg)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-cyan-300 transition cursor-pointer"
                        title={isAr ? 'نسخ' : 'Copy'}
                      >
                        {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isGenerating && (
              <div data-testid="ai-generating" className="flex items-center gap-2 px-1 text-[10px] font-mono text-cyan-400/80">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>
                  {phase === 'thinking'
                    ? isAr ? 'بيقرأ السؤال…' : 'Reading the question…'
                    : phase === 'reasoning'
                      ? isAr ? 'بيحلل ويخطّط…' : 'Reasoning…'
                      : isAr ? 'بيكتب…' : 'Writing…'}
                  {elapsed > 0 ? ` · ${elapsed}s` : ''}
                </span>
                <span className="flex-1 h-px bg-gradient-to-r from-cyan-500/30 to-transparent" />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick prompts */}
          <div className="px-3 py-1.5 bg-[#061226]/90 border-t border-[#0f2444] flex items-center gap-1.5 overflow-x-auto knx-custom-scrollbar shrink-0">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt.en}
                onClick={() => setInputMessage(isAr ? prompt.ar : prompt.en)}
                className="px-2.5 py-1 rounded-full bg-[#091833] hover:bg-[#12274f] text-[10px] text-cyan-300 border border-[#173766] whitespace-nowrap transition cursor-pointer"
              >
                {prompt.icon} {isAr ? prompt.ar : prompt.en}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form onSubmit={handleSendMessage} className="p-3 bg-[#040a16]/95 border-t border-[#0f2444] flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={
                available
                  ? isAr ? 'اسأل KNOuX AI عن نظامك…' : 'Ask KNOuX AI about your system…'
                  : isAr ? 'وضع محلي — فعّل مفتاح NVIDIA للإجابات الذكية' : 'Local mode — add an NVIDIA key for real AI'
              }
              className="flex-1 bg-[#071328] border border-[#173766] rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            {isGenerating ? (
              <button
                type="button"
                onClick={handleStop}
                className="w-9 h-9 rounded-xl bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-md transition cursor-pointer shrink-0"
                title={isAr ? 'إيقاف' : 'Stop'}
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputMessage.trim()}
                className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:from-slate-800 disabled:to-slate-800 text-white flex items-center justify-center shadow-[0_0_14px_rgba(37,99,235,0.35)] transition cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
};

export default KNOuXAssistantChat;

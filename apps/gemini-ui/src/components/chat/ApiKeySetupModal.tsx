/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNOuX NVIDIA NIM setup modal.
 * The key is verified against NVIDIA in the Electron main process, then
 * encrypted with Windows DPAPI. It is never persisted in the renderer.
 */

import React, { useEffect, useState } from 'react';
import {
  Key,
  Shield,
  Sparkles,
  CheckCircle2,
  X,
  Lock,
  Zap,
  AlertTriangle,
  Info,
  BrainCircuit,
  Cpu,
  ExternalLink,
  Loader2,
  Wifi,
} from 'lucide-react';
import {
  configureAiKey,
  describeAiError,
  getAiStatus,
  isAiBridgeAvailable,
  verifyAiKey,
  type AiModelInfo,
  type AiStatus,
} from '../../lib/ai-session';

interface ApiKeySetupModalProps {
  isOpen: boolean;
  onSaved: () => void;
  onSkip: () => void;
  locale?: 'en' | 'ar';
}

const FALLBACK_MODELS: AiModelInfo[] = [
  { id: 'nvidia/nemotron-3-ultra-550b-a55b', label: 'Nemotron Ultra 550B', labelAr: 'Nemotron Ultra 550B', tier: 'max', note: 'أقصى عمق في التحليل والاستدلال', noteEn: 'Deepest reasoning and analysis' },
  { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', label: 'Nemotron Lightning 30B', labelAr: 'Nemotron Lightning 30B', tier: 'balanced', note: 'توازن بين السرعة وجودة التحليل', noteEn: 'Balanced speed and depth' },
  { id: 'nvidia/nemotron-3.5-bolt-e4b', label: 'Nemotron Bolt E4B', labelAr: 'Nemotron Bolt E4B', tier: 'fast', note: 'ردود فورية للأسئلة السريعة', noteEn: 'Instant answers for quick questions' },
];

export const ApiKeySetupModal: React.FC<ApiKeySetupModalProps> = ({
  isOpen,
  onSaved,
  onSkip,
  locale = 'en',
}) => {
  const isAr = locale === 'ar';
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [providerModel, setProviderModel] = useState(FALLBACK_MODELS[0].id);
  const [keyValue, setKeyValue] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [result, setResult] = useState<'idle' | 'success' | 'warning' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void getAiStatus().then((next) => {
      if (cancelled) return;
      setStatus(next);
      if (next.model) setProviderModel(next.model);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const bridgeReady = isAiBridgeAvailable();
  const models = status?.models?.length ? status.models : FALLBACK_MODELS;
  const available = Boolean(status?.available);

  const handleVerify = async () => {
    if (!keyValue.trim()) {
      setResult('error');
      setStatusMessage(isAr ? 'أدخل مفتاح NVIDIA الأول.' : 'Enter an NVIDIA key first.');
      return;
    }
    setIsBusy(true);
    setResult('idle');
    setStatusMessage('');
    const verification = await verifyAiKey(keyValue.trim());
    setIsBusy(false);
    if (verification.ok) {
      setResult('success');
      setStatusMessage(
        isAr
          ? `المفتاح سليم — استجاب NVIDIA في ${verification.latencyMs}ms.`
          : `Key verified — NVIDIA responded in ${verification.latencyMs}ms.`
      );
    } else {
      setResult('error');
      setStatusMessage(describeAiError(verification.code, isAr));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyValue.trim() || isBusy) return;
    setIsBusy(true);
    setResult('idle');
    setStatusMessage('');
    const saved = await configureAiKey(keyValue.trim(), providerModel);
    setIsBusy(false);
    if (!saved.ok) {
      setResult('error');
      setStatusMessage(describeAiError(saved.code, isAr));
      return;
    }
    setResult(saved.warning ? 'warning' : 'success');
    setStatusMessage(
      saved.warning
        ? saved.warning
        : isAr
          ? 'تم التحقق والحفظ بتشفير Windows DPAPI. المفتاح مش هيتعرض للواجهة تاني.'
          : 'Verified and stored with Windows DPAPI. The key is never returned to the renderer.'
    );
    window.setTimeout(onSaved, 900);
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none font-sans animate-in fade-in duration-200"
    >
      <div className="w-full max-w-lg bg-[#040a16] border border-[#1b3f70] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden relative text-slate-100 max-h-[92vh] overflow-y-auto knx-custom-scrollbar">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500" />
        <div className="absolute inset-x-0 top-0 h-28 bg-[radial-gradient(100%_100%_at_50%_0%,rgba(34,211,238,0.12),transparent_70%)] pointer-events-none" />

        <div className="relative p-5 pb-4 border-b border-[#0f2444] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-400 flex items-center justify-center shadow-[0_0_20px_rgba(37,99,235,0.7)] border border-cyan-400/40 shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                {isAr ? 'تشغيل المساعد الذكي' : 'Activate KNOuX AI'}
              </h2>
              <p className="text-xs text-cyan-400 font-mono">
                NVIDIA NIM · {available ? (isAr ? 'متصل بالفعل' : 'already connected') : isAr ? 'يحتاج مفتاح' : 'key required'}
              </p>
            </div>
          </div>
          <button onClick={onSkip} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition" title={isAr ? 'تخطي' : 'Skip'}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="relative p-5 space-y-4 text-xs">
          {!bridgeReady ? (
            <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-[11px] leading-relaxed flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                {isAr
                  ? 'إعداد المفتاح متاح جوه تطبيق KNOuX المكتبي فقط. المتصفح مبيوصلش للنموذج، ومش هدّعي غير كده.'
                  : 'Key setup is available only inside the KNOuX desktop app. The browser has no model access, and this UI will not pretend otherwise.'}
              </div>
            </div>
          ) : (
            <>
              <div className="p-3 rounded-xl bg-[#08152c] border border-[#15325e] text-slate-300 text-[11px] leading-relaxed flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  {available ? (
                    <>
                      {isAr ? 'المفتاح الحالي: ' : 'Current key: '}
                      <span className="text-emerald-300 font-bold">
                        {status?.keySource === 'environment'
                          ? 'NVIDIA_API_KEY (environment)'
                          : status?.keySource === 'secure-store'
                            ? 'Windows DPAPI'
                            : isAr ? 'جلسة مؤقتة' : 'session only'}
                      </span>
                      <div className="text-slate-400 mt-1">
                        {isAr
                          ? 'لو حابب تستبدله، الصق مفتاح جديد تحت. المفتاح عمره ما بيرجع للواجهة بعد الحفظ.'
                          : 'Paste a new key below to replace it. A stored key is never returned to the renderer.'}
                      </div>
                    </>
                  ) : (
                    isAr
                      ? 'الصق مفتاح NVIDIA (nvapi-…). بيتحقق منه مباشرة، وبعدها بيتشفر بـ Windows DPAPI. مش بيتكتب في أي ملف نصي ولا Git.'
                      : 'Paste an NVIDIA key (nvapi-…). It is verified live, then encrypted with Windows DPAPI. It is never written to plain text or Git.'
                  )}
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  {isAr ? 'موديل NVIDIA' : 'NVIDIA model'}
                </label>
                <div className="space-y-1.5">
                  {models.map((model) => {
                    const active = providerModel === model.id;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => setProviderModel(model.id)}
                        className={`w-full text-start p-2.5 rounded-xl border transition cursor-pointer flex items-center gap-2.5 ${
                          active
                            ? 'border-cyan-400/70 bg-cyan-950/40 text-cyan-100'
                            : 'border-[#173763] bg-[#061124] text-slate-300 hover:border-cyan-500/40'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${
                          model.tier === 'max' ? 'bg-violet-400' : model.tier === 'balanced' ? 'bg-cyan-400' : 'bg-emerald-400'
                        }`} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11.5px] font-bold">{isAr ? model.labelAr : model.label}</span>
                          <span className="block text-[10px] text-slate-400 leading-tight">{isAr ? model.note : model.noteEn}</span>
                        </span>
                        {model.tier === 'max' && <BrainCircuit className="w-4 h-4 text-violet-300 shrink-0" />}
                        {model.tier === 'balanced' && <Zap className="w-4 h-4 text-cyan-300 shrink-0" />}
                        {model.tier === 'fast' && <Cpu className="w-4 h-4 text-emerald-300 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  {isAr ? 'مفتاح NVIDIA (nvapi-…)' : 'NVIDIA API key (nvapi-…)'}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={keyValue}
                    onChange={(e) => setKeyValue(e.target.value)}
                    placeholder="nvapi-..."
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full bg-[#071328] border border-[#1b3f70] rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 font-mono text-xs shadow-inner"
                  />
                  <Lock className="absolute end-3.5 top-3 w-4 h-4 text-slate-500 pointer-events-none" />
                </div>
              </div>

              {result !== 'idle' && (
                <div
                  className={`flex items-start gap-2 px-3 py-2 rounded-xl text-xs font-semibold border ${
                    result === 'success'
                      ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                      : result === 'warning'
                        ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
                        : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                  }`}
                >
                  {result === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : result === 'warning' ? (
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{statusMessage}</span>
                </div>
              )}

              <div className="text-[10px] text-slate-400 leading-normal bg-[#061021] p-2.5 rounded-lg border border-[#0d213d]">
                <span className="text-cyan-400 font-bold">{isAr ? 'حدود التخزين: ' : 'Storage boundary: '}</span>
                {isAr
                  ? 'المفتاح بيتشفر بواسطة Windows DPAPI تحت حسابك، ومش بيتسجل في أي log أو لقطة شاشة أو Git. الواجهة مابتستلمش المفتاح تاني.'
                  : 'The key is encrypted with Windows DPAPI under your account and is never written to logs, screenshots or Git. The renderer never receives it back.'}
              </div>

              <a
                href="https://build.nvidia.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[10.5px] text-cyan-400 hover:text-cyan-300"
              >
                <ExternalLink className="w-3 h-3" />
                {isAr ? 'مفتاح جديد من build.nvidia.com' : 'Get a key at build.nvidia.com'}
              </a>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#0f2444]">
                <button
                  type="button"
                  onClick={onSkip}
                  className="text-slate-400 hover:text-slate-200 text-xs font-medium cursor-pointer"
                >
                  {isAr ? 'تخطي مؤقتاً (وضع محلي)' : 'Skip for now (local mode)'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleVerify}
                    disabled={isBusy || !keyValue.trim()}
                    className="px-3 py-2 rounded-xl bg-[#0b1c38] border border-[#173a6e] text-cyan-300 font-bold text-[11px] disabled:opacity-40 hover:bg-[#122b52] flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    {isAr ? 'اختبار' : 'Test'}
                  </button>
                  <button
                    type="submit"
                    disabled={!keyValue.trim() || isBusy}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs shadow-[0_0_16px_rgba(37,99,235,0.6)] border border-cyan-400/40 flex items-center gap-2 cursor-pointer transition-all"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{isAr ? 'جارٍ التحقق…' : 'Verifying…'}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-cyan-200" />
                        <span>{isAr ? 'تحقق واحفظ' : 'Verify & save'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default ApiKeySetupModal;

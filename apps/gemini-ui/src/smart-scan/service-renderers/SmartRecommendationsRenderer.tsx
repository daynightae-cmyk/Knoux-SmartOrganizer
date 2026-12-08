/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-10 — Smart Recommendations Renderer
 */

import React from 'react';
import { Lightbulb, Sparkles, CircleCheck } from 'lucide-react';
import {
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

interface Recommendation {
  titleEn: string;
  titleAr: string;
  detailEn: string;
  detailAr: string;
}

function buildRecommendations(snapshot: NonNullable<ScanServiceRendererProps['snapshot']>): Recommendation[] {
  const { findings } = snapshot;
  const recommendations: Recommendation[] = [];

  const pressured = findings.volumes.items.filter(
    (volume) => volume.pressure === 'critical' || volume.pressure === 'high'
  );
  for (const volume of pressured.slice(0, 2)) {
    recommendations.push({
      titleEn: `Free space on ${volume.deviceId ?? volume.label ?? 'a volume'} is ${volume.freePercent}%`,
      titleAr: `المساحة الحرة على ${volume.deviceId ?? volume.label ?? 'وحدة تخزين'} هي ${volume.freePercent}%`,
      detailEn: `${formatBytes(volume.freeBytes)} free of ${formatBytes(volume.sizeBytes)}. Review the Storage Atlas before removing anything.`,
      detailAr: `${formatBytes(volume.freeBytes)} حرة من ${formatBytes(volume.sizeBytes)}. راجع أطلس التخزين قبل إزالة أي شيء.`,
    });
  }

  if (findings.duplicates.status === 'measured' && findings.duplicates.reclaimableBytes > 0) {
    recommendations.push({
      titleEn: `${findings.duplicates.groups} verified duplicate group(s) hold ${formatBytes(findings.duplicates.reclaimableBytes)}`,
      titleAr: `${findings.duplicates.groups} مجموعة مكررة متحققة تشغل ${formatBytes(findings.duplicates.reclaimableBytes)}`,
      detailEn: 'Keep one copy of each group; the engine only measured the redundancy and never removed anything.',
      detailAr: 'احتفظ بنسخة واحدة من كل مجموعة؛ المحرك يقيس التكرار فقط ولم يزيل أي شيء.',
    });
  }

  if (findings.temp.status === 'measured' && findings.temp.eligibleBytes > 0) {
    recommendations.push({
      titleEn: `${findings.temp.eligibleFiles.toLocaleString()} temporary file(s) older than ${findings.temp.minimumAgeDays} days`,
      titleAr: `${findings.temp.eligibleFiles.toLocaleString()} ملف مؤقت أقدم من ${findings.temp.minimumAgeDays} يومًا`,
      detailEn: `${formatBytes(findings.temp.eligibleBytes)} measured in the temporary folders. Review them before any manual cleanup.`,
      detailAr: `${formatBytes(findings.temp.eligibleBytes)} مقيسة داخل المجلدات المؤقتة. راجعها قبل أي تنظيف يدوي.`,
    });
  }

  if (findings.privacy.status === 'measured' && findings.privacy.exposureCount > 0) {
    recommendations.push({
      titleEn: `${findings.privacy.exposureCount} file name(s) expose sensitive patterns`,
      titleAr: `${findings.privacy.exposureCount} اسم ملف يكشف أنماطًا حساسة`,
      detailEn: 'Only names and sizes were read. Review the matched paths in the results table.',
      detailAr: 'تمت قراءة الأسماء والأحجام فقط. راجع المسارات المطابقة في جدول النتائج.',
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      titleEn: 'No pressure signal was detected in the measured scopes',
      titleAr: 'لم يُكتشف أي إشارة ضغط في النطاقات المقيسة',
      detailEn: 'Every scope was read and no reclaimable or risky pattern crossed its threshold.',
      detailAr: 'تمت قراءة كل النطاق ولم يتجاوز أي نمط قابل للاستعادة أو خطر عتبة الأمان.',
    });
  }

  return recommendations;
}

export const SmartRecommendationsRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  snapshot,
  status,
}) => {
  const recommendations = snapshot ? buildRecommendations(snapshot) : [];

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center gap-2.5 border-b border-[#143058] pb-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-md">
          <Lightbulb className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-sm text-white">
              {isArabic ? 'توصيات محسوبة من الإشارات المقيسة' : 'Recommendations Derived From Measured Signals'}
            </h3>
            {snapshot ? <MEASURED_BADGE label="LOCAL RULES" /> : <READ_ONLY_BADGE />}
          </div>
          <p className="text-[11px] text-slate-400">
            {isArabic
              ? 'قواعد محلية حتمية مبنية على نتائج الفحص — ليست مولّدة بالذكاء الاصطناعي'
              : 'Deterministic local rules built from this scan — not AI-generated text'}
          </p>
        </div>
      </div>

      {!snapshot ? (
        <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />
      ) : (
        <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] text-xs space-y-2.5">
          {recommendations.map((recommendation, index) => (
            <div key={`${recommendation.titleEn}-${index}`} className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-amber-200 leading-snug">
                  {isArabic ? recommendation.titleAr : recommendation.titleEn}
                </div>
                <div className="text-[10px] text-slate-400 leading-relaxed mt-0.5">
                  {isArabic ? recommendation.detailAr : recommendation.detailEn}
                </div>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-1.5 text-[9px] text-slate-500 pt-1 border-t border-[#133059]">
            <CircleCheck className="w-3 h-3 text-emerald-400" />
            <span>
              {isArabic
                ? 'يمكن توسيع التحليل عبر مساعد KNOuX الذكي في أي وقت.'
                : 'The KNOuX assistant can expand this analysis on request.'}
            </span>
          </div>
        </div>
      )}

      <ReadOnlyFooter isArabic={isArabic} />
    </div>
  );
};

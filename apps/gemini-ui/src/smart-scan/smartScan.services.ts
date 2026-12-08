/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNOuX SmartOrganizer — Smart Scan service catalog.
 *
 * This file carries navigation metadata only: which analysis surfaces exist,
 * which workspace they open and how they are presented. It contains no
 * measurements — every number shown by a service comes from the measured
 * snapshot produced by the native scan engine.
 */
import type { ScanSnapshot } from '../../shared/native-contracts';
import type { ScanServiceMeta } from './smartScan.types';

export const SCAN_SERVICES: ScanServiceMeta[] = [
  {
    id: 'quick_scan',
    titleEn: 'Quick Scan',
    titleAr: 'فحص سريع',
    subtextEn: 'Essential areas',
    subtextAr: 'المناطق الأساسية',
    iconName: 'Zap',
    accentGradient: 'from-blue-500 to-cyan-400',
  },
  {
    id: 'deep_scan',
    titleEn: 'Deep Scan',
    titleAr: 'فحص عميق',
    subtextEn: 'Full system analysis',
    subtextAr: 'تحليل شامل للنظام',
    iconName: 'Search',
    accentGradient: 'from-indigo-500 to-blue-500',
  },
  {
    id: 'duplicate_finder',
    titleEn: 'Duplicate Finder',
    titleAr: 'مكتشف المكررات',
    subtextEn: 'Find duplicate files',
    subtextAr: 'العثور على الملفات المكررة',
    iconName: 'Copy',
    accentGradient: 'from-cyan-500 to-teal-400',
    targetWorkspace: 'storage',
  },
  {
    id: 'large_files_review',
    titleEn: 'Large Files Review',
    titleAr: 'مراجعة الملفات الكبيرة',
    subtextEn: 'Find and review',
    subtextAr: 'استعراض وتحليل الحجم',
    iconName: 'HardDrive',
    accentGradient: 'from-emerald-500 to-teal-500',
    targetWorkspace: 'storage',
  },
  {
    id: 'junk_cleaner',
    titleEn: 'Junk Cleaner',
    titleAr: 'منظف المخلفات',
    subtextEn: 'Temporary & cache',
    subtextAr: 'الملفات المؤقتة والكاش',
    iconName: 'Trash2',
    accentGradient: 'from-rose-500 to-pink-500',
    targetWorkspace: 'cleanup',
  },
  {
    id: 'privacy_trace_check',
    titleEn: 'Privacy Trace Check',
    titleAr: 'فحص آثار الخصوصية',
    subtextEn: 'Browsing & app traces',
    subtextAr: 'سجلات المتصفح والبرامج',
    iconName: 'Shield',
    accentGradient: 'from-teal-500 to-cyan-400',
  },
  {
    id: 'startup_impact_check',
    titleEn: 'Startup Impact Check',
    titleAr: 'فحص إقلاع النظام',
    subtextEn: 'Startup items analysis',
    subtextAr: 'تحليل برامج بدء التشغيل',
    iconName: 'Rocket',
    accentGradient: 'from-purple-500 to-indigo-500',
    targetWorkspace: 'startup',
  },
  {
    id: 'app_health_review',
    titleEn: 'App Health Review',
    titleAr: 'صحة البرامج والتطبيقات',
    subtextEn: 'Unused & problematic',
    subtextAr: 'التطبيقات غير المستعملة',
    iconName: 'Grid',
    accentGradient: 'from-blue-600 to-cyan-500',
    targetWorkspace: 'applications',
  },
  {
    id: 'system_health_pulse',
    titleEn: 'System Health Pulse',
    titleAr: 'نبض تشخيص النظام',
    subtextEn: 'System diagnostics',
    subtextAr: 'تشخيص حي وحالة المكونات',
    iconName: 'Activity',
    accentGradient: 'from-cyan-400 to-emerald-400',
    targetWorkspace: 'system',
  },
  {
    id: 'smart_recommendations',
    titleEn: 'Smart Recommendations',
    titleAr: 'توصيات محسوبة محليًا',
    subtextEn: 'Derived from measured signals',
    subtextAr: 'مستمدة من إشارات مقيسة',
    iconName: 'Lightbulb',
    accentGradient: 'from-amber-400 to-orange-500',
  },
];

export type ScanServiceState = 'measured' | 'partial' | 'unavailable';

export interface ScanServiceStatus {
  state: ScanServiceState;
  reasonEn: string;
  reasonAr: string;
}

const UNAVAILABLE: ScanServiceStatus = {
  state: 'unavailable',
  reasonEn: 'This analysis has no measured source in the Gemini build yet.',
  reasonAr: 'هذا التحليل لا يملك مصدرًا مقيسًا في نسخة Gemini بعد.',
};

/**
 * Resolves the honest availability of every scan service for the current
 * snapshot. A service without a measured source is explicitly unavailable
 * instead of showing a remembered number.
 */
export function resolveServiceStatuses(snapshot: ScanSnapshot | null): Record<string, ScanServiceStatus> {
  const statuses: Record<string, ScanServiceStatus> = {
    quick_scan: UNAVAILABLE,
    deep_scan: UNAVAILABLE,
    duplicate_finder: UNAVAILABLE,
    large_files_review: UNAVAILABLE,
    junk_cleaner: UNAVAILABLE,
    privacy_trace_check: UNAVAILABLE,
    startup_impact_check: UNAVAILABLE,
    app_health_review: UNAVAILABLE,
    system_health_pulse: UNAVAILABLE,
    smart_recommendations: UNAVAILABLE,
  };

  if (!snapshot) {
    statuses.quick_scan = {
      state: 'unavailable',
      reasonEn: 'No scan has been measured in this session yet.',
      reasonAr: 'لم يتم قياس أي فحص في هذه الجلسة بعد.',
    };
    return statuses;
  }

  const { findings, coverage } = snapshot;
  const partialReason = {
    reasonEn: 'Measured with a bounded scope; some folders were skipped.',
    reasonAr: 'مقيس ضمن نطاق محدود؛ تم تخطي بعض المجلدات.',
  };

  statuses.quick_scan = {
    state: coverage === 'full' ? 'measured' : 'partial',
    reasonEn:
      coverage === 'full'
        ? 'Every measurable scope was measured on this machine.'
        : partialReason.reasonEn,
    reasonAr:
      coverage === 'full'
        ? 'تم قياس كل نطاق قابل للقياس على هذا الجهاز.'
        : partialReason.reasonAr,
  };

  statuses.deep_scan = {
    state: 'partial',
    reasonEn: 'The engine is bounded by design (file, depth and byte budgets); it never claims an exhaustive sweep.',
    reasonAr: 'المحرك محدود بالتصميم (حدود للملفات والعمق والبايتات) ولا يدّعي مسحًا شاملًا.',
  };

  statuses.duplicate_finder =
    findings.duplicates.status === 'measured'
      ? {
          state: findings.duplicates.budgetReached ? 'partial' : 'measured',
          reasonEn: findings.duplicates.budgetReached
            ? 'SHA-256 verification reached its bounded budget, so the result is partial.'
            : 'Exact duplicates were verified with SHA-256.',
          reasonAr: findings.duplicates.budgetReached
            ? 'التحقق بـ SHA-256 بلغ الحد الأقصى، لذا النتيجة جزئية.'
            : 'تم التحقق من التطابقات الكاملة عبر SHA-256.',
        }
      : UNAVAILABLE;

  statuses.large_files_review =
    findings.largeFiles.status === 'measured'
      ? {
          state: 'measured',
          reasonEn: 'Large files were measured in the scanned scopes.',
          reasonAr: 'تم قياس الملفات الكبيرة في النطاقات المفحوصة.',
        }
      : UNAVAILABLE;

  statuses.junk_cleaner =
    findings.temp.status === 'measured' || findings.temp.status === 'partial'
      ? {
          state: findings.temp.status === 'partial' ? 'partial' : 'measured',
          reasonEn: 'The temporary-folder footprint was measured. No cleanup was executed.',
          reasonAr: 'تم قياس بصمة المجلدات المؤقتة. لم يتم تنفيذ أي تنظيف.',
        }
      : UNAVAILABLE;

  statuses.privacy_trace_check =
    findings.privacy.status === 'measured'
      ? {
          state: 'measured',
          reasonEn: 'Sensitive file names were reviewed; file contents were not read.',
          reasonAr: 'تمت مراجعة أسماء الملفات الحساسة دون قراءة المحتوى.',
        }
      : UNAVAILABLE;

  statuses.system_health_pulse =
    findings.health.status === 'measured'
      ? {
          state: 'measured',
          reasonEn: 'The health score is computed in the main process from measured signals.',
          reasonAr: 'يتم حساب مؤشر الصحة في العملية الرئيسية من إشارات مقيسة.',
        }
      : UNAVAILABLE;

  statuses.smart_recommendations = {
    state: 'measured',
    reasonEn: 'Recommendations are derived locally from the measured signals of this scan.',
    reasonAr: 'التوصيات مستمدة محليًا من إشارات هذا الفحص المقيسة.',
  };

  return statuses;
}

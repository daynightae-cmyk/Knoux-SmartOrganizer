/**
 * Home dashboard copy.
 *
 * The approved 2026-10-30 Home frame introduced dashboard modules that the
 * previous Home did not name: quick access, findings, insights, storage and
 * automation overviews. Every new string lives behind the `home.dash.` prefix so
 * it cannot collide with the existing home keys or the service dictionaries.
 */
export const homeCopy: Record<string, { ar: string; en: string }> = {
  'home.dash.searchPlaceholder': {
    ar: 'ابحث في الأدوات والصفحات والعمليات…',
    en: 'Search tools, pages, and operations…'
  },
  'home.dash.welcomeLead': { ar: 'مرحبًا بك في', en: 'Welcome to' },
  'home.dash.heroLead': {
    ar: 'منظّمك الذكي لنظام Windows — أنظف، أسرع، وأكثر أمانًا، وكل شيء محلي على جهازك.',
    en: 'Your intelligent system organizer for a cleaner, faster, and more secure Windows experience.'
  },
  'home.dash.startQuickScan': { ar: 'ابدأ فحصًا سريعًا', en: 'Start a Quick Scan' },
  'home.dash.exploreTools': { ar: 'استكشف الأدوات', en: 'Explore tools' },
  'home.dash.smartTools': { ar: 'أدوات ذكية', en: 'Smart tools' },
  'home.dash.totalFindings': { ar: 'نتائج مسجلة', en: 'Recorded findings' },
  'home.dash.findingsShort': { ar: 'النتائج', en: 'Findings' },
  'home.dash.automations': { ar: 'مهام مؤتمتة', en: 'Automations' },
  'home.dash.systemStatus': { ar: 'حالة النظام', en: 'System status' },
  'home.dash.statusShort': { ar: 'الحالة', en: 'Status' },

  'home.dash.health.good': { ar: 'مستقر', en: 'Healthy' },
  'home.dash.health.warn': { ar: 'انتبه', en: 'Watch' },
  'home.dash.health.critical': { ar: 'منخفضة', en: 'Low disk' },
  'home.dash.health.loading': { ar: 'جارٍ القراءة', en: 'Reading' },
  'home.dash.health.goodHint': {
    ar: 'القرص والذاكرة داخل الحدود المحلية المقاسة.',
    en: 'Disk and memory are within the measured local thresholds.'
  },
  'home.dash.health.warnHint': {
    ar: 'أحد الموردين يقترب من الحد — راجع التخزين قبل أي عملية كبيرة.',
    en: 'One resource is nearing its threshold — review storage before a large operation.'
  },
  'home.dash.health.criticalHint': {
    ar: 'المساحة الحرة منخفضة. راجع التخزين قبل أي عملية كبيرة.',
    en: 'Free space is low. Review storage before a large operation.'
  },
  'home.dash.health.loadingHint': {
    ar: 'تُقرأ القيم من Windows على هذا الجهاز.',
    en: 'Reading local Windows measurements on this device.'
  },
  'home.dash.measuredHere': { ar: 'مقاس على هذا الجهاز', en: 'Measured on this device' },
  'home.dash.driveUsed': { ar: 'مساحة القرص المستخدمة', en: 'Drive used' },

  'home.dash.quickAccess': { ar: 'أدوات الوصول السريع', en: 'Quick access tools' },
  'home.dash.quickAccessHint': {
    ar: 'الأدوات الأساسية للحفاظ على نظافة النظام وسرعته وأمانه.',
    en: 'Essential tools to keep your system clean, fast, and secure.'
  },
  'home.dash.customize': { ar: 'تخصيص', en: 'Customize' },
  'home.dash.open': { ar: 'فتح', en: 'Open' },

  'home.dash.recentFindings': { ar: 'أحدث النتائج', en: 'Recent findings' },
  'home.dash.recentFindingsHint': {
    ar: 'عمليات حقيقية محفوظة محليًا.',
    en: 'Real operations stored locally.'
  },
  'home.dash.automationOverview': { ar: 'نظرة الأتمتة', en: 'Automation overview' },
  'home.dash.automationHint': {
    ar: 'مهام محلية مجدولة عبر Task Scheduler.',
    en: 'Local schedules through Task Scheduler.'
  },
  'home.dash.systemInsights': { ar: 'رؤى النظام', en: 'System insights' },
  'home.dash.insightsHint': {
    ar: 'قراءات مباشرة من Windows، بلا افتراضات.',
    en: 'Direct Windows readings, not assumptions.'
  },
  'home.dash.active': { ar: 'نشطة', en: 'Active' },
  'home.dash.paused': { ar: 'متوقفة', en: 'Paused' },
  'home.dash.total': { ar: 'الإجمالي', en: 'Total' },
  'home.dash.lastRun': { ar: 'آخر تشغيل', en: 'Last run' },
  'home.dash.nextScheduled': { ar: 'الجدولة القادمة', en: 'Next scheduled' },
  'home.dash.none': { ar: 'لا شيء بعد', en: 'None yet' },
  'home.dash.createAutomation': { ar: 'إنشاء أتمتة', en: 'Create automation' },
  'home.dash.viewAutomations': { ar: 'عرض الأتمتة', en: 'View automations' },

  'home.dash.storageOverview': { ar: 'نظرة التخزين', en: 'Storage overview' },
  'home.dash.free': { ar: 'حرة', en: 'Free' },
  'home.dash.used': { ar: 'مستخدمة', en: 'Used' },
  'home.dash.ofTotal': { ar: 'من', en: 'of' },
  'home.dash.recentActivity': { ar: 'آخر النشاط', en: 'Recent activity' },
  'home.dash.noActivity': { ar: 'لا نشاط محفوظ بعد.', en: 'No recorded activity yet.' },
  'home.dash.openStorage': { ar: 'فتح التخزين', en: 'Open storage' },
  'home.dash.openSystem': { ar: 'فتح صفحة النظام', en: 'Open System page' },
  'home.dash.openAutomation': { ar: 'فتح الأتمتة', en: 'Open Automation' },

  'home.dash.stable': { ar: 'مستقر', en: 'Stable' },
  'home.dash.high': { ar: 'مرتفع', en: 'High' },
  'home.dash.low': { ar: 'منخفض', en: 'Low' },
  'home.dash.live': { ar: 'مباشر', en: 'Live' },
  'home.dash.ready': { ar: 'متاح', en: 'Ready' },
  'home.dash.empty': { ar: 'لا يوجد', en: 'None' },
  'home.dash.items': { ar: 'عناصر', en: 'items' },

  'home.dash.everyDay': { ar: 'كل يوم', en: 'Every day' },
  'home.dash.weeklyOn': { ar: 'أسبوعيًا يوم', en: 'Weekly on' },
  'home.dash.monthlyOn': { ar: 'شهريًا يوم', en: 'Monthly on' },
  'home.dash.atStartup': { ar: 'عند بدء Windows', en: 'At Windows startup' }
};

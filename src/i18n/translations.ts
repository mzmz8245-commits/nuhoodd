import type {
  Language,
  ModuleId,
  NotificationCategory,
  ScheduledNotificationCategory,
} from '../types/nuhood';

export interface TranslationBundle {
  brandName: string;
  nav: Record<ModuleId, string>;
  header: {
    langSwitch: string;
    themeDark: string;
    themeLight: string;
    soundOn: string;
    soundMuted: string;
  };
  common: {
    add: string;
    save: string;
    cancel: string;
    delete: string;
    today: string;
    emptyTitle: string;
    emptyAction: string;
    completed: string;
    days: string;
    dayUnit: string;
    hours: string;
    minutes: string;
    cups: string;
    kg: string;
  };
  overview: {
    title: string;
    subtitle: string;
    dailyScore: string;
    prayersCompleted: string;
    focusMinutes: string;
    habitsCompleted: string;
    chartTitle: string;
    chartSubtitle: string;
    chartEmpty: string;
    summaryTitle: string;
    summaryWorship: string;
    summaryStudy: string;
    summaryFitness: string;
    summaryProjects: string;
    streakLabel: string;
    tooltipScore: string;
    tooltipPrayers: string;
    tooltipHabits: string;
    tooltipWorkouts: string;
  };
  worship: {
    title: string;
    subtitle: string;
    streak: string;
    prayersTitle: string;
    athkarTitle: string;
    morningAthkar: string;
    eveningAthkar: string;
    addDhikr: string;
    dhikrPlaceholder: string;
    periodMorning: string;
    periodEvening: string;
    emptyCustomAthkar: string;
    prayers: {
      fajr: string;
      dhuhr: string;
      asr: string;
      maghrib: string;
      isha: string;
    };
  };
  academics: {
    title: string;
    subtitle: string;
    timerTitle: string;
    focusMode: string;
    breakMode: string;
    startTimer: string;
    pauseTimer: string;
    resetTimer: string;
    sessionsLogged: string;
    tracksTitle: string;
    qudurat: string;
    tahsili: string;
    tasksTitle: string;
    addTask: string;
    taskPlaceholder: string;
    subjectQudurat: string;
    subjectTahsili: string;
    subjectGeneral: string;
    emptyTasks: string;
    emptyTasksHint: string;
  };
  fitness: {
    title: string;
    subtitle: string;
    splitTitle: string;
    splitCycle: string;
    resetCycleStart: string;
    phases: {
      push: string;
      pull: string;
      legs: string;
      rest: string;
    };
    logWorkout: string;
    exerciseLabel: string;
    exercisePlaceholder: string;
    setsLabel: string;
    repsLabel: string;
    weightLabel: string;
    emptyWorkouts: string;
    emptyWorkoutsHint: string;
    bodyWeightTitle: string;
    logWeight: string;
    weightInputPlaceholder: string;
    emptyWeights: string;
  };
  habits: {
    title: string;
    subtitle: string;
    addHabit: string;
    habitPlaceholder: string;
    targetPlaceholder: string;
    unitPlaceholder: string;
    emptyHabits: string;
    emptyHabitsHint: string;
    waterTitle: string;
    sleepTitle: string;
    sleepHoursLabel: string;
    logSleep: string;
  };
  projects: {
    title: string;
    subtitle: string;
    addProject: string;
    titlePlaceholder: string;
    descPlaceholder: string;
    priorityLabel: string;
    priorities: {
      high: string;
      medium: string;
      low: string;
    };
    columns: {
      todo: string;
      'in-progress': string;
      done: string;
    };
    emptyColumn: string;
    moveForward: string;
    moveBack: string;
  };
  aiCoach: {
    title: string;
    subtitle: string;
    contextBanner: string;
    inputPlaceholder: string;
    send: string;
    thinking: string;
    clearChat: string;
    emptyTitle: string;
    emptyHint: string;
    suggestions: string[];
  };
  feedback: {
    title: string;
    subtitle: string;
    formTitle: string;
    titleLabel: string;
    titlePlaceholder: string;
    detailsLabel: string;
    detailsPlaceholder: string;
    categoryLabel: string;
    categories: {
      bug: string;
      feature: string;
      ui: string;
      performance: string;
    };
    submit: string;
    timelineTitle: string;
    emptyTimeline: string;
    emptyTimelineHint: string;
    advanceStage: string;
    chatTitle: string;
    chatPlaceholder: string;
    sendMessage: string;
    userLabel: string;
    aiLabel: string;
    systemLabel: string;
    autoReply: string;
    notificationTitle: string;
    notificationAiReply: string;
    notificationCompleted: string;
    dismissNotification: string;
    dismissAllNotifications: string;
    statuses: {
      Pending: string;
      'AI Building': string;
      Testing: string;
      Deployed: string;
    };
  };
  settings: {
    title: string;
    subtitle: string;
    appPreferences: string;
    language: string;
    theme: string;
    sound: string;
    notifications: string;
    internalNotifications: string;
    deviceNotifications: string;
    notificationSound: string;
    categoryHeading: string;
    scheduleHeading: string;
    categoryLabels: Record<NotificationCategory, string>;
    scheduleLabels: Record<ScheduledNotificationCategory, string>;
    browserPermission: string;
    enableSystemNotifications: string;
    requestingPermission: string;
    configuringExternal: string;
    statusEnabled: string;
    statusDenied: string;
    statusUnsupported: string;
    statusNotConfigured: string;
    statusStorageUnavailable: string;
    statusError: string;
    internalNotice: string;
    iosHomeScreenHint: string;
    notificationCenter: string;
    noNotifications: string;
    dismissNotification: string;
    dismissAll: string;
    aiSection: string;
    aiKeyLabel: string;
    aiKeyPlaceholder: string;
    saveAiKey: string;
    aiKeySaved: string;
    aiKeyHint: string;
    localScheduleHint: string;
    scheduleSyncing: string;
    schedulePendingCount: (count: number) => string;
    scheduleTimeUnavailable: string;
    scheduleRepeatsDaily: string;
    scheduleConfirmationError: (confirmed: number, requested: number, actual: number) => string;
    scheduleUnsupported: string;
  };
}

export const translations: Record<Language, TranslationBundle> = {
  ar: {
    brandName: 'نُهوض',
    nav: {
      overview: 'الرئيسية',
      worship: 'العبادات',
      academics: 'الدراسة',
      fitness: 'النادي',
      habits: 'العادات',
      projects: 'المشاريع',
      'ai-coach': 'المساعد الذكي',
      feedback: 'البلاغات والتطوير',
      settings: 'الإعدادات',
    },
    header: {
      langSwitch: 'EN',
      themeDark: 'الوضع الليلي',
      themeLight: 'الوضع النهاري',
      soundOn: 'تشغيل الصوت',
      soundMuted: 'كتم الصوت',
    },
    common: {
      add: 'إضافة',
      save: 'حفظ',
      cancel: 'إلغاء',
      delete: 'حذف',
      today: 'اليوم',
      emptyTitle: 'لا توجد بيانات مسجلة بعد',
      emptyAction: 'ابدأ التسجيل الآن',
      completed: 'مكتمل',
      days: 'أيام',
      dayUnit: 'يوم',
      hours: 'ساعات',
      minutes: 'دقيقة',
      cups: 'أكواب',
      kg: 'كجم',
    },
    overview: {
      title: 'النظرة العامة',
      subtitle: 'مؤشرات الإنجاز والانضباط اليومي عبر جميع المسارات',
      dailyScore: 'معدل الإنجاز اليومي',
      prayersCompleted: 'الصلوات المؤداة',
      focusMinutes: 'دقائق التركيز',
      habitsCompleted: 'العادات المنجزة',
      chartTitle: 'منحنى الأداء الأسبوعي',
      chartSubtitle: 'تحليل تراكمي للالتزام خلال الأيام السبعة الأخيرة',
      chartEmpty: 'سجّل أول نشاط في أي قسم ليبدأ المنحنى بالظهور بدقة',
      summaryTitle: 'ملخص اليوم',
      summaryWorship: 'العبادات والورد',
      summaryStudy: 'المهام الدراسية',
      summaryFitness: 'التمارين المسجلة',
      summaryProjects: 'مشاريع قيد الإنجاز',
      streakLabel: 'سلسلة الالتزام بالصلوات',
      tooltipScore: 'النتيجة',
      tooltipPrayers: 'الصلوات',
      tooltipHabits: 'العادات',
      tooltipWorkouts: 'التمارين',
    },
    worship: {
      title: 'العبادات',
      subtitle: 'متابعة الصلوات الخمس والأذكار اليومية بثبات وخشوع',
      streak: 'سلسلة الإتمام',
      prayersTitle: 'الصلوات المفروضة',
      athkarTitle: 'الأذكار اليومية',
      morningAthkar: 'أذكار الصباح',
      eveningAthkar: 'أذكار المساء',
      addDhikr: 'إضافة ورد خاص',
      dhikrPlaceholder: 'اكتب الذكر أو الورد اليومي...',
      periodMorning: 'الصباح',
      periodEvening: 'المساء',
      emptyCustomAthkar: 'لا توجد أوراد مضافة بعد. يمكنك إضافة ورد خاص بك.',
      prayers: {
        fajr: 'الفجر',
        dhuhr: 'الظهر',
        asr: 'العصر',
        maghrib: 'المغرب',
        isha: 'العشاء',
      },
    },
    academics: {
      title: 'الدراسة',
      subtitle: 'مؤقت التركيز العميق وتقدم القدرات والتحصيلي',
      timerTitle: 'مؤقت بومودورو',
      focusMode: 'جلسة تركيز',
      breakMode: 'استراحة قصيرة',
      startTimer: 'بدء الجلسة',
      pauseTimer: 'إيقاف مؤقت',
      resetTimer: 'إعادة ضبط',
      sessionsLogged: 'الجلسات المكتملة',
      tracksTitle: 'مسارات الاختبارات',
      qudurat: 'القدرات العامة',
      tahsili: 'الاختبار التحصيلي',
      tasksTitle: 'قائمة المهام الدراسية',
      addTask: 'إضافة مهمة',
      taskPlaceholder: 'عنوان الدرس أو التدريب...',
      subjectQudurat: 'قدرات',
      subjectTahsili: 'تحصيلي',
      subjectGeneral: 'عام',
      emptyTasks: 'لا توجد مهام دراسية مضافة حتى الآن',
      emptyTasksHint: 'أضف أول مهمة دراسية لتنظيم جلسات المذاكرة.',
    },
    fitness: {
      title: 'النادي',
      subtitle: 'نظام 3 أيام تمرين ويوم راحة مع تتبع الأوزان والوزن الشخصي',
      splitTitle: 'الجدول الدوري (3 أيام تمرين / 1 راحة)',
      splitCycle: 'اليوم الحالي في الدورة',
      resetCycleStart: 'تعيين اليوم كبداية الدورة',
      phases: {
        push: 'يوم الدفع (Push)',
        pull: 'يوم السحب (Pull)',
        legs: 'يوم الأرجل (Legs)',
        rest: 'يوم الاستشفاء والراحة',
      },
      logWorkout: 'تسجيل تمرين',
      exerciseLabel: 'اسم التمرين',
      exercisePlaceholder: 'مثال: بنش برس بار',
      setsLabel: 'المجموعات',
      repsLabel: 'التكرارات',
      weightLabel: 'الوزن (كجم)',
      emptyWorkouts: 'لم يتم تسجيل أي تمرين بعد',
      emptyWorkoutsHint: 'سجّل مجموعاتك وأوزانك لبناء سجل تطور القوة.',
      bodyWeightTitle: 'منحنى وزن الجسم',
      logWeight: 'تسجيل الوزن',
      weightInputPlaceholder: 'الوزن بالكيلوجرام',
      emptyWeights: 'سجّل قراءتين للوزن أو أكثر لعرض المنحنى البياني.',
    },
    habits: {
      title: 'العادات',
      subtitle: 'بناء العادات اليومية وتتبع الترطيب وساعات النوم',
      addHabit: 'إضافة عادة',
      habitPlaceholder: 'اسم العادة (مثال: قراءة ٢٠ صفحة)',
      targetPlaceholder: 'الهدف اليومي',
      unitPlaceholder: 'الوحدة (مثال: صفحة)',
      emptyHabits: 'لا توجد عادات مضافة بعد',
      emptyHabitsHint: 'ابدأ بإضافة عادة واحدة واضحة لتتبعها بحلقات الإنجاز.',
      waterTitle: 'شرب الماء اليومي',
      sleepTitle: 'سجل النوم',
      sleepHoursLabel: 'عدد ساعات النوم الليلة الماضية',
      logSleep: 'تحديث ساعات النوم',
    },
    projects: {
      title: 'المشاريع',
      subtitle: 'لوحة تدفق العمل والإنجاز عبر مراحل التنفيذ',
      addProject: 'مهمة مشروع جديدة',
      titlePlaceholder: 'اسم المهمة أو المبادرة...',
      descPlaceholder: 'تفاصيل مختصرة أو مخرجات مطلوبة...',
      priorityLabel: 'الأولوية',
      priorities: {
        high: 'عالية',
        medium: 'متوسطة',
        low: 'منخفضة',
      },
      columns: {
        todo: 'قيد الانتظار',
        'in-progress': 'قيد التنفيذ',
        done: 'مكتمل',
      },
      emptyColumn: 'لا توجد مهام في هذه المرحلة',
      moveForward: 'نقل للمرحلة التالية',
      moveBack: 'إرجاع للمرحلة السابقة',
    },
    aiCoach: {
      title: 'المساعد الذكي',
      subtitle: 'مستشار شخصي يقرأ بياناتك الفعلية ويقترح خطوات دقيقة',
      contextBanner: 'يتم تحليل بياناتك المباشرة من الصلوات، الدراسة، النادي، العادات، والمشاريع.',
      inputPlaceholder: 'اسأل المساعد عن يومك أو خطة التحسين القادمة...',
      send: 'إرسال',
      thinking: 'جاري تحليل مؤشراتك...',
      clearChat: 'مسح المحادثة',
      emptyTitle: 'المساعد الذكي جاهز لتحليل يومك',
      emptyHint: 'اطلب تقييماً لأدائك الحالي أو خطة متوازنة لبقية اليوم بناءً على ما سجلته.',
      suggestions: [
        'حلل إنجازي اليوم واقترح أولوية واحدة للتركيز',
        'كيف أوازن بين المذاكرة والتمرين اليوم؟',
        'اقترح خطة لرفع سلسلة التزامي بالصلوات والعادات',
      ],
    },
    feedback: {
      title: 'البلاغات والتطوير',
      subtitle: 'رفع المقترحات والأعطال ومتابعة مسار التطوير',
      formTitle: 'إرسال بلاغ أو طلب ميزة',
      titleLabel: 'العنوان',
      titlePlaceholder: 'ملخص الملاحظة أو الميزة المقترحة...',
      detailsLabel: 'التفاصيل',
      detailsPlaceholder: 'اشرح الحالة أو التحسين المطلوب...',
      categoryLabel: 'التصنيف',
      categories: {
        bug: 'عطل تقني',
        feature: 'ميزة جديدة',
        ui: 'تحسين واجهة',
        performance: 'الأداء',
      },
      submit: 'إرسال الطلب',
      timelineTitle: 'سجل التطوير والحالة',
      emptyTimeline: 'لا توجد طلبات مسجلة بعد',
      emptyTimelineHint: 'أي بلاغ أو مقترح تضيفه سيظهر هنا مع مسار التنفيذ.',
      advanceStage: 'تحديث المرحلة',
      chatTitle: 'محادثة البلاغ',
      chatPlaceholder: 'اكتب رسالة متابعة...',
      sendMessage: 'إرسال',
      userLabel: 'أنت',
      aiLabel: 'الذكاء الاصطناعي',
      systemLabel: 'النظام',
      autoReply: 'تم استلام رسالتك وإضافتها إلى متابعة هذا البلاغ.',
      notificationTitle: 'تحديث في البلاغات',
      notificationAiReply: 'لديك رد جديد على أحد البلاغات.',
      notificationCompleted: 'تم تحديث حالة أحد البلاغات.',
      dismissNotification: 'إخفاء الإشعار',
      dismissAllNotifications: 'إخفاء الكل',
      statuses: {
        Pending: 'قيد المراجعة',
        'AI Building': 'قيد التطوير بالذكاء الاصطناعي',
        Testing: 'الاختبار',
        Deployed: 'تم النشر',
      },
    },
    settings: {
      title: 'الإعدادات',
      subtitle: 'تحكّم في تفضيلات التطبيق والتنبيهات اليومية.',
      appPreferences: 'تفضيلات التطبيق',
      language: 'لغة التطبيق',
      theme: 'المظهر',
      sound: 'أصوات الواجهة',
      notifications: 'الإشعارات والتنبيهات',
      internalNotifications: 'التنبيهات داخل التطبيق',
      deviceNotifications: 'إشعارات المتصفح والجهاز',
      notificationSound: 'صوت التنبيه',
      categoryHeading: 'أنواع التنبيهات',
      scheduleHeading: 'مواعيد التذكير اليومية',
      categoryLabels: {
        worship: 'العبادات وتذكير العصر',
        academics: 'الدراسة',
        fitness: 'النادي والصحة',
        routine: 'الروتين والعادات',
        projects: 'المشاريع',
        motivation: 'رسائل تحفيزية',
        feedback: 'البلاغات والردود',
      },
      scheduleLabels: {
        worship: 'موعد تذكير العصر',
        academics: 'تذكير الدراسة',
        fitness: 'تذكير النادي',
        routine: 'تذكير الروتين',
        projects: 'تذكير المشاريع',
        motivation: 'الرسالة التحفيزية',
      },
      browserPermission: 'إشعارات الجهاز والمتصفح',
      enableSystemNotifications: 'طلب إذن الإشعارات',
      requestingPermission: 'جارٍ طلب الإذن...',
      configuringExternal: 'جارٍ إعداد الإشعارات الخارجية...',
      statusEnabled: 'إذن إشعارات الجهاز ممنوح؛ ويمكنك تشغيل أو إيقاف تسليمها من المفتاح أدناه.',
      statusDenied: 'إذن إشعارات الجهاز مرفوض؛ التنبيهات الداخلية ما زالت تعمل.',
      statusUnsupported:
        'الإشعارات الخارجية غير مدعومة في هذا الوضع؛ التنبيهات الداخلية ما زالت تعمل.',
      statusNotConfigured:
        'إشعارات الجهاز مسموحة، لكن Push الخارجي غير مُعد؛ التنبيهات الداخلية تعمل.',
      statusStorageUnavailable:
        'إشعارات الجهاز مسموحة، لكن تخزين اشتراك Push غير متاح؛ التنبيهات الداخلية تعمل.',
      statusError:
        'تعذر إعداد Push الخارجي؛ التنبيهات الداخلية ما زالت تعمل ويمكنك استخدام التطبيق.',
      internalNotice:
        'تعمل التنبيهات داخل التطبيق أثناء فتحه. ويمكن لتذكيرات iOS الأصلية الظهور بعد إغلاق التطبيق عند منح الإذن، أما تنبيهات الويب بعد الإغلاق فتحتاج إلى Push وخادم إرسال.',
      iosHomeScreenHint:
        'على iPhone، افتح التطبيق من أيقونته على الشاشة الرئيسية للسماح بإشعارات الويب عند دعم إصدار iOS لذلك.',
      notificationCenter: 'مركز الإشعارات',
      noNotifications: 'لا توجد تنبيهات حالياً.',
      dismissNotification: 'إخفاء التنبيه',
      dismissAll: 'مسح الكل',
      aiSection: 'مفتاح المساعد الذكي',
      aiKeyLabel: 'Gemini API key',
      aiKeyPlaceholder: 'أدخل مفتاح Gemini (اختياري)',
      saveAiKey: 'حفظ المفتاح على هذا الجهاز',
      aiKeySaved: 'تم حفظ المفتاح على هذا الجهاز.',
      aiKeyHint:
        'يُحفظ المفتاح محلياً في هذا المتصفح ولا يُزامن مع بيانات التطبيق. عند غيابه أو تعذّر الاتصال، تظهر رسالة بديلة متنوعة.',
      localScheduleHint:
        'تُرسل المواعيد حسب الساعة المحلية التي تختارها، ولا تمثل حساباً فلكياً دقيقاً لمواقيت الصلاة.',
      scheduleSyncing: 'جارٍ التحقق من الإشعارات المسجّلة في النظام...',
      schedulePendingCount: (count) => `الإشعارات المجدولة فعلياً في النظام: ${count}`,
      scheduleTimeUnavailable: 'الوقت غير متاح',
      scheduleRepeatsDaily: 'يتكرر يومياً',
      scheduleConfirmationError: (confirmed, requested, actual) =>
        `سجّل النظام ${actual} إشعاراً مجدولاً، وتم تأكيد ${confirmed} من أصل ${requested} تذكيرات مطلوبة.`,
      scheduleUnsupported: 'إضافة الإشعارات المحلية غير متاحة في نسخة التطبيق هذه.',
    },
  },
  en: {
    brandName: 'Nuhood',
    nav: {
      overview: 'Overview',
      worship: 'Worship',
      academics: 'Academics',
      fitness: 'Fitness',
      habits: 'Habits',
      projects: 'Projects',
      'ai-coach': 'AI Coach',
      feedback: 'Feedback & Dev',
      settings: 'Settings',
    },
    header: {
      langSwitch: 'عربي',
      themeDark: 'Dark mode',
      themeLight: 'Light mode',
      soundOn: 'Unmute sound',
      soundMuted: 'Mute sound',
    },
    common: {
      add: 'Add',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      today: 'Today',
      emptyTitle: 'No entries logged yet',
      emptyAction: 'Create your first entry',
      completed: 'Completed',
      days: 'days',
      dayUnit: 'day',
      hours: 'hrs',
      minutes: 'min',
      cups: 'cups',
      kg: 'kg',
    },
    overview: {
      title: 'Overview',
      subtitle: 'Live daily discipline and execution across every pillar',
      dailyScore: 'Daily Completion',
      prayersCompleted: 'Prayers Logged',
      focusMinutes: 'Focus Minutes',
      habitsCompleted: 'Habits Done',
      chartTitle: 'Weekly Momentum',
      chartSubtitle: 'Rolling 7-day execution trajectory from your real logs',
      chartEmpty: 'Log your first activity in any module to illuminate your weekly curve',
      summaryTitle: 'Daily Summary',
      summaryWorship: 'Worship & Athkar',
      summaryStudy: 'Academic Tasks',
      summaryFitness: 'Workouts Logged',
      summaryProjects: 'Active Projects',
      streakLabel: '5-Prayer Streak',
      tooltipScore: 'Score',
      tooltipPrayers: 'Prayers',
      tooltipHabits: 'Habits',
      tooltipWorkouts: 'Workouts',
    },
    worship: {
      title: 'Worship',
      subtitle: 'Daily five prayers consistency and Morning & Evening Athkar',
      streak: 'Prayer Streak',
      prayersTitle: 'Daily Prayers',
      athkarTitle: 'Daily Athkar',
      morningAthkar: 'Morning Athkar',
      eveningAthkar: 'Evening Athkar',
      addDhikr: 'Add Custom Dhikr',
      dhikrPlaceholder: 'Enter custom dhikr or wird...',
      periodMorning: 'Morning',
      periodEvening: 'Evening',
      emptyCustomAthkar: 'No custom wird added yet. Add a personal reminder above.',
      prayers: {
        fajr: 'Fajr',
        dhuhr: 'Dhuhr',
        asr: 'Asr',
        maghrib: 'Maghrib',
        isha: 'Isha',
      },
    },
    academics: {
      title: 'Academics',
      subtitle: 'Deep focus Pomodoro timer, Qudurat & Tahsili mastery',
      timerTitle: 'Focus Timer',
      focusMode: 'Deep Focus',
      breakMode: 'Short Break',
      startTimer: 'Start Session',
      pauseTimer: 'Pause',
      resetTimer: 'Reset',
      sessionsLogged: 'Sessions Completed',
      tracksTitle: 'Exam Readiness',
      qudurat: 'Qudurat',
      tahsili: 'Tahsili',
      tasksTitle: 'Study Queue',
      addTask: 'Add Study Task',
      taskPlaceholder: 'Topic, chapter, or practice set...',
      subjectQudurat: 'Qudurat',
      subjectTahsili: 'Tahsili',
      subjectGeneral: 'General',
      emptyTasks: 'Your study queue is empty',
      emptyTasksHint: 'Add your first study task to start tracking focused preparation.',
    },
    fitness: {
      title: 'Fitness',
      subtitle: '3-days-on / 1-day-off split tracker with progressive overload & weight trend',
      splitTitle: 'Active Split Cycle (3 On / 1 Off)',
      splitCycle: 'Today in Cycle',
      resetCycleStart: 'Start Cycle Today',
      phases: {
        push: 'Push Day',
        pull: 'Pull Day',
        legs: 'Legs Day',
        rest: 'Recovery & Rest Day',
      },
      logWorkout: 'Log Exercise',
      exerciseLabel: 'Exercise',
      exercisePlaceholder: 'e.g., Incline Dumbbell Press',
      setsLabel: 'Sets',
      repsLabel: 'Reps',
      weightLabel: 'Weight (kg)',
      emptyWorkouts: 'No workouts logged yet',
      emptyWorkoutsHint: 'Record your sets, reps, and load to build your training log.',
      bodyWeightTitle: 'Body Weight Trend',
      logWeight: 'Log Weight',
      weightInputPlaceholder: 'Weight in kg',
      emptyWeights: 'Log at least two weight entries to render the trend curve.',
    },
    habits: {
      title: 'Habits',
      subtitle: 'Circular daily habit rings, hydration, and sleep tracking',
      addHabit: 'Add Habit',
      habitPlaceholder: 'Habit title (e.g., Read 20 pages)',
      targetPlaceholder: 'Daily target',
      unitPlaceholder: 'Unit (e.g., pages)',
      emptyHabits: 'No habits configured yet',
      emptyHabitsHint: 'Create a focused daily habit to track completion with progress rings.',
      waterTitle: 'Hydration Intake',
      sleepTitle: 'Sleep Duration',
      sleepHoursLabel: 'Hours slept last night',
      logSleep: 'Save Sleep',
    },
    projects: {
      title: 'Projects',
      subtitle: 'Structured Kanban execution pipeline from backlog to completion',
      addProject: 'New Project Task',
      titlePlaceholder: 'Initiative or deliverable title...',
      descPlaceholder: 'Brief scope or next milestone...',
      priorityLabel: 'Priority',
      priorities: {
        high: 'High',
        medium: 'Medium',
        low: 'Low',
      },
      columns: {
        todo: 'To Do',
        'in-progress': 'In Progress',
        done: 'Done',
      },
      emptyColumn: 'No cards in this stage',
      moveForward: 'Move forward',
      moveBack: 'Move back',
    },
    aiCoach: {
      title: 'AI Coach',
      subtitle: 'Context-aware Gemini strategist reading your real logged metrics',
      contextBanner: 'Analyzing live metrics across Worship, Academics, Fitness, Habits, and Projects.',
      inputPlaceholder: 'Ask your coach about today’s priorities or adjustments...',
      send: 'Send',
      thinking: 'Analyzing your metrics...',
      clearChat: 'Clear Chat',
      emptyTitle: 'Your Executive AI Coach is Ready',
      emptyHint: 'Ask for an honest audit of your logged day or a realistic plan for the next few hours.',
      suggestions: [
        'Audit my current day and give me one high-leverage priority',
        'How should I balance study focus and training today?',
        'Suggest a concrete habit to lift my weekly consistency',
      ],
    },
    feedback: {
      title: 'Feedback & AI Dev',
      subtitle: 'Submit bug reports or feature proposals with live delivery timeline',
      formTitle: 'Submit Request',
      titleLabel: 'Title',
      titlePlaceholder: 'Concise issue or enhancement title...',
      detailsLabel: 'Details',
      detailsPlaceholder: 'Describe expected behavior or improvement...',
      categoryLabel: 'Category',
      categories: {
        bug: 'Bug',
        feature: 'Feature',
        ui: 'UI Polish',
        performance: 'Performance',
      },
      submit: 'Submit Request',
      timelineTitle: 'Development Timeline',
      emptyTimeline: 'No feedback items submitted yet',
      emptyTimelineHint: 'Requests submitted here enter the Pending → AI Building → Testing → Deployed pipeline.',
      advanceStage: 'Advance Stage',
      chatTitle: 'Report conversation',
      chatPlaceholder: 'Write a follow-up message...',
      sendMessage: 'Send',
      userLabel: 'You',
      aiLabel: 'AI',
      systemLabel: 'System',
      autoReply: 'Your message has been received and added to this report.',
      notificationTitle: 'Feedback update',
      notificationAiReply: 'A new reply is available on one of your reports.',
      notificationCompleted: 'One of your reports has been completed.',
      dismissNotification: 'Dismiss notification',
      dismissAllNotifications: 'Dismiss all',
      statuses: {
        Pending: 'Pending',
        'AI Building': 'AI Building',
        Testing: 'Testing',
        Deployed: 'Deployed',
      },
    },
    settings: {
      title: 'Settings',
      subtitle: 'Control app preferences and daily reminders.',
      appPreferences: 'App preferences',
      language: 'App language',
      theme: 'Appearance',
      sound: 'Interface sounds',
      notifications: 'Notifications and reminders',
      internalNotifications: 'In-app notifications',
      deviceNotifications: 'Browser and device notifications',
      notificationSound: 'Notification sound',
      categoryHeading: 'Notification categories',
      scheduleHeading: 'Daily reminder times',
      categoryLabels: {
        worship: 'Worship and Asr reminder',
        academics: 'Study',
        fitness: 'Fitness',
        routine: 'Routine and habits',
        projects: 'Projects',
        motivation: 'Motivational messages',
        feedback: 'Feedback and replies',
      },
      scheduleLabels: {
        worship: 'Asr reminder time',
        academics: 'Study reminder',
        fitness: 'Fitness reminder',
        routine: 'Routine reminder',
        projects: 'Project reminder',
        motivation: 'Motivational message',
      },
      browserPermission: 'Device and browser notifications',
      enableSystemNotifications: 'Request notification permission',
      requestingPermission: 'Requesting permission...',
      configuringExternal: 'Setting up external notifications...',
      statusEnabled: 'Device notification permission is granted; control delivery with the switch below.',
      statusDenied: 'Device notification permission is denied; in-app alerts still work.',
      statusUnsupported:
        'External notifications are not supported in this mode; in-app alerts still work.',
      statusNotConfigured:
        'Device notifications are allowed, but external Push is not configured; in-app alerts work.',
      statusStorageUnavailable:
        'Device notifications are allowed, but Push subscription storage is unavailable; in-app alerts work.',
      statusError:
        'Could not configure external Push; in-app alerts remain available.',
      internalNotice:
        'In-app alerts work while the app is open. Native iOS reminders can appear while the app is closed after permission is granted; closed-web-app alerts require Push and a server sender.',
      iosHomeScreenHint:
        'On iPhone, open the app from its Home Screen icon to enable web notifications when supported by your iOS version.',
      notificationCenter: 'Notification center',
      noNotifications: 'No notifications yet.',
      dismissNotification: 'Dismiss notification',
      dismissAll: 'Clear all',
      aiSection: 'AI Coach key',
      aiKeyLabel: 'Gemini API key',
      aiKeyPlaceholder: 'Enter Gemini key (optional)',
      saveAiKey: 'Save key on this device',
      aiKeySaved: 'Key saved on this device.',
      aiKeyHint:
        'The key is stored locally in this browser and is not synced with app data. If it is missing or the request fails, a varied fallback message is used.',
      localScheduleHint:
        'Reminders use your selected local clock time and are not an astronomical prayer-time calculation.',
      scheduleSyncing: 'Checking reminders registered with the system...',
      schedulePendingCount: (count) => `Reminders currently scheduled by the system: ${count}`,
      scheduleTimeUnavailable: 'Time unavailable',
      scheduleRepeatsDaily: 'Repeats daily',
      scheduleConfirmationError: (confirmed, requested, actual) =>
        `The system currently lists ${actual} scheduled notification(s) and confirmed ${confirmed} of ${requested} requested reminders.`,
      scheduleUnsupported: 'Native local notifications are unavailable in this app build.',
    },
  },
};

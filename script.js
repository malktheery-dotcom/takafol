/* ==========================================================================
   منصة تكافل - المنطق البرمجي وإدارة الحالة (LocalStorage)
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'takafol_app_state_v1';

  // المحافظات والمديريات (تُحمّل من الملف المستقل yemen-locations.js)
  const YEMEN_LOCATIONS = (window.YEMEN_LOCATIONS && Object.keys(window.YEMEN_LOCATIONS).length > 0)
    ? window.YEMEN_LOCATIONS
    : {
        'حضرموت': ['المكلا', 'سيئون', 'تريم', 'الشحر', 'غيل باوزير'],
        'عدن': ['المنصورة', 'خور مكسر', 'صيرة (كريتر)', 'الشيخ عثمان', 'التواهي'],
        'أمانة العاصمة': ['السبعين', 'التحرير', 'معين', 'الوحدة']
      };

  const NEED_STATUSES = [
    'قيد المراجعة',
    'معتمد',
    'جارٍ التنسيق',
    'جارٍ توفير المساعدة',
    'اكتمل جزئيًا',
    'اكتملت الحاجة'
  ];

  // دالة مساعدة لحماية النصوص من XSS
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function todayStr() {
    return new Date().toISOString().split('T')[0];
  }

  function getFutureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  // البيانات التجريبية الافتراضية عند فتح التطبيق لأول مرة
  function createInitialData() {
    return {
      donations: [
        {
          id: 'don_demo_1',
          title: 'سلال غذائية أساسية (تجريبي)',
          type: 'طعام',
          description: 'سلال غذائية تحتوي على الأرز والدقيق والزيت والسكر، مغلفة وجاهزة للتسليم.',
          quantity: 6,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'حضرموت',
          district: 'المكلا',
          deliveryMethod: 'تسليم عبر متطوع تكافل',
          expiryDate: getFutureDate(14),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000 * 2
        },
        {
          id: 'don_demo_2',
          title: 'ملابس أطفال جديدة ومرتبة (تجريبي)',
          type: 'ملابس',
          description: 'مجموعة ملابس أطفال للأعمار من 4 إلى 10 سنوات، نظيفة ومغسولة ومرتبة.',
          quantity: 12,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'عدن',
          district: 'المنصورة',
          deliveryMethod: 'استلام من نقطة تجميع قريبة',
          expiryDate: getFutureDate(25),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000 * 3
        },
        {
          id: 'don_demo_3',
          title: 'بطانيات ومفارش شتوية (تجريبي)',
          type: 'أثاث',
          description: 'بطانيات دافئة بحالة ممتازة ومناسبة للأسر المحتاجة.',
          quantity: 8,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'صنعاء',
          district: 'السبعين',
          deliveryMethod: 'تسليم عبر متطوع تكافل',
          expiryDate: getFutureDate(30),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000
        },
        {
          id: 'don_demo_4',
          title: 'مروحة سقفية ومصابيح شحن (تجريبي)',
          type: 'أجهزة',
          description: 'أجهزة منزلية بحالة جيدة جدًا تعمل بكفاءة وتناسب الأسر في المناطق الحارة.',
          quantity: 3,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'حضرموت',
          district: 'سيئون',
          deliveryMethod: 'توصيل مباشر من المتبرع',
          expiryDate: getFutureDate(20),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 43200000
        },
        {
          id: 'don_demo_5',
          title: 'حقائب وقرطاسية مدرسية (تجريبي)',
          type: 'مستلزمات',
          description: 'حقائب مدرسية مع دفاتر وأقلام لطلاب المرحلة الأساسية.',
          quantity: 10,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'عدن',
          district: 'خور مكسر',
          deliveryMethod: 'استلام من نقطة تجميع قريبة',
          expiryDate: getFutureDate(18),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 21600000
        }
      ],
      needs: [
        {
          id: 'need_demo_1',
          title: 'سلال غذائية لأسر متعففة',
          type: 'طعام',
          description: 'حاجة عاجلة لسلال غذائية لأسر متعففة في المنطقة (بيان تجريبي).',
          quantity: 5,
          fulfilledQuantity: 2,
          governorate: 'حضرموت',
          district: 'المكلا',
          urgency: 'عاجل جدًا',
          status: 'اكتمل جزئيًا',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000 * 2
        },
        {
          id: 'need_demo_2',
          title: 'ملابس موسمية للأطفال',
          type: 'ملابس',
          description: 'ملابس موسمية لأطفال أسرة مكونة من 4 أفراد (بيان تجريبي).',
          quantity: 4,
          fulfilledQuantity: 1,
          governorate: 'عدن',
          district: 'المنصورة',
          urgency: 'عاجل',
          status: 'معتمد',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000
        },
        {
          id: 'need_demo_6',
          title: 'حاجة إلى 10 بطانيات شتوية',
          type: 'أثاث',
          description: 'توفير 10 بطانيات شتوية لأسر متعففة في المنطقة، يمكن لأكثر من متبرع المساهمة (بيان تجريبي).',
          quantity: 10,
          fulfilledQuantity: 4,
          governorate: 'صنعاء',
          district: 'السبعين',
          urgency: 'عاجل',
          status: 'اكتمل جزئيًا',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 50000000
        },
        {
          id: 'need_demo_3',
          title: 'مستلزمات وحقائب مدرسية',
          type: 'مستلزمات',
          description: 'توفير مستلزمات مدرسية لطلاب محتاجين بداية الفصل الدراسي (بيان تجريبي).',
          quantity: 6,
          fulfilledQuantity: 3,
          governorate: 'صنعاء',
          district: 'معين',
          urgency: 'متوسط',
          status: 'جارٍ توفير المساعدة',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 40000000
        },
        {
          id: 'need_demo_4',
          title: 'مروحة منزلية لكبار السن',
          type: 'أجهزة',
          description: 'جهاز تبريد أو مروحة منزلية لأسرة لديها كبار سن (بيان تجريبي).',
          quantity: 1,
          fulfilledQuantity: 0,
          governorate: 'حضرموت',
          district: 'سيئون',
          urgency: 'عاجل',
          status: 'معتمد',
          allowPartial: false,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 18000000
        },
        {
          id: 'need_demo_5',
          title: 'وجبات جافة ومواد تموينية',
          type: 'طعام',
          description: 'تم تأمين وجبات جافة ومواد تموينية لأسرة متعففة (بيان تجريبي مكتمل).',
          quantity: 3,
          fulfilledQuantity: 3,
          governorate: 'عدن',
          district: 'كريتر',
          urgency: 'عادي',
          status: 'اكتملت الحاجة',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000 * 5
        }
      ],
      volunteers: [
        {
          id: 'vol_demo_1',
          name: 'سالم الحضرمي (تجريبي)',
          region: 'حضرموت - المكلا',
          type: 'توصيل التبرعات',
          availability: 'مساءً',
          isUserCreated: false
        },
        {
          id: 'vol_demo_2',
          name: 'أمل العدني (تجريبي)',
          region: 'عدن - المنصورة',
          type: 'فرز وتجهيز',
          availability: 'عطلة نهاية الأسبوع',
          isUserCreated: false
        },
        {
          id: 'vol_demo_3',
          name: 'عبدالله الصنعاني (تجريبي)',
          region: 'صنعاء - السبعين',
          type: 'تنسيق ميداني',
          availability: 'مرن حسب الحاجة',
          isUserCreated: false
        }
      ],
      volunteerTasks: [
        {
          id: 'task_demo_1',
          title: 'توصيل 6 سلال غذائية في المكلا',
          region: 'حضرموت - المكلا',
          time: 'اليوم 4:00 عصرًا',
          neededCount: 3,
          joinedCount: 1,
          joinedByMe: false
        },
        {
          id: 'task_demo_2',
          title: 'فرز وتغليف ملابس الأطفال في المنصورة',
          region: 'عدن - المنصورة',
          time: 'السبت 10:00 صباحًا',
          neededCount: 4,
          joinedCount: 2,
          joinedByMe: false
        },
        {
          id: 'task_demo_3',
          title: 'توزيع البطانيات الشتوية في السبعين',
          region: 'صنعاء - السبعين',
          time: 'الأحد 5:00 مساءً',
          neededCount: 3,
          joinedCount: 1,
          joinedByMe: false
        }
      ]
    };
  }

  // تطبيع بيانات قديمة في LocalStorage لضمان التوافق
  function normalizeDonation(d) {
    return {
      reservedQuantity: 0,
      interestStatus: null,
      reservedByUser: 0,
      deliveryConfirmed: false,
      locationDetails: '',
      isUrgent: false,
      expiresAt: null,
      ...d,
      quantity: Math.max(1, Number(d.quantity) || 1),
      reservedQuantity: Math.max(0, Number(d.reservedQuantity) || 0),
      reservedByUser: Math.max(0, Number(d.reservedByUser) || 0),
      isUrgent: Boolean(d.isUrgent)
    };
  }

  function normalizeNeed(n) {
    return {
      title: n.title || n.type || 'احتياج',
      locationDetails: '',
      ...n,
      quantity: Math.max(1, Number(n.quantity) || 1),
      fulfilledQuantity: Math.max(0, Number(n.fulfilledQuantity) || 0)
    };
  }

  let state = loadState();

  const ROLE_LABELS = {
    user: 'مستخدم عادي',
    donor: 'متبرع',
    volunteer: 'متطوع',
    admin: 'مدير النظام'
  };

  const PERMISSION_DEFINITIONS = [
    {
      key: 'can_view_contribution_alerts',
      label: 'إمكانية الاطلاع على إشعارات المساهمات',
      description: 'استلام إشعارات طلبات المساهمة الفورية مع كامل بيانات صاحب الحاجة والقدرة على اعتمادها أو رفضها.'
    },
    {
      key: 'can_view_contact_messages',
      label: 'إشعارات تواصل معنا',
      description: 'استقبال إشعارات رسائل الزوار والأعضاء الواردة عبر نموذج تواصل معنا والرد عليها مباشرة.'
    },
    {
      key: 'can_link_donors_needs',
      label: 'ربط المتبرعين بأصحاب الاحتياج',
      description: 'الوصول إلى أداة الربط الذكي وإرسال بطاقات البيانات المنسقة للمتبرعين.'
    },
    {
      key: 'can_manage_needs',
      label: 'إدارة ومراجعة الاحتياجات',
      description: 'متابعة طلبات الاحتياجات ومراجعة حالاتها.'
    },
    {
      key: 'can_manage_donations',
      label: 'إدارة التبرعات',
      description: 'متابعة التبرعات المعروضة وحالات التسليم.'
    },
    {
      key: 'can_view_reports',
      label: 'الاطلاع على البلاغات',
      description: 'عرض البلاغات الإدارية ومتابعتها.'
    }
  ];

  const authState = {
    user: null,
    profile: null,
    recoveryMode: false,
    reports: []
  };

  function isAdmin() {
    return authState.profile?.role === 'admin';
  }

  function hasPermission(permKey) {
    if (isAdmin()) return true;
    return Boolean(authState.profile?.permissions?.[permKey] === true);
  }

  function requireAuth(actionMessage = 'يرجى تسجيل الدخول أولًا للمتابعة.') {
    if (authState.user) return true;
    showToast(actionMessage, 'error');
    navigateTo('account');
    return false;
  }

  function ensureCloudClient() {
    if (window.supabaseClient) return true;
    showToast('اتصال قاعدة البيانات غير متاح حاليًا. يرجى التحقق من الإعدادات والاتصال.', 'error');
    return false;
  }

  function sanitizeImageUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
    return '';
  }

  function formatCloudError(err, fallback = 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.') {
    if (!err) return fallback;
    const msg = String(err.message || err.error_description || err || '').trim();
    if (!msg) return fallback;
    const lower = msg.toLowerCase();
    if (lower.includes('invalid login credentials')) return 'بيانات الدخول (البريد/الجوال أو كلمة المرور) غير صحيحة.';
    if (lower.includes('email not confirmed')) return 'يرجى تأكيد بريدك الإلكتروني أولًا ثم تسجيل الدخول.';
    if (lower.includes('phone not confirmed')) return 'يرجى تأكيد رقم الجوال عبر رمز التحقق (OTP) أولًا.';
    if (lower.includes('user already registered') || lower.includes('phone_exists')) return 'هذا الحساب أو رقم الجوال مسجل مسبقًا.';
    if (lower.includes('idx_profiles_unique_phone') || (lower.includes('duplicate key') && lower.includes('phone'))) {
      return 'رقم الجوال هذا مستخدم بالفعل في حساب آخر.';
    }
    if (lower.includes('unsupported phone provider') || lower.includes('sms') || lower.includes('phone_provider')) {
      return 'ميزة رسائل SMS غير مفعّلة في إعدادات Supabase Auth حاليًا. يرجى تفعيل مزود SMS من لوحة Supabase أو استخدام البريد الإلكتروني.';
    }
    if (lower.includes('otp') && lower.includes('expired')) return 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد.';
    if (lower.includes('token') && lower.includes('invalid')) return 'رمز التحقق غير صحيح.';
    if (lower.includes('password should be at least')) return 'كلمة المرور يجب أن لا تقل عن 6 أحرف.';
    if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
      return 'تعذر الاتصال بالخادم، تحقق من اتصالك بالإنترنت.';
    }
    if (lower.includes('jwt expired') || lower.includes('session_not_found')) {
      return 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى.';
    }
    return msg;
  }

  async function withButtonLoading(btn, fn) {
    if (!btn) return fn();
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      return await fn();
    } finally {
      btn.disabled = false;
    }
  }

  let lastCloudErrorAt = 0;
  function notifyCloudError(message = 'تعذر الاتصال بقاعدة البيانات، تحقق من اتصالك بالإنترنت.') {
    const now = Date.now();
    if (now - lastCloudErrorAt > 4500) {
      lastCloudErrorAt = now;
      showToast(message, 'error');
    }
  }

  const cloudMeta = {
    isLoading: Boolean(window.supabaseClient),
    hasLoadedOnce: false,
    lastLoadedAt: 0,
    inFlightPromise: null
  };

  function updateCloudModeUI() {
    const isCloud = Boolean(window.supabaseClient);
    const demoPill = document.getElementById('home-demo-pill');
    const demoBannerText = document.getElementById('home-demo-banner-text');
    const resetBtn = document.getElementById('reset-demo-data-btn');
    const accDonHeading = document.getElementById('account-donations-heading');

    if (isCloud) {
      if (demoPill) demoPill.hidden = true;
      if (demoBannerText) {
        demoBannerText.innerHTML =
          'تنويه: جميع الطلبات تُعرض <strong>بخصوصية وكرامة تامة</strong> دون إظهار أي أسماء أو أرقام هواتف أو عناوين دقيقة للمحتاجين.';
      }
      if (resetBtn) resetBtn.textContent = 'تحديث البيانات';
      if (accDonHeading) accDonHeading.textContent = 'تبرعاتي';
    }
  }

  const PUBLIC_DONATION_COLUMNS =
    'id, donor_id, title, type, description, quantity, reserved_quantity, governorate, district, delivery_method, expiry_date, image_url, hidden, delivery_confirmed, created_at, updated_at, is_urgent, expires_at';
  const PUBLIC_NEED_COLUMNS =
    'id, title, type, description, quantity, fulfilled_quantity, governorate, district, urgency, status, allow_partial, image_url, hidden, created_at, updated_at, is_mine';
  const NEED_PUBLIC_RETURN_COLUMNS =
    'id, title, type, description, quantity, fulfilled_quantity, governorate, district, urgency, status, allow_partial, image_url, hidden, created_at, updated_at';
  const VOLUNTEER_COLUMNS =
    'id, user_id, display_name, region, volunteer_type, availability, created_at';
  const PROFILE_COLUMNS =
    'id, full_name, phone, governorate, district, role, created_at, updated_at';
  const PROFILE_COLUMNS_EXTENDED =
    'id, full_name, phone, phone_verified, governorate, district, role, account_status, permissions, created_at, updated_at';

  async function fetchAuthorizedLocation(rpcName, paramKey, recordId) {
    if (!window.supabaseClient || !authState.user || !recordId) return '';
    try {
      const { data, error } = await window.supabaseClient.rpc(rpcName, {
        [paramKey]: recordId
      });
      if (error) return '';
      return typeof data === 'string' ? data : '';
    } catch {
      return '';
    }
  }

  function fetchAuthorizedDonationLocation(donationId) {
    return fetchAuthorizedLocation('get_authorized_donation_location', 'p_donation_id', donationId);
  }

  function fetchAuthorizedNeedLocation(needId) {
    return fetchAuthorizedLocation('get_authorized_need_location', 'p_need_id', needId);
  }

  function mapDbDonation(row, userClaimsMap) {
    const claim = userClaimsMap.get(row.id) || null;
    const isOwner = Boolean(authState.user && row.donor_id === authState.user.id);
    return normalizeDonation({
      id: row.id,
      donorId: row.donor_id,
      title: row.title,
      type: row.type,
      description: row.description,
      quantity: row.quantity,
      reservedQuantity: row.reserved_quantity || 0,
      interestStatus: claim ? claim.status : null,
      reservedByUser: claim && claim.status === 'coordinating' ? claim.quantity_requested : 0,
      deliveryConfirmed: Boolean(row.delivery_confirmed) || (claim && claim.status === 'delivered'),
      governorate: row.governorate,
      district: row.district,
      locationDetails: row.location_details || '',
      deliveryMethod: row.delivery_method,
      expiryDate: row.expiry_date,
      isUrgent: Boolean(row.is_urgent),
      expiresAt: row.expires_at || null,
      image: row.image_url || '',
      hidden: Boolean(row.hidden),
      isUserCreated: isOwner,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now()
    });
  }

  function mapDbNeed(row) {
    return normalizeNeed({
      id: row.id,
      title: row.title,
      type: row.type,
      description: row.description,
      quantity: row.quantity,
      fulfilledQuantity: row.fulfilled_quantity || 0,
      governorate: row.governorate,
      district: row.district,
      locationDetails: row.location_details || '',
      urgency: row.urgency,
      status: row.status,
      allowPartial: Boolean(row.allow_partial),
      image: row.image_url || '',
      hidden: Boolean(row.hidden),
      isUserCreated: Boolean(row.is_mine),
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now()
    });
  }

  function mapDbVolunteer(row) {
    return {
      id: row.id,
      userId: row.user_id,
      name: row.display_name,
      region: row.region,
      type: row.volunteer_type,
      availability: row.availability,
      isUserCreated: Boolean(authState.user && row.user_id === authState.user.id)
    };
  }

  async function loadCloudState(force = true) {
    if (!window.supabaseClient) return;

    const CACHE_TTL_MS = 15000;
    if (!force && cloudMeta.hasLoadedOnce && Date.now() - cloudMeta.lastLoadedAt < CACHE_TTL_MS) {
      return;
    }

    if (cloudMeta.inFlightPromise) {
      return cloudMeta.inFlightPromise;
    }

    if (!cloudMeta.hasLoadedOnce) {
      cloudMeta.isLoading = true;
    }

    cloudMeta.inFlightPromise = (async () => {
      try {
        let [donRes, needRes, volRes] = await Promise.all([
          window.supabaseClient
            .from('public_donations')
            .select(PUBLIC_DONATION_COLUMNS)
            .order('created_at', { ascending: false }),
          window.supabaseClient.from('public_needs').select(PUBLIC_NEED_COLUMNS).order('created_at', { ascending: false }),
          window.supabaseClient.from('volunteers').select(VOLUNTEER_COLUMNS).order('created_at', { ascending: false })
        ]);

        // توافق احتياطي في حال لم يُنفَّذ phase11 بعد ولم يُنشأ public_donations
        if (donRes.error && isMissingRelationError(donRes.error)) {
          donRes = await window.supabaseClient
            .from('donations')
            .select(PUBLIC_DONATION_COLUMNS)
            .order('created_at', { ascending: false });
        }

        const userClaimsMap = new Map();
        if (authState.user) {
          const [claimsRes, myReportsRes] = await Promise.all([
            window.supabaseClient
              .from('donation_claims')
              .select('donation_id, status, quantity_requested')
              .eq('claimer_id', authState.user.id)
              .in('status', ['interested', 'coordinating', 'delivered']),
            window.supabaseClient
              .from('reports')
              .select('id, target_type, target_id, reason, details, status, admin_action, created_at')
              .eq('reporter_id', authState.user.id)
              .order('created_at', { ascending: false })
          ]);

          if (Array.isArray(claimsRes.data)) {
            claimsRes.data.forEach((c) => {
              if (!userClaimsMap.has(c.donation_id) || c.status === 'coordinating') {
                userClaimsMap.set(c.donation_id, c);
              }
            });
          }
          authState.reports = !myReportsRes.error && Array.isArray(myReportsRes.data) ? myReportsRes.data : [];
        } else {
          authState.reports = [];
        }

        if (!donRes.error && Array.isArray(donRes.data)) {
          state.donations = donRes.data.map((row) => mapDbDonation(row, userClaimsMap));
        }
        if (!needRes.error && Array.isArray(needRes.data)) {
          state.needs = needRes.data.map(mapDbNeed);
          // جلب location_details للاحتياجات المصرح بها فقط (صاحب الطلب أو المدير) عبر الدالة الآمنة
          if (authState.user) {
            const authorizedNeeds = state.needs.filter((n) => n.isUserCreated || isAdmin());
            if (authorizedNeeds.length > 0) {
              const locEntries = await Promise.all(
                authorizedNeeds.map(async (n) => [n.id, await fetchAuthorizedNeedLocation(n.id)])
              );
              const privateLocMap = new Map(locEntries);
              state.needs = state.needs.map((n) => ({
                ...n,
                locationDetails: privateLocMap.get(n.id) || ''
              }));
            }
          }
        }
        if (!volRes.error && Array.isArray(volRes.data)) {
          state.volunteers = volRes.data.map(mapDbVolunteer);
        }

        if (donRes.error || needRes.error || volRes.error) {
          console.error('Supabase load errors:', donRes.error || needRes.error || volRes.error);
          notifyCloudError('تعذر تحديث بعض البيانات من قاعدة البيانات.');
        }

        await Promise.all([loadAdminCloudData(), loadCommunicationsCloudData()]);
        cloudMeta.hasLoadedOnce = true;
        cloudMeta.lastLoadedAt = Date.now();
      } catch (err) {
        console.error('Error loading cloud state:', err);
        notifyCloudError();
      } finally {
        cloudMeta.isLoading = false;
        cloudMeta.inFlightPromise = null;
      }

      renderAll();
    })();

    return cloudMeta.inFlightPromise;
  }

  const commState = {
    activeTab: 'conversations',
    notifFilter: 'all',
    notifications: [],
    conversations: [],
    activeConversationId: null,
    messages: [],
    tablesReady: true,
    realtimeChannel: null,
    realtimeUserId: null
  };

  function isMissingCommError(err) {
    if (!err) return false;
    const msg = String(err.message || '');
    return (
      isMissingRelationError(err) ||
      err.code === 'PGRST202' ||
      msg.includes('get_my_conversations') ||
      msg.includes('Could not find the function')
    );
  }

  async function loadCommunicationsCloudData() {
    if (!window.supabaseClient || !authState.user) {
      commState.notifications = [];
      commState.conversations = [];
      commState.activeConversationId = null;
      commState.messages = [];
      return;
    }

    try {
      const [notifRes, convRes] = await Promise.all([
        window.supabaseClient
          .from('notifications')
          .select('id, title, message, type, is_read, related_id, related_type, metadata, created_at')
          .eq('user_id', authState.user.id)
          .order('created_at', { ascending: false })
          .limit(50),
        window.supabaseClient.rpc('get_my_conversations')
      ]);

      if (isMissingCommError(convRes.error) || isMissingCommError(notifRes.error)) {
        commState.tablesReady = false;
      } else {
        commState.tablesReady = true;
      }

      commState.notifications = !notifRes.error && Array.isArray(notifRes.data) ? notifRes.data : [];
      commState.conversations = !convRes.error && Array.isArray(convRes.data) ? convRes.data : [];

      if (commState.activeConversationId) {
        const stillExists = commState.conversations.some((c) => c.id === commState.activeConversationId);
        if (stillExists) {
          await loadConversationMessages(commState.activeConversationId, false);
        } else {
          commState.activeConversationId = null;
          commState.messages = [];
        }
      }
    } catch (err) {
      console.error('Error loading communications:', err);
    }
  }

  async function loadConversationMessages(conversationId, markRead = true) {
    if (!window.supabaseClient || !authState.user || !conversationId) return;
    commState.activeConversationId = conversationId;

    const { data, error } = await window.supabaseClient
      .from('messages')
      .select('id, conversation_id, sender_id, body, is_read, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (!error && Array.isArray(data)) {
      commState.messages = data;
      if (markRead) {
        await window.supabaseClient.rpc('mark_conversation_read', { p_conversation_id: conversationId });
        const conv = commState.conversations.find((c) => c.id === conversationId);
        if (conv) conv.unread_count = 0;
      }
    }
    renderCommunications();
  }

  async function openDonationConversation(donationId, claimId = null) {
    if (!requireAuth('يرجى تسجيل الدخول أولًا لفتح المحادثة.')) return;
    if (!ensureCloudClient()) return;

    try {
      const { data, error } = await window.supabaseClient.rpc('open_donation_conversation', {
        p_donation_id: donationId,
        p_claim_id: claimId
      });

      if (error) {
        if (isMissingCommError(error)) {
          showToast('نظام المحادثات غير مفعّل بعد في قاعدة البيانات (phase10_notifications_chat.sql).', 'error');
        } else {
          showToast(`تعذر فتح المحادثة: ${error.message}`, 'error');
        }
        return;
      }

      const detailModal = document.getElementById('detail-modal');
      if (detailModal) detailModal.hidden = true;

      commState.activeTab = 'conversations';
      commState.activeConversationId = data.id;
      await loadCommunicationsCloudData();
      await loadConversationMessages(data.id, true);
      navigateTo('messages', { skipCloudRefresh: true });
    } catch (err) {
      console.error('openDonationConversation error:', err);
      notifyCloudError();
    }
  }

  async function sendChatMessage(text) {
    if (!requireAuth() || !ensureCloudClient() || !commState.activeConversationId) return false;
    const clean = String(text || '').trim();
    if (!clean) {
      showToast('يرجى كتابة رسالة قبل الإرسال.', 'error');
      return false;
    }

    const { error } = await window.supabaseClient.from('messages').insert({
      conversation_id: commState.activeConversationId,
      sender_id: authState.user.id,
      body: clean
    });

    if (error) {
      showToast(`تعذر إرسال الرسالة: ${error.message}`, 'error');
      return false;
    }

    await loadConversationMessages(commState.activeConversationId, false);
    await loadCommunicationsCloudData();
    renderCommunications();
    return true;
  }

  async function markNotificationsRead(ids = null) {
    if (!requireAuth() || !ensureCloudClient()) return;
    const { error } = await window.supabaseClient.rpc('mark_notifications_read', {
      p_notification_ids: ids
    });
    if (error) {
      showToast(`تعذر تحديث الإشعارات: ${error.message}`, 'error');
      return;
    }
    await loadCommunicationsCloudData();
    renderCommunications();
    updateAuthHeaderAndGuards();
  }

  async function autoMarkNotifRead(notifId) {
    if (!notifId || !window.supabaseClient || !authState.user) return;
    const target = commState.notifications.find((item) => item.id === notifId);
    if (!target || target.is_read) return;
    target.is_read = true;
    await window.supabaseClient.rpc('mark_notifications_read', {
      p_notification_ids: [notifId]
    });
    updateAuthHeaderAndGuards();
  }

  async function deleteNotification(notifId) {
    if (!requireAuth() || !ensureCloudClient() || !notifId) return;
    try {
      const { error } = await window.supabaseClient.rpc('delete_notification', {
        p_notification_id: notifId
      });
      if (error) {
        showToast(`تعذر حذف الإشعار: ${formatCloudError(error)}`, 'error');
        return;
      }
      commState.notifications = commState.notifications.filter((n) => n.id !== notifId);
      renderCommunications();
      updateAuthHeaderAndGuards();
      showToast('تم حذف الإشعار.', 'success');
    } catch (err) {
      console.error('deleteNotification error:', err);
      notifyCloudError();
    }
  }

  async function deleteReadNotifications() {
    if (!requireAuth() || !ensureCloudClient()) return;
    const readCount = commState.notifications.filter((n) => n.is_read).length;
    if (readCount === 0) {
      showToast('لا توجد إشعارات مقروءة لحذفها.', 'error');
      return;
    }
    if (!window.confirm(`هل أنت متأكد من حذف جميع الإشعارات المقروءة (${readCount})؟`)) return;
    try {
      const { data, error } = await window.supabaseClient.rpc('delete_read_notifications');
      if (error) {
        showToast(`تعذر حذف الإشعارات المقروءة: ${formatCloudError(error)}`, 'error');
        return;
      }
      commState.notifications = commState.notifications.filter((n) => !n.is_read);
      renderCommunications();
      updateAuthHeaderAndGuards();
      showToast(`تم حذف ${Number(data ?? readCount)} إشعار مقروء.`, 'success');
    } catch (err) {
      console.error('deleteReadNotifications error:', err);
      notifyCloudError();
    }
  }

  function jumpToAdminTicket(ticketId) {
    if (!isAdmin() && !hasPermission('can_link_donors_needs')) return;
    adminState.activeTab = 'linking';
    navigateTo('admin', { skipCloudRefresh: true });
    setTimeout(() => {
      const el = document.querySelector(`.ticket-card[data-ticket-id="${ticketId}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('is-highlighted');
        setTimeout(() => el.classList.remove('is-highlighted'), 2600);
      }
    }, 120);
  }

  function jumpToUrgentMatching(donationId) {
    if (!isAdmin() && !hasPermission('can_link_donors_needs')) return;
    adminState.activeTab = 'linking';
    navigateTo('admin', { skipCloudRefresh: true });
    setTimeout(() => {
      const smartPanel = document.getElementById('admin-smart-matches-list');
      if (smartPanel) {
        smartPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (donationId) {
        const donSel = document.getElementById('link-donation-select');
        if (donSel && Array.from(donSel.options).some((o) => o.value === donationId)) {
          donSel.value = donationId;
        }
      }
    }, 120);
  }

  let realtimeRefreshTimer = null;
  let pendingRealtimeMessageReload = false;

  function scheduleRealtimeRefresh(reloadActiveMessages = false) {
    if (reloadActiveMessages) pendingRealtimeMessageReload = true;
    if (realtimeRefreshTimer) clearTimeout(realtimeRefreshTimer);
    realtimeRefreshTimer = setTimeout(async () => {
      realtimeRefreshTimer = null;
      const shouldReloadMsgs = pendingRealtimeMessageReload;
      pendingRealtimeMessageReload = false;
      await loadCommunicationsCloudData();
      if (shouldReloadMsgs && commState.activeConversationId) {
        await loadConversationMessages(commState.activeConversationId, false);
      } else {
        renderCommunications();
      }
      updateAuthHeaderAndGuards();
    }, 300);
  }

  function setupRealtimeSubscriptions() {
    if (!window.supabaseClient || !authState.user) return;
    const userId = authState.user.id;
    if (commState.realtimeChannel && commState.realtimeUserId === userId) return;

    teardownRealtimeSubscriptions();

    const channel = window.supabaseClient
      .channel(`takafol-comm-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          scheduleRealtimeRefresh(false);
          if (payload.eventType === 'INSERT' && payload.new?.title) {
            showToast(`إشعار جديد: ${payload.new.title}`, 'success');
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new;
          if (!msg) return;
          scheduleRealtimeRefresh(msg.conversation_id === commState.activeConversationId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => {
          scheduleRealtimeRefresh(false);
        }
      )
      .subscribe();

    commState.realtimeChannel = channel;
    commState.realtimeUserId = userId;
  }

  function teardownRealtimeSubscriptions() {
    if (realtimeRefreshTimer) {
      clearTimeout(realtimeRefreshTimer);
      realtimeRefreshTimer = null;
    }
    pendingRealtimeMessageReload = false;
    if (window.supabaseClient && commState.realtimeChannel) {
      window.supabaseClient.removeChannel(commState.realtimeChannel);
    }
    commState.realtimeChannel = null;
    commState.realtimeUserId = null;
  }

  const adminState = {
    activeTab: 'all',
    users: [],
    membersExtendedReady: true,
    claims: [],
    reports: [],
    reportsReady: true,
    auditLogs: [],
    auditReady: true,
    linkingReady: true,
    ticketsReady: true,
    smartMatches: [],
    mediationTickets: [],
    linking: {
      donors: [],
      donations: [],
      needs: [],
      links: []
    },
    filters: {
      donationsSearch: '',
      donationsFilter: 'all',
      needsSearch: '',
      needsFilter: 'all',
      usersSearch: '',
      usersRole: 'all',
      reportsFilter: 'all',
      reportsSearch: '',
      reportsType: 'all',
      auditSearch: '',
      auditCategory: 'all',
      ticketsSearch: '',
      ticketsStatus: 'all'
    }
  };

  function isMissingRelationError(err) {
    if (!err) return false;
    const msg = String(err.message || '');
    return err.code === 'PGRST205' || err.code === '42P01' || msg.includes('Could not find the table') || msg.includes('does not exist');
  }

  async function loadAdminCloudData() {
    if (!window.supabaseClient || (!isAdmin() && !hasPermission('can_link_donors_needs') && !hasPermission('can_view_reports'))) {
      adminState.users = [];
      adminState.claims = [];
      adminState.reports = [];
      adminState.auditLogs = [];
      adminState.linking = { donors: [], donations: [], needs: [], links: [] };
      return;
    }

    try {
      if (isAdmin()) {
        const [membersRpcRes, claimsRes, reportsRpcRes, auditRpcRes] = await Promise.all([
          window.supabaseClient.rpc('admin_list_members'),
          window.supabaseClient
            .from('donation_claims')
            .select('id, status, quantity_requested'),
          window.supabaseClient.rpc('admin_get_reports'),
          window.supabaseClient.rpc('admin_get_audit_logs', { p_limit: 150 })
        ]);

        if (membersRpcRes.error) {
          adminState.membersExtendedReady = false;
          const fallbackUsersRes = await window.supabaseClient
            .from('profiles')
            .select('id, full_name, phone, governorate, district, role, created_at')
            .order('created_at', { ascending: false });
          adminState.users = !fallbackUsersRes.error && Array.isArray(fallbackUsersRes.data) ? fallbackUsersRes.data : [];
        } else {
          adminState.membersExtendedReady = true;
          adminState.users = Array.isArray(membersRpcRes.data) ? membersRpcRes.data : [];
        }

        adminState.claims = !claimsRes.error && Array.isArray(claimsRes.data) ? claimsRes.data : [];

        if (reportsRpcRes.error) {
          const fallbackRepRes = await window.supabaseClient
            .from('reports')
            .select('id, reporter_id, target_type, target_id, reason, details, status, admin_action, reviewed_by, reviewed_at, created_at')
            .order('created_at', { ascending: false });
          if (isMissingRelationError(fallbackRepRes.error)) {
            adminState.reportsReady = false;
            adminState.reports = [];
          } else {
            adminState.reportsReady = true;
            adminState.reports = !fallbackRepRes.error && Array.isArray(fallbackRepRes.data) ? fallbackRepRes.data : [];
          }
        } else {
          adminState.reportsReady = true;
          adminState.reports = Array.isArray(reportsRpcRes.data) ? reportsRpcRes.data : [];
        }

        if (auditRpcRes.error) {
          const fallbackAuditRes = await window.supabaseClient
            .from('audit_logs')
            .select('id, actor_id, action, target_table, target_id, details, created_at')
            .order('created_at', { ascending: false })
            .limit(100);
          if (isMissingRelationError(fallbackAuditRes.error)) {
            adminState.auditReady = false;
            adminState.auditLogs = [];
          } else {
            adminState.auditReady = true;
            adminState.auditLogs = !fallbackAuditRes.error && Array.isArray(fallbackAuditRes.data) ? fallbackAuditRes.data : [];
          }
        } else {
          adminState.auditReady = true;
          adminState.auditLogs = Array.isArray(auditRpcRes.data) ? auditRpcRes.data : [];
        }
      } else if (hasPermission('can_view_reports')) {
        const reportsRpcRes = await window.supabaseClient.rpc('admin_get_reports');
        if (!reportsRpcRes.error) {
          adminState.reportsReady = true;
          adminState.reports = Array.isArray(reportsRpcRes.data) ? reportsRpcRes.data : [];
        }
      }

      if (isAdmin() || hasPermission('can_link_donors_needs')) {
        const [linkingRes, smartRes, ticketsRes] = await Promise.all([
          window.supabaseClient.rpc('admin_get_linking_data'),
          window.supabaseClient.rpc('get_smart_matches'),
          window.supabaseClient.rpc('admin_get_mediation_tickets')
        ]);
        if (linkingRes.error) {
          adminState.linkingReady = false;
          adminState.linking = { donors: [], donations: [], needs: [], links: [] };
        } else {
          adminState.linkingReady = true;
          const d = linkingRes.data || {};
          adminState.linking = {
            donors: Array.isArray(d.donors) ? d.donors : [],
            donations: Array.isArray(d.donations) ? d.donations : [],
            needs: Array.isArray(d.needs) ? d.needs : [],
            links: Array.isArray(d.links) ? d.links : []
          };
        }
        adminState.smartMatches = !smartRes.error && Array.isArray(smartRes.data) ? smartRes.data : [];
        if (ticketsRes.error) {
          adminState.ticketsReady = false;
          adminState.mediationTickets = [];
        } else {
          adminState.ticketsReady = true;
          adminState.mediationTickets = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];
        }
      }
    } catch (err) {
      console.error('Error loading admin data:', err);
    }
  }

  const filters = {
    search: '',
    category: 'all',
    governorate: 'all',
    district: 'all'
  };

  function loadState() {
    if (window.supabaseClient) {
      return {
        donations: [],
        needs: [],
        volunteers: [],
        volunteerTasks: createInitialData().volunteerTasks
      };
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw);
      return {
        donations: Array.isArray(parsed.donations) ? parsed.donations.map(normalizeDonation) : [],
        needs: Array.isArray(parsed.needs) ? parsed.needs.map(normalizeNeed) : [],
        volunteers: Array.isArray(parsed.volunteers) ? parsed.volunteers : [],
        volunteerTasks: Array.isArray(parsed.volunteerTasks) ? parsed.volunteerTasks : []
      };
    } catch {
      return createInitialData();
    }
  }

  function saveState() {
    // الحفاظ على بيانات localStorage القديمة دون تعديل عند تفعيل الربط السحابي
    if (window.supabaseClient) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // إشعارات المستخدم
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4200);
  }

  const HASHABLE_VIEWS = new Set(['home', 'donations', 'my-requests', 'volunteers', 'account', 'messages', 'admin']);

  // التنقل بين الصفحات
  function navigateTo(viewName, options = {}) {
    if (viewName === 'messages' && !authState.user) {
      showToast('يرجى تسجيل الدخول أولًا لعرض الإشعارات والمحادثات.', 'error');
      viewName = 'account';
    }
    if (viewName === 'admin' && !isAdmin()) {
      showToast('عذرًا، لوحة الإدارة مخصصة لمدير النظام فقط.', 'error');
      viewName = authState.user ? 'home' : 'account';
    }

    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === viewName);
    });

    if (!options.fromHash && HASHABLE_VIEWS.has(viewName)) {
      const nextHash = `#${viewName}`;
      if (window.location.hash !== nextHash) {
        history.replaceState(null, '', nextHash);
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderAll();

    if (!options.skipCloudRefresh && window.supabaseClient && HASHABLE_VIEWS.has(viewName)) {
      loadCloudState(false);
    }
  }

  // تعبئة قوائم المحافظات والمديريات مع دعم البحث الفوري داخل القوائم
  function resetSelectSearch(selectEl) {
    if (!selectEl || !selectEl._searchInput) return;
    selectEl._searchInput.value = '';
    Array.from(selectEl.options).forEach((opt) => {
      opt.hidden = false;
    });
  }

  function enhanceSearchableSelect(selectEl, searchPlaceholder = 'ابحث بالاسم...') {
    if (!selectEl || selectEl.dataset.searchEnhanced === '1') return;
    selectEl.dataset.searchEnhanced = '1';

    const parent = selectEl.parentNode;
    if (!parent) return;

    const wrap = document.createElement('div');
    wrap.className = 'searchable-select-wrap';
    parent.insertBefore(wrap, selectEl);

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'select-search-input';
    searchInput.placeholder = searchPlaceholder;
    searchInput.setAttribute('aria-label', searchPlaceholder);
    searchInput.autocomplete = 'off';

    wrap.appendChild(searchInput);
    wrap.appendChild(selectEl);
    selectEl._searchInput = searchInput;

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      let firstMatchValue = null;
      Array.from(selectEl.options).forEach((opt) => {
        if (!opt.value || opt.value === 'all') {
          opt.hidden = false;
          return;
        }
        const matched = !q || opt.textContent.toLowerCase().includes(q);
        opt.hidden = !matched;
        if (matched && firstMatchValue === null) {
          firstMatchValue = opt.value;
        }
      });

      // إذا كان الخيار المحدد حاليًا مخفيًا ووجدت نتيجة مطابقة، حدّد أول نتيجة تلقائيًا وأطلق change
      const selectedOpt = selectEl.options[selectEl.selectedIndex];
      if (q && selectedOpt && selectedOpt.hidden && firstMatchValue !== null) {
        selectEl.value = firstMatchValue;
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }

  function populateGovernorates(selectEl, includeAll = false) {
    if (!selectEl) return;
    const current = selectEl.value;
    selectEl.innerHTML = includeAll
      ? '<option value="all">كل المحافظات</option>'
      : '<option value="">اختر المحافظة</option>';

    Object.keys(YEMEN_LOCATIONS).forEach((gov) => {
      const opt = document.createElement('option');
      opt.value = gov;
      opt.textContent = gov;
      selectEl.appendChild(opt);
    });

    if (current && [...selectEl.options].some((o) => o.value === current)) {
      selectEl.value = current;
    }
    enhanceSearchableSelect(selectEl, 'ابحث عن المحافظة...');
    resetSelectSearch(selectEl);
  }

  function populateDistricts(govValue, districtSelectEl, includeAll = false) {
    if (!districtSelectEl) return;
    districtSelectEl.innerHTML = includeAll
      ? '<option value="all">كل المديريات</option>'
      : '<option value="">اختر المديرية</option>';

    if (govValue && govValue !== 'all' && YEMEN_LOCATIONS[govValue]) {
      YEMEN_LOCATIONS[govValue].forEach((dist) => {
        const opt = document.createElement('option');
        opt.value = dist;
        opt.textContent = dist;
        districtSelectEl.appendChild(opt);
      });
    }
    enhanceSearchableSelect(districtSelectEl, 'ابحث عن المديرية...');
    resetSelectSearch(districtSelectEl);
  }

  // حساب الكمية المتاحة والتحقق من الصلاحية
  function isDonationExpired(d) {
    if (d.expiresAt) {
      const ts = new Date(d.expiresAt).getTime();
      if (!Number.isNaN(ts) && ts <= Date.now()) return true;
    }
    if (!d.expiryDate) return false;
    return d.expiryDate < todayStr();
  }

  function formatUrgentRemaining(expiresAt) {
    if (!expiresAt) return '';
    const diffMs = new Date(expiresAt).getTime() - Date.now();
    if (Number.isNaN(diffMs) || diffMs <= 0) return '';
    const totalMins = Math.floor(diffMs / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const hh = String(hrs).padStart(2, '0');
    const mm = String(mins).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function getAvailableDonationQuantity(d) {
    return Math.max(0, Number(d.quantity) - Number(d.reservedQuantity || 0));
  }

  function isDonationEligibleForMatching(d) {
    return !d.hidden && !isDonationExpired(d) && getAvailableDonationQuantity(d) > 0;
  }

  // الفلترة والبحث الفعلي
  function matchesFilter(item, textFields) {
    if (item.hidden) return false;
    if (filters.category !== 'all' && item.type !== filters.category) return false;
    if (filters.governorate !== 'all' && item.governorate !== filters.governorate) return false;
    if (filters.district !== 'all' && item.district !== filters.district) return false;

    if (filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const combined = textFields.map((f) => String(f || '').toLowerCase()).join(' ');
      if (!combined.includes(q)) return false;
    }
    return true;
  }

  function getFilteredDonations() {
    return state.donations
      .filter((d) =>
        !isDonationExpired(d) &&
        matchesFilter(d, [d.title, d.description, d.type, d.governorate, d.district])
      )
      .sort((a, b) => {
        const aUrg = a.isUrgent && a.expiresAt ? 1 : 0;
        const bUrg = b.isUrgent && b.expiresAt ? 1 : 0;
        if (aUrg !== bUrg) return bUrg - aUrg;
        if (aUrg && bUrg) {
          return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
        }
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }

  function getFilteredNeeds() {
    return state.needs.filter((n) =>
      matchesFilter(n, [n.title, n.description, n.type, n.governorate, n.district, n.status])
    );
  }

  function resetAllFilters() {
    filters.search = '';
    filters.category = 'all';
    filters.governorate = 'all';
    filters.district = 'all';
    document.getElementById('search-input').value = '';
    document.getElementById('filter-governorate').value = 'all';
    populateDistricts('all', document.getElementById('filter-district'), true);
    document.querySelectorAll('#category-chips .chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.category === 'all');
    });
    renderHome();
    renderDonationsPage();
  }

  // نظام المطابقة بين التبرعات والاحتياجات (دون حجز تلقائي)
  function findMatchingDonationsForNeed(need) {
    const remainingNeed = Math.max(0, Number(need.quantity) - Number(need.fulfilledQuantity || 0));
    if (need.hidden || need.status === 'اكتملت الحاجة' || remainingNeed <= 0) return [];

    const eligibleDonations = state.donations.filter(isDonationEligibleForMatching);

    // 1. تطابق النوع + المحافظة + المنطقة أولاً
    const exactDistrict = eligibleDonations.filter(
      (d) => d.type === need.type && d.governorate === need.governorate && d.district === need.district
    );
    if (exactDistrict.length > 0) return exactDistrict;

    // 2. تطابق النوع + المحافظة
    return eligibleDonations.filter(
      (d) => d.type === need.type && d.governorate === need.governorate
    );
  }

  function findAllMatches() {
    const matches = [];
    const seenPairs = new Set();

    state.needs.forEach((need) => {
      const matchedDonations = findMatchingDonationsForNeed(need);
      if (matchedDonations.length > 0) {
        matchedDonations.forEach((donation) => {
          const pairKey = `${need.id}__${donation.id}`;
          if (!seenPairs.has(pairKey)) {
            seenPairs.add(pairKey);
            matches.push({ need, donation });
          }
        });
      }
    });
    return matches;
  }

  // ضغط وتصغير الصور تلقائيًا قبل الرفع مع دعم صيغة WebP والحفاظ على نسبة الأبعاد
  const IMAGE_TARGET_MAX_BYTES = 350 * 1024; // 350 كيلوبايت حد آمن ومناسب لـ Supabase
  const IMAGE_MAX_DIMENSION = 1280;

  function formatBytesLabel(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function estimateDataUrlBytes(dataUrl) {
    const base64 = String(dataUrl.split(',')[1] || '');
    return Math.ceil((base64.length * 3) / 4);
  }

  function detectWebpSupport() {
    try {
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 2;
      testCanvas.height = 2;
      return testCanvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
    } catch {
      return false;
    }
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        reject(new Error('صيغة الصورة غير مدعومة، يرجى اختيار صورة JPG أو PNG أو WebP أو GIF.'));
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        try {
          const origW = img.naturalWidth || img.width;
          const origH = img.naturalHeight || img.height;
          let scale = Math.min(1, IMAGE_MAX_DIMENSION / Math.max(origW, origH));
          let targetW = Math.max(1, Math.round(origW * scale));
          let targetH = Math.max(1, Math.round(origH * scale));

          const useWebp = detectWebpSupport();
          const mime = useWebp ? 'image/webp' : 'image/jpeg';
          const formatLabel = useWebp ? 'WebP' : 'JPEG';

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('تعذر تهيئة أداة معالجة الصور في المتصفح.'));
            return;
          }

          let bestDataUrl = '';
          let bestBytes = Infinity;
          const qualities = [0.84, 0.72, 0.6, 0.48, 0.36];

          for (let pass = 0; pass < 3; pass += 1) {
            canvas.width = targetW;
            canvas.height = targetH;
            ctx.clearRect(0, 0, targetW, targetH);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, targetW, targetH);

            for (const q of qualities) {
              const dataUrl = canvas.toDataURL(mime, q);
              const bytes = estimateDataUrlBytes(dataUrl);
              if (bytes < bestBytes) {
                bestBytes = bytes;
                bestDataUrl = dataUrl;
              }
              if (bytes <= IMAGE_TARGET_MAX_BYTES) {
                resolve({
                  dataUrl,
                  originalSize: file.size,
                  finalSize: bytes,
                  width: targetW,
                  height: targetH,
                  format: formatLabel
                });
                return;
              }
            }

            // تقليل الأبعاد تدريجيًا مع الحفاظ على نسبة الأبعاد إذا بقيت الصورة أكبر من الحد
            targetW = Math.max(320, Math.round(targetW * 0.75));
            targetH = Math.max(240, Math.round(targetH * 0.75));
          }

          resolve({
            dataUrl: bestDataUrl,
            originalSize: file.size,
            finalSize: bestBytes,
            width: targetW,
            height: targetH,
            format: formatLabel
          });
        } catch (err) {
          reject(new Error('تعذر ضغط الصورة المختارة.'));
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('تعذر قراءة الصورة المختارة.'));
      };
      img.src = objectUrl;
    });
  }

  function clearSelectedImage(inputId, statusId, previewPrefix) {
    const inputEl = document.getElementById(inputId);
    const statusEl = document.getElementById(statusId);
    const previewBox = document.getElementById(`${previewPrefix}-preview-box`);
    const thumbEl = document.getElementById(`${previewPrefix}-preview-thumb`);
    const nameEl = document.getElementById(`${previewPrefix}-preview-name`);
    const metaEl = document.getElementById(`${previewPrefix}-preview-status`);

    if (inputEl) {
      inputEl.value = '';
      inputEl._preparedFile = null;
      inputEl._preparedDataUrl = '';
      inputEl._preparedInfo = null;
      if (inputEl._previewObjectUrl) {
        URL.revokeObjectURL(inputEl._previewObjectUrl);
        inputEl._previewObjectUrl = '';
      }
    }
    if (previewBox) previewBox.hidden = true;
    if (thumbEl) thumbEl.src = '';
    if (nameEl) nameEl.textContent = '';
    if (metaEl) metaEl.textContent = '';
    if (statusEl) renderImageStatusBox(statusEl, null);
  }

  function showSelectedImagePreview(inputEl, file, previewPrefix, preparedInfo = null) {
    const previewBox = document.getElementById(`${previewPrefix}-preview-box`);
    const thumbEl = document.getElementById(`${previewPrefix}-preview-thumb`);
    const nameEl = document.getElementById(`${previewPrefix}-preview-name`);
    const metaEl = document.getElementById(`${previewPrefix}-preview-status`);
    if (!previewBox || !file) return;

    if (thumbEl) {
      if (preparedInfo?.dataUrl) {
        if (inputEl?._previewObjectUrl) {
          URL.revokeObjectURL(inputEl._previewObjectUrl);
          inputEl._previewObjectUrl = '';
        }
        thumbEl.src = preparedInfo.dataUrl;
      } else {
        if (inputEl?._previewObjectUrl) {
          URL.revokeObjectURL(inputEl._previewObjectUrl);
        }
        const objUrl = URL.createObjectURL(file);
        if (inputEl) inputEl._previewObjectUrl = objUrl;
        thumbEl.src = objUrl;
      }
    }

    if (nameEl) {
      nameEl.textContent = file.name || 'صورة مختارة';
    }
    if (metaEl) {
      metaEl.textContent = preparedInfo
        ? `✓ جاهزة (${preparedInfo.format}) • ${formatBytesLabel(preparedInfo.originalSize)} ← ${formatBytesLabel(preparedInfo.finalSize)}`
        : 'جارٍ تجهيز الصورة وضغطها تلقائيًا...';
    }
    previewBox.hidden = false;
  }

  function renderImageStatusBox(statusEl, info, errorMsg = '') {
    if (!statusEl) return;
    if (errorMsg) {
      statusEl.hidden = false;
      statusEl.className = 'image-prep-status is-error';
      statusEl.textContent = errorMsg;
      return;
    }
    if (!info) {
      statusEl.hidden = true;
      statusEl.innerHTML = '';
      return;
    }
    // إذا كان صندوق المعاينة الجديد موجوداً، نكتفي بعرضه لتجنب تكرار المعاينة
    if (statusEl.dataset.hasPreviewBox === '1') {
      statusEl.hidden = true;
      statusEl.innerHTML = '';
      return;
    }
    statusEl.hidden = false;
    statusEl.className = 'image-prep-status';
    statusEl.innerHTML = `
      <img class="image-prep-thumb" src="${escapeHtml(info.dataUrl)}" alt="معاينة الصورة المضغوطة" />
      <div>
        <strong>✓ تم تجهيز الصورة بنجاح (${escapeHtml(info.format)} • ${info.width}×${info.height})</strong>
        <div>الحجم: ${escapeHtml(formatBytesLabel(info.originalSize))} ← <strong>${escapeHtml(formatBytesLabel(info.finalSize))}</strong></div>
      </div>
    `;
  }

  async function readOptionalImage(fileInput, statusEl = null) {
    const file = fileInput?.files?.[0];
    if (!file) {
      return '';
    }
    if (fileInput._preparedFile === file && fileInput._preparedDataUrl) {
      return fileInput._preparedDataUrl;
    }
    try {
      const prepared = await compressImageFile(file);
      fileInput._preparedFile = file;
      fileInput._preparedDataUrl = prepared.dataUrl;
      fileInput._preparedInfo = prepared;
      renderImageStatusBox(statusEl, prepared);
      return prepared.dataUrl;
    } catch (err) {
      renderImageStatusBox(statusEl, null, err.message);
      throw err;
    }
  }

  function bindImageCompressionInput(inputId, statusId, previewPrefix = '') {
    const inputEl = document.getElementById(inputId);
    const statusEl = document.getElementById(statusId);
    if (!inputEl) return;

    if (previewPrefix && statusEl) {
      statusEl.dataset.hasPreviewBox = '1';
    }

    const removeBtn = previewPrefix ? document.getElementById(`${previewPrefix}-remove-btn`) : null;
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        clearSelectedImage(inputId, statusId, previewPrefix);
        showToast('تم حذف الصورة المختارة.', 'success');
      });
    }

    const parentForm = inputEl.closest('form');
    if (parentForm && previewPrefix) {
      parentForm.addEventListener('reset', () => {
        setTimeout(() => clearSelectedImage(inputId, statusId, previewPrefix), 0);
      });
    }

    inputEl.addEventListener('change', async () => {
      inputEl._preparedFile = null;
      inputEl._preparedDataUrl = '';
      inputEl._preparedInfo = null;
      const file = inputEl.files && inputEl.files[0];
      if (!file) {
        if (previewPrefix) {
          clearSelectedImage(inputId, statusId, previewPrefix);
        } else {
          renderImageStatusBox(statusEl, null);
        }
        return;
      }

      if (previewPrefix) {
        showSelectedImagePreview(inputEl, file, previewPrefix, null);
      } else if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'image-prep-status';
        statusEl.textContent = 'جارٍ فحص الصورة وضغطها تلقائيًا...';
      }

      try {
        await readOptionalImage(inputEl, statusEl);
        if (previewPrefix && inputEl._preparedInfo) {
          showSelectedImagePreview(inputEl, file, previewPrefix, inputEl._preparedInfo);
        }
        showToast('تم تجهيز وضغط الصورة بنجاح.', 'success');
      } catch (err) {
        if (previewPrefix) {
          clearSelectedImage(inputId, statusId, previewPrefix);
        }
        showToast(err.message, 'error');
      }
    });
  }

  // شارة الحالة للطلب
  function getStatusBadgeClass(status) {
    switch (status) {
      case 'اكتملت الحاجة':
        return 'badge-primary';
      case 'جارٍ التنسيق':
      case 'اكتمل جزئيًا':
      case 'جارٍ توفير المساعدة':
        return 'badge-secondary';
      case 'معتمد':
        return 'badge-primary';
      default:
        return 'badge-warning';
    }
  }

  function getUrgencyBadgeClass(urgency) {
    if (urgency === 'عاجل جدًا') return 'badge-danger';
    if (urgency === 'عاجل') return 'badge-warning';
    return 'badge-neutral';
  }

  // بناء بطاقة مطابقة (وجدنا تبرعًا قد يناسب احتياجك)
  function renderMatchCard(match) {
    const { need, donation } = match;
    const avail = getAvailableDonationQuantity(donation);
    return `
      <article class="card match-card">
        <div class="match-card-header">✨ وجدنا تبرعًا قد يناسب احتياجك</div>
        <div class="card-top">
          <span class="badge badge-primary">${escapeHtml(donation.type)}</span>
          <span class="badge badge-neutral">المتاح: ${avail}</span>
        </div>
        <h3 class="card-title">${escapeHtml(donation.title)}</h3>
        <div class="card-meta">
          <span>📍 ${escapeHtml(donation.governorate)} - ${escapeHtml(donation.district)}</span>
          <span>🎯 يناسب: ${escapeHtml(need.title || need.type)}</span>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-view-donation="${escapeHtml(donation.id)}">عرض التبرع</button>
          <button type="button" class="btn btn-secondary btn-sm" data-help-interest="${escapeHtml(donation.id)}">أرغب في المساعدة</button>
        </div>
      </article>
    `;
  }

  // بناء بطاقة تبرع
  function renderDonationCard(d, showOwnerControls = false) {
    const safeImg = sanitizeImageUrl(d.image);
    const imgHtml = safeImg
      ? `<img class="card-image" loading="lazy" src="${escapeHtml(safeImg)}" alt="${escapeHtml(d.title)}" />`
      : '';

    const availableQty = getAvailableDonationQuantity(d);
    const expired = isDonationExpired(d);
    const urgentRemaining = d.isUrgent && d.expiresAt && !expired ? formatUrgentRemaining(d.expiresAt) : '';

    let statusBadgeHtml = '';
    let helpActionHtml = '';
    if (expired) {
      statusBadgeHtml = '<div class="card-status-row"><span class="badge badge-danger">منتهي الصلاحية</span></div>';
    } else if (d.deliveryConfirmed) {
      statusBadgeHtml = '<div class="card-status-row"><span class="badge badge-primary">تم تأكيد التسليم ✓</span></div>';
    } else if (d.interestStatus === 'coordinating') {
      statusBadgeHtml = `<div class="card-status-row"><span class="badge badge-secondary">جارٍ التنسيق (محجوز: ${Number(d.reservedByUser)})</span></div>`;
      helpActionHtml = `
        <button type="button" class="btn btn-primary btn-sm" data-confirm-delivery="${escapeHtml(d.id)}">تأكيد التسليم</button>
        <button type="button" class="btn btn-ghost btn-sm" data-cancel-interest="${escapeHtml(d.id)}">إلغاء الاهتمام</button>
      `;
    } else if (d.interestStatus === 'interested') {
      helpActionHtml = `
        <button type="button" class="btn btn-secondary btn-sm" data-view-donation="${escapeHtml(d.id)}">تأكيد المساعدة</button>
        <button type="button" class="btn btn-ghost btn-sm" data-cancel-interest="${escapeHtml(d.id)}">إلغاء الاهتمام</button>
      `;
    } else if (availableQty > 0) {
      helpActionHtml = `<button type="button" class="btn btn-secondary btn-sm" data-help-interest="${escapeHtml(d.id)}">أرغب في المساعدة</button>`;
    } else {
      statusBadgeHtml = '<div class="card-status-row"><span class="badge badge-neutral">محجوز بالكامل</span></div>';
    }

    const ownerButtons = showOwnerControls
      ? `
        <button type="button" class="btn btn-ghost btn-sm" data-edit-donation="${escapeHtml(d.id)}">تعديل</button>
        <button type="button" class="btn btn-danger btn-sm" data-delete-donation="${escapeHtml(d.id)}">حذف</button>
      `
      : '';

    const reportBtn = !d.isUserCreated
      ? `<button type="button" class="btn btn-ghost btn-sm btn-report-subtle" data-report-type="donation" data-report-id="${escapeHtml(d.id)}" data-report-label="${escapeHtml(d.title)}">إبلاغ</button>`
      : '';

    const chatBtn = ['interested', 'coordinating', 'delivered'].includes(d.interestStatus)
      ? `<button type="button" class="btn btn-ghost btn-sm" data-open-donation-chat="${escapeHtml(d.id)}">مراسلة المتبرع</button>`
      : '';

    return `
      <article class="card donation-card ${urgentRemaining ? 'is-urgent-card' : ''}">
        ${imgHtml}
        <div class="card-top">
          <span class="badge badge-primary">${escapeHtml(d.type)}</span>
          ${urgentRemaining ? `<span class="urgent-timer-badge" data-urgent-expires="${escapeHtml(d.expiresAt)}">عاجل • متبقي ${escapeHtml(urgentRemaining)} ساعة</span>` : ''}
          <span class="badge badge-neutral">المتاح: ${availableQty} من ${Number(d.quantity)}</span>
          ${showOwnerControls && d.hidden ? '<span class="badge badge-danger">مخفي من الإدارة</span>' : ''}
        </div>
        <h3 class="card-title">${escapeHtml(d.title)}</h3>
        <p class="card-desc">${escapeHtml(d.description)}</p>
        <div class="card-meta">
          <span>📍 ${escapeHtml(d.governorate)} - ${escapeHtml(d.district)}</span>
          <span>🚚 ${escapeHtml(d.deliveryMethod)}</span>
          <span>📅 ينتهي: ${escapeHtml(d.expiryDate)}</span>
        </div>
        ${statusBadgeHtml}
        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-view-donation="${escapeHtml(d.id)}">عرض التبرع</button>
          ${helpActionHtml}
          ${chatBtn}
          ${ownerButtons}
          ${reportBtn}
        </div>
      </article>
    `;
  }

  // بناء بطاقة احتياج (مع حفظ الكرامة وعدم عرض أي بيانات شخصية)
  function renderNeedCard(n, showOwnerControls = false) {
    const safeImg = sanitizeImageUrl(n.image);
    const imgHtml = safeImg
      ? `<img class="card-image" loading="lazy" src="${escapeHtml(safeImg)}" alt="صورة توضيحية للاحتياج" />`
      : '';

    const matches = findMatchingDonationsForNeed(n);
    const matchHtml = matches.length > 0
      ? `<div class="badge badge-primary">✨ وجدنا تبرعًا قد يناسب احتياجك (${matches.length})</div>`
      : '';

    const totalQty = Math.max(1, Number(n.quantity) || 1);
    const fulfilledQty = Math.min(totalQty, Math.max(0, Number(n.fulfilledQuantity) || 0));
    const remaining = Math.max(0, totalQty - fulfilledQty);
    const pct = Math.min(100, Math.round((fulfilledQty / totalQty) * 100));
    const isCompleted = n.status === 'اكتملت الحاجة' || remaining <= 0;

    const progressHtml = `
      <div class="need-progress-wrap">
        <div class="need-progress-head">
          <span>تم تغطية ${fulfilledQty} من ${totalQty} — المتبقي ${remaining}</span>
          <span>${pct}%</span>
        </div>
        <div class="progress-bar"><div class="progress-fill is-emerald" style="width:${pct}%"></div></div>
      </div>
    `;

    const canPledge = !n.isUserCreated && !isCompleted;
    const pledgeBtn = canPledge
      ? `<button type="button" class="btn btn-primary btn-sm" data-open-pledge="${escapeHtml(n.id)}">سألبّي هذه الحاجة</button>`
      : '';

    const ownerButtons = showOwnerControls
      ? `
        <button type="button" class="btn btn-ghost btn-sm" data-edit-need="${escapeHtml(n.id)}">تعديل</button>
        <button type="button" class="btn btn-danger btn-sm" data-delete-need="${escapeHtml(n.id)}">حذف</button>
      `
      : '';

    const reportBtn = !n.isUserCreated
      ? `<button type="button" class="btn btn-ghost btn-sm btn-report-subtle" data-report-type="need" data-report-id="${escapeHtml(n.id)}" data-report-label="${escapeHtml(n.title || n.type)}">إبلاغ</button>`
      : '';

    return `
      <article class="card">
        ${imgHtml}
        <div class="card-top">
          <span class="badge badge-secondary">${escapeHtml(n.type)}</span>
          <span class="badge ${getUrgencyBadgeClass(n.urgency)}">${escapeHtml(n.urgency)}</span>
          ${isCompleted ? '<span class="badge badge-fulfilled">مكتملة بحمد الله ✓</span>' : `<span class="badge ${getStatusBadgeClass(n.status)}">${escapeHtml(n.status)}</span>`}
          ${showOwnerControls && n.hidden ? '<span class="badge badge-danger">مخفي من الإدارة</span>' : ''}
        </div>
        ${matchHtml}
        <h3 class="card-title">${escapeHtml(n.title || n.type)}</h3>
        <p class="card-desc">${escapeHtml(n.description)}</p>
        ${progressHtml}
        <div class="card-meta card-meta-need">
          <span>📍 ${escapeHtml(n.governorate)} - ${escapeHtml(n.district)}</span>
          ${reportBtn}
        </div>
        ${showOwnerControls && n.locationDetails ? `<div class="location-details-box"><strong>وصف الموقع التفصيلي (خاص بك):</strong><span>${escapeHtml(n.locationDetails)}</span></div>` : ''}
        ${
          pledgeBtn || ownerButtons
            ? `<div class="card-actions">
                ${pledgeBtn}
                ${ownerButtons}
              </div>`
            : ''
        }
      </article>
    `;
  }

  // تحديث جميع الواجهات
  function renderAll() {
    renderStats();
    renderHome();
    renderDonationsPage();
    renderMyRequests();
    renderVolunteers();
    renderAccount();
    renderAdmin();
    renderCommunications();
  }

  function renderStats() {
    const visibleDonations = state.donations.filter((d) => !d.hidden).length;
    const visibleNeeds = state.needs.filter((n) => !n.hidden);
    const urgentCount = visibleNeeds.filter(
      (n) => (n.urgency === 'عاجل جدًا' || n.urgency === 'عاجل') && n.status !== 'اكتملت الحاجة'
    ).length;
    const completedCount = visibleNeeds.filter((n) => n.status === 'اكتملت الحاجة').length;
    const volunteersCount = state.volunteers.length;

    document.getElementById('stat-donations').textContent = visibleDonations;
    document.getElementById('stat-urgent').textContent = urgentCount;
    document.getElementById('stat-completed').textContent = completedCount;
    document.getElementById('stat-volunteers').textContent = volunteersCount;

    document.getElementById('admin-stat-donations').textContent = state.donations.length;
    document.getElementById('admin-stat-needs').textContent = state.needs.length;
    document.getElementById('admin-stat-completed').textContent = completedCount;
    document.getElementById('admin-stat-volunteers').textContent = volunteersCount;

    const usersStat = document.getElementById('admin-stat-users');
    const activeClaimsStat = document.getElementById('admin-stat-claims-active');
    const deliveredClaimsStat = document.getElementById('admin-stat-claims-delivered');
    if (usersStat) usersStat.textContent = adminState.users.length;
    if (activeClaimsStat) {
      activeClaimsStat.textContent = adminState.claims.filter(
        (c) => c.status === 'interested' || c.status === 'coordinating'
      ).length;
    }
    if (deliveredClaimsStat) {
      deliveredClaimsStat.textContent = adminState.claims.filter((c) => c.status === 'delivered').length;
    }
  }

  function renderActiveFilterSummary() {
    const summaryEl = document.getElementById('active-filter-summary');
    const parts = [];
    if (filters.search.trim()) parts.push(`البحث: "${filters.search.trim()}"`);
    if (filters.category !== 'all') parts.push(`النوع: ${filters.category}`);
    if (filters.governorate !== 'all') parts.push(`المحافظة: ${filters.governorate}`);
    if (filters.district !== 'all') parts.push(`المنطقة: ${filters.district}`);

    if (parts.length > 0) {
      summaryEl.hidden = false;
      summaryEl.innerHTML = `
        <span>الفلاتر المفعّلة: ${escapeHtml(parts.join(' • '))}</span>
        <button type="button" class="text-link" id="clear-filters-inline">إلغاء الفلاتر وعرض الكل</button>
      `;
      document.getElementById('clear-filters-inline').onclick = resetAllFilters;
    } else {
      summaryEl.hidden = true;
      summaryEl.innerHTML = '';
    }
  }

  function renderLoadingHtml(text = 'جاري تحميل البيانات...') {
    return `<div class="loading-state"><div class="spinner" aria-hidden="true"></div><span>${escapeHtml(text)}</span></div>`;
  }

  function hasActiveFilters() {
    return (
      filters.search.trim() !== '' ||
      filters.category !== 'all' ||
      filters.governorate !== 'all' ||
      filters.district !== 'all'
    );
  }

  function renderEmptyWithReset(message) {
    if (!hasActiveFilters()) {
      return `<div class="empty-state">${escapeHtml(message)}</div>`;
    }
    return `
      <div class="empty-state">
        <p style="margin:0 0 10px;">${escapeHtml(message)}</p>
        <button type="button" class="btn btn-ghost btn-sm" data-reset-filters-inline>إلغاء الفلاتر وعرض الكل</button>
      </div>
    `;
  }

  function renderHome() {
    renderActiveFilterSummary();

    const matchedGrid = document.getElementById('home-matched-donations-grid');
    const donationsGrid = document.getElementById('home-donations-grid');
    const sharedGrid = document.getElementById('home-shared-needs-grid');
    const needsGrid = document.getElementById('home-needs-grid');

    if (cloudMeta.isLoading && !cloudMeta.hasLoadedOnce) {
      matchedGrid.innerHTML = renderLoadingHtml('جاري مطابقة التبرعات والاحتياجات...');
      donationsGrid.innerHTML = renderLoadingHtml('جاري تحميل التبرعات المتاحة...');
      sharedGrid.innerHTML = renderLoadingHtml('جاري تحميل الاحتياجات التشاركية...');
      needsGrid.innerHTML = renderLoadingHtml('جاري تحميل الاحتياجات العاجلة...');
      return;
    }

    // قسم تبرعات تناسب الاحتياجات
    const allMatches = findAllMatches().filter((m) =>
      matchesFilter(m.donation, [m.donation.title, m.donation.description, m.donation.type, m.donation.governorate, m.donation.district])
    );
    matchedGrid.innerHTML = allMatches.length
      ? allMatches.slice(0, 6).map((m) => renderMatchCard(m)).join('')
      : renderEmptyWithReset('لا توجد مطابقات متاحة ضمن الفلاتر الحالية.');

    // قائمة التبرعات المتاحة
    const filteredDonations = getFilteredDonations();
    donationsGrid.innerHTML = filteredDonations.length
      ? filteredDonations.slice(0, 6).map((d) => renderDonationCard(d)).join('')
      : renderEmptyWithReset('لا توجد تبرعات مطابقة لخيارات البحث الحالية.');

    // قسم احتياجات يمكنك المساهمة في إكمالها
    const sharedNeeds = getFilteredNeeds().filter(
      (n) => n.allowPartial && n.status !== 'اكتملت الحاجة'
    );
    sharedGrid.innerHTML = sharedNeeds.length
      ? sharedNeeds.map((n) => renderNeedCard(n)).join('')
      : renderEmptyWithReset('لا توجد احتياجات تشاركية مفتوحة ضمن هذا التصنيف حاليًا.');

    // قائمة الاحتياجات العاجلة
    const urgentNeeds = getFilteredNeeds().filter((n) => n.status !== 'اكتملت الحاجة');
    needsGrid.innerHTML = urgentNeeds.length
      ? urgentNeeds.map((n) => renderNeedCard(n)).join('')
      : renderEmptyWithReset('لا توجد احتياجات مطابقة للبحث حاليًا.');
  }

  function renderDonationsPage() {
    const grid = document.getElementById('all-donations-grid');
    if (cloudMeta.isLoading && !cloudMeta.hasLoadedOnce) {
      grid.innerHTML = renderLoadingHtml('جاري تحميل التبرعات...');
      return;
    }
    const list = getFilteredDonations();
    grid.innerHTML = list.length
      ? list.map((d) => renderDonationCard(d)).join('')
      : renderEmptyWithReset('لا توجد تبرعات مطابقة للفلاتر الحالية.');
  }

  function renderMyRequests() {
    const matchBox = document.getElementById('matching-results-box');
    const myNeedsGrid = document.getElementById('my-needs-grid');
    if (cloudMeta.isLoading && !cloudMeta.hasLoadedOnce) {
      matchBox.innerHTML = '';
      myNeedsGrid.innerHTML = renderLoadingHtml('جاري تحميل الطلبات والمطابقات...');
      return;
    }

    const matches = findAllMatches();
    if (matches.length > 0) {
      matchBox.innerHTML = `<div class="cards-grid">${matches.map((m) => renderMatchCard(m)).join('')}</div>`;
    } else {
      matchBox.innerHTML = '';
    }

    const visibleNeeds = state.needs.filter((n) => !n.hidden);
    myNeedsGrid.innerHTML = visibleNeeds.length
      ? visibleNeeds.map((n) => renderNeedCard(n, n.isUserCreated)).join('')
      : '<div class="empty-state">لم يتم تسجيل أي طلبات احتياج بعد.</div>';
  }

  function renderVolunteers() {
    const tasksEl = document.getElementById('volunteer-tasks-list');
    tasksEl.innerHTML = state.volunteerTasks.length
      ? state.volunteerTasks
          .map(
            (t) => `
            <div class="list-item-card">
              <div>
                <strong>${escapeHtml(t.title)}</strong>
                <div class="card-meta">
                  <span>📍 ${escapeHtml(t.region)}</span>
                  <span>🕒 ${escapeHtml(t.time)}</span>
                  <span>👥 ${Number(t.joinedCount)} / ${Number(t.neededCount)} متطوعين</span>
                </div>
              </div>
              <button type="button" class="btn ${t.joinedByMe ? 'btn-ghost' : 'btn-primary'} btn-sm" data-join-task="${escapeHtml(t.id)}">
                ${t.joinedByMe ? 'تم الانضمام ✓' : 'انضمام للمهمة'}
              </button>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">لا توجد مهام تطوعية متاحة حاليًا.</div>';

    const volEl = document.getElementById('volunteers-list');
    if (cloudMeta.isLoading && !cloudMeta.hasLoadedOnce) {
      volEl.innerHTML = renderLoadingHtml('جاري تحميل قائمة المتطوعين...');
      return;
    }
    volEl.innerHTML = state.volunteers.length
      ? state.volunteers
          .map(
            (v) => `
            <div class="list-item-card">
              <div>
                <strong>${escapeHtml(v.name)}</strong>
                <div class="card-meta">
                  <span>📍 ${escapeHtml(v.region)}</span>
                  <span>🤝 ${escapeHtml(v.type)}</span>
                  <span>🕒 ${escapeHtml(v.availability)}</span>
                </div>
              </div>
              ${
                v.isUserCreated
                  ? `<button type="button" class="btn btn-danger btn-sm" data-delete-volunteer="${escapeHtml(v.id)}">حذف</button>`
                  : '<span class="badge badge-neutral">مسجل</span>'
              }
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">لا يوجد متطوعون مسجلون بعد. كن أول المبادرين!</div>';
  }

  function updateAuthHeaderAndGuards() {
    const adminAllowed = isAdmin() || hasPermission('can_link_donors_needs');
    const navAdminBtn = document.getElementById('nav-admin-btn');
    const bottomNavAdminBtn = document.getElementById('bottom-nav-admin-btn');
    const accountAdminBtn = document.getElementById('account-admin-btn');
    const headerAuthBtn = document.getElementById('header-auth-btn');
    const headerAuthStatus = document.getElementById('header-auth-status');
    const headerLogoutBtn = document.getElementById('header-logout-btn');
    const headerMessagesBtn = document.getElementById('header-messages-btn');
    const headerUnreadBadge = document.getElementById('header-unread-badge');
    const accountUnreadBadge = document.getElementById('account-messages-badge');

    if (navAdminBtn) navAdminBtn.hidden = !adminAllowed;
    if (bottomNavAdminBtn) bottomNavAdminBtn.hidden = !adminAllowed;
    if (accountAdminBtn) accountAdminBtn.hidden = !adminAllowed;
    if (headerLogoutBtn) headerLogoutBtn.hidden = !authState.user;
    if (headerMessagesBtn) headerMessagesBtn.hidden = !authState.user;

    const unreadNotifs = commState.notifications.filter((n) => !n.is_read).length;
    const unreadMsgs = commState.conversations.reduce((sum, c) => sum + Number(c.unread_count || 0), 0);
    const totalUnread = unreadNotifs + unreadMsgs;
    const badgeText = totalUnread > 99 ? '99+' : String(totalUnread);

    if (headerUnreadBadge) {
      headerUnreadBadge.textContent = badgeText;
      headerUnreadBadge.hidden = !authState.user || totalUnread === 0;
    }
    if (accountUnreadBadge) {
      accountUnreadBadge.textContent = badgeText;
      accountUnreadBadge.hidden = !authState.user || totalUnread === 0;
    }

    if (headerAuthStatus) {
      if (authState.user) {
        headerAuthStatus.textContent = adminAllowed ? 'متصل (مدير)' : 'متصل';
        headerAuthStatus.classList.add('is-online');
      } else {
        headerAuthStatus.textContent = 'غير مسجل';
        headerAuthStatus.classList.remove('is-online');
      }
    }

    if (headerAuthBtn) {
      if (authState.user) {
        const displayName = authState.profile?.full_name?.trim() || getPublicUserContact(authState.user, authState.profile) || 'حسابي';
        headerAuthBtn.textContent = displayName;
      } else {
        headerAuthBtn.textContent = 'تسجيل الدخول';
      }
    }
  }

  function getPublicUserContact(user, profile) {
    const email = String(user?.email || '').trim();
    const isPhoneAlias = email.toLowerCase().endsWith('@phone.takafol.app');
    const phone = String(profile?.phone || user?.user_metadata?.phone || user?.phone || '').trim();
    if (phone) {
      return phone;
    }
    return isPhoneAlias ? '' : email;
  }

  function renderAccount() {
    updateAuthHeaderAndGuards();

    const guestPanel = document.getElementById('auth-guest-panel');
    const recoveryPanel = document.getElementById('auth-recovery-panel');
    const userPanel = document.getElementById('auth-user-panel');

    if (authState.recoveryMode) {
      guestPanel.hidden = true;
      userPanel.hidden = true;
      recoveryPanel.hidden = false;
      return;
    }

    recoveryPanel.hidden = true;

    if (!authState.user) {
      guestPanel.hidden = false;
      userPanel.hidden = true;
      return;
    }

    guestPanel.hidden = true;
    userPanel.hidden = false;

    const p = authState.profile || {};
    const publicContact = getPublicUserContact(authState.user, p);
    const displayName = p.full_name?.trim() || publicContact || 'مستخدم تكافل';
    const role = p.role || 'user';

    document.getElementById('profile-avatar').textContent = displayName.charAt(0).toUpperCase();
    document.getElementById('profile-display-name').textContent = displayName;
    const profileContactEl = document.getElementById('profile-email-text');
    if (profileContactEl) {
      profileContactEl.textContent = publicContact;
      profileContactEl.dir = 'ltr';
    }
    document.getElementById('profile-role-badge').textContent = ROLE_LABELS[role] || 'مستخدم عادي';

    document.getElementById('profile-full-name').value = p.full_name || '';
    document.getElementById('profile-phone').value = p.phone || '';

    const profileGov = document.getElementById('profile-gov');
    const profileDist = document.getElementById('profile-district');
    populateGovernorates(profileGov, false);
    profileGov.value = p.governorate || '';
    populateDistricts(profileGov.value, profileDist, false);
    profileDist.value = p.district || '';

    const roleSelect = document.getElementById('profile-role');
    if (roleSelect) {
      roleSelect.value = ['user', 'donor', 'volunteer', 'admin'].includes(role) ? role : 'user';
      roleSelect.disabled = true;
    }

    const userDonations = state.donations.filter((d) => d.isUserCreated);
    const userNeeds = state.needs.filter((n) => n.isUserCreated);

    document.getElementById('user-donations-grid').innerHTML = userDonations.length
      ? userDonations.map((d) => renderDonationCard(d, true)).join('')
      : '<div class="empty-state">لم تضف تبرعات بعد. يمكنك إضافة تبرع من زر (+) بالأسفل.</div>';

    document.getElementById('user-needs-grid').innerHTML = userNeeds.length
      ? userNeeds.map((n) => renderNeedCard(n, true)).join('')
      : '<div class="empty-state">لم تقدم طلبات احتياج بعد.</div>';

    const userReportsEl = document.getElementById('user-reports-list');
    if (userReportsEl) {
      const REPORT_STATUS_LABELS = {
        open: 'مفتوح',
        in_review: 'قيد المراجعة',
        resolved: 'تمت المعالجة',
        dismissed: 'مرفوض'
      };
      userReportsEl.innerHTML = authState.reports.length
        ? authState.reports
            .map(
              (r) => `
              <div class="admin-row">
                <div>
                  <strong>${escapeHtml(r.reason)} (${escapeHtml(r.target_type)})</strong>
                  ${r.details ? `<p class="card-desc">${escapeHtml(r.details)}</p>` : ''}
                  <div class="card-meta">
                    <span class="badge badge-secondary">${escapeHtml(REPORT_STATUS_LABELS[r.status] || r.status)}</span>
                    ${r.admin_action ? `<span>رد الإدارة: ${escapeHtml(r.admin_action)}</span>` : ''}
                    <span>${r.created_at ? escapeHtml(r.created_at.slice(0, 10)) : ''}</span>
                  </div>
                </div>
              </div>
            `
            )
            .join('')
        : '<div class="empty-state">لم ترسل أي بلاغات بعد.</div>';
    }
  }

  function renderCommunications() {
    const view = document.getElementById('view-messages');
    if (!view) return;

    const setupNotice = document.getElementById('comm-setup-notice');
    if (setupNotice) {
      setupNotice.hidden = commState.tablesReady;
    }

    const convPanel = document.getElementById('comm-panel-conversations');
    const notifPanel = document.getElementById('comm-panel-notifications');
    if (convPanel) convPanel.hidden = commState.activeTab !== 'conversations';
    if (notifPanel) notifPanel.hidden = commState.activeTab !== 'notifications';

    document.querySelectorAll('[data-comm-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.commTab === commState.activeTab);
    });

    const unreadNotifs = commState.notifications.filter((n) => !n.is_read).length;
    const unreadMsgs = commState.conversations.reduce((sum, c) => sum + Number(c.unread_count || 0), 0);

    const convBadge = document.getElementById('comm-conv-unread');
    const notifBadge = document.getElementById('comm-notif-unread');
    if (convBadge) {
      convBadge.textContent = String(unreadMsgs);
      convBadge.hidden = unreadMsgs === 0;
    }
    if (notifBadge) {
      notifBadge.textContent = String(unreadNotifs);
      notifBadge.hidden = unreadNotifs === 0;
    }

    const convListEl = document.getElementById('conversations-list');
    if (convListEl) {
      convListEl.innerHTML = commState.conversations.length
        ? commState.conversations
            .map(
              (c) => `
              <button type="button" class="conv-item ${c.id === commState.activeConversationId ? 'active' : ''}" data-open-conv="${escapeHtml(c.id)}">
                <div class="conv-item-top">
                  <strong>${escapeHtml(c.context_title || 'محادثة')}</strong>
                  ${Number(c.unread_count) > 0 ? `<span class="badge badge-danger">${Number(c.unread_count)}</span>` : `<span class="badge badge-neutral">${c.status === 'open' ? 'مفتوحة' : 'مغلقة'}</span>`}
                </div>
                <div class="card-meta" style="margin-bottom:4px;">
                  <span>${escapeHtml(c.partner_label || '')}</span>
                  <span>${c.last_message_at ? escapeHtml(String(c.last_message_at).replace('T', ' ').slice(0, 16)) : ''}</span>
                </div>
                <span class="conv-item-preview">${escapeHtml(c.last_message_preview || 'ابدأ المحادثة الآن...')}</span>
              </button>
            `
            )
            .join('')
        : '<div class="empty-state" style="margin:12px;">لا توجد محادثات بعد. تبدأ المحادثة عند تسجيل الاهتمام بتبرع أو تنسيقه.</div>';
    }

    const activeConv = commState.conversations.find((c) => c.id === commState.activeConversationId) || null;
    const threadHead = document.getElementById('chat-thread-head');
    const threadTitle = document.getElementById('chat-thread-title');
    const threadSub = document.getElementById('chat-thread-subtitle');
    const closeConvBtn = document.getElementById('close-conversation-btn');
    const messagesListEl = document.getElementById('chat-messages-list');
    const chatForm = document.getElementById('chat-message-form');

    if (activeConv) {
      if (threadHead) threadHead.hidden = false;
      if (threadTitle) threadTitle.textContent = activeConv.context_title || 'محادثة';
      if (threadSub) {
        threadSub.textContent = `${activeConv.partner_label || ''} • ${activeConv.status === 'open' ? 'مفتوحة' : 'مغلقة'}`;
      }
      if (closeConvBtn) closeConvBtn.hidden = activeConv.status !== 'open';
      if (chatForm) chatForm.hidden = activeConv.status !== 'open';

      if (messagesListEl) {
        messagesListEl.innerHTML = commState.messages.length
          ? commState.messages
              .map((m) => {
                const isMine = authState.user && m.sender_id === authState.user.id;
                const timeStr = m.created_at ? String(m.created_at).replace('T', ' ').slice(0, 16) : '';
                return `
                  <div class="chat-bubble ${isMine ? 'is-mine' : 'is-theirs'}">
                    <div>${escapeHtml(m.body)}</div>
                    <span class="chat-bubble-time">${escapeHtml(timeStr)}${isMine && m.is_read ? ' • تمّت القراءة' : ''}</span>
                  </div>
                `;
              })
              .join('')
          : '<div class="empty-state">لا توجد رسائل بعد في هذه المحادثة. اكتب رسالتك الأولى بالأسفل.</div>';
        messagesListEl.scrollTop = messagesListEl.scrollHeight;
      }
    } else {
      if (threadHead) threadHead.hidden = true;
      if (chatForm) chatForm.hidden = true;
      if (messagesListEl) {
        messagesListEl.innerHTML = '<div class="empty-state">اختر محادثة من القائمة لعرض الرسائل أو ابدأ محادثة من بطاقة التبرع بعد تسجيل الاهتمام.</div>';
      }
    }

    const unreadFilterCountEl = document.getElementById('notif-filter-unread-count');
    if (unreadFilterCountEl) {
      unreadFilterCountEl.textContent = String(unreadNotifs);
      unreadFilterCountEl.hidden = unreadNotifs === 0;
    }
    document.querySelectorAll('[data-notif-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.notifFilter === commState.notifFilter);
    });

    const getNotifCategory = (n) => {
      if (['mediation_ticket_new', 'donor_need_link', 'mediation_delivered_donor', 'mediation_delivered_beneficiary'].includes(n.type)) {
        return 'mediation';
      }
      if (n.type === 'urgent_surplus') return 'urgent';
      if (n.type === 'contact_message') return 'contact';
      return 'other';
    };

    const filteredNotifications = commState.notifications.filter((n) => {
      if (commState.notifFilter === 'unread') return !n.is_read;
      if (commState.notifFilter === 'all') return true;
      return getNotifCategory(n) === commState.notifFilter;
    });

    const formatNotificationText = (text) =>
      escapeHtml(text || '').replace(
        /\(?(TKF-\d+)\)?/g,
        (m) => `<span class="notif-ref-code">${m}</span>`
      );

    const canMediate = isAdmin() || hasPermission('can_link_donors_needs');
    const notifListEl = document.getElementById('notifications-list');
    if (notifListEl) {
      notifListEl.innerHTML = filteredNotifications.length
        ? filteredNotifications
            .map((n) => {
              const timeStr = n.created_at ? String(n.created_at).replace('T', ' ').slice(0, 16) : '';
              const convId = n.related_type === 'conversation' ? n.related_id : n.metadata?.conversation_id;
              const isContribApproval =
                n.type === 'contribution_approval_request' ||
                (n.related_type === 'need_contribution' && n.metadata?.need);
              const meta = n.metadata || {};
              const contribId = meta.contribution_id || n.related_id || '';
              const contribStatus = meta.contribution_status || 'pending';
              const reqInfo = meta.requester || {};
              const contribInfo = meta.contributor || {};
              const needInfo = meta.need || {};

              let extraHtml = '';
              if (n.type === 'mediation_ticket_new' && canMediate) {
                const ticketId = meta.ticket_id || n.related_id || '';
                const ticket = (adminState.mediationTickets || []).find((t) => t.id === ticketId) || null;
                if (ticket) {
                  const modeLabel = DELIVERY_MODE_LABELS[ticket.delivery_mode] || ticket.delivery_mode;
                  const donorWaText =
                    `السلام عليكم أخي الكريم *${ticket.donor_name}*، معكم إدارة *منصة تكافل*.\n` +
                    `بخصوص تذكرة التنسيق رقم *${ticket.reference_code}*:\n` +
                    `• الاحتياج: ${ticket.need_title}\n` +
                    `• الكمية المتعهد بها: ${ticket.pledged_quantity}\n` +
                    `• طريقة التسليم: ${modeLabel}\n` +
                    `\nنرجو تأكيد جاهزيتكم لإتمام التنسيق. جزاكم الله خيرًا!`;
                  const benWaText =
                    `السلام عليكم *${ticket.beneficiary_name}*، معكم إدارة *منصة تكافل*.\n` +
                    `نبشركم بتوفر مساعدة لطلبكم (*${ticket.need_title}*) بكمية (${ticket.pledged_quantity}) ضمن التذكرة رقم *${ticket.reference_code}*.\n` +
                    `• طريقة التسليم المقترحة: ${modeLabel}\n` +
                    `\nيرجى تأكيد التواجد والموعد المناسب للاستلام بكرامة وأمان.`;
                  const isLocked = ticket.status === 'delivered';
                  const stages = [
                    { key: 'coordinating', label: 'جاري التنسيق' },
                    { key: 'in_transit', label: 'في طريق التسليم' },
                    { key: 'delivered', label: 'تم التسليم بنجاح' },
                    { key: 'cancelled', label: 'ملغي', danger: true }
                  ];
                  extraHtml = `
                    <div class="notif-action-panel">
                      <div class="notif-action-panel-head">
                        <div class="ticket-title-row">
                          <span class="ticket-ref-code">${escapeHtml(ticket.reference_code)}</span>
                          <strong>${escapeHtml(ticket.need_title)}</strong>
                          <span class="badge badge-neutral">الكمية: ${Number(ticket.pledged_quantity)}</span>
                        </div>
                        <span class="ticket-status-pill status-${escapeHtml(ticket.status)}">${escapeHtml(TICKET_STATUS_LABELS[ticket.status] || ticket.status)}</span>
                      </div>
                      <div class="ticket-parties-grid">
                        <div class="ticket-party-box">
                          <strong>👤 المتبرع</strong>
                          <span>${escapeHtml(ticket.donor_name)}</span>
                          <div class="ticket-party-phone-row">
                            ${ticket.donor_phone ? `<span dir="ltr" class="ticket-party-phone">${escapeHtml(ticket.donor_phone)}</span>` : '<span>بدون رقم</span>'}
                          </div>
                          <span>${escapeHtml(ticket.donor_governorate || '—')}${ticket.donor_district ? ` - ${escapeHtml(ticket.donor_district)}` : ''}</span>
                        </div>
                        <div class="ticket-party-box is-beneficiary">
                          <strong>🏠 المستفيد (سري للإدارة)</strong>
                          <span>${escapeHtml(ticket.beneficiary_name)}</span>
                          <div class="ticket-party-phone-row">
                            ${ticket.beneficiary_phone ? `<span dir="ltr" class="ticket-party-phone">${escapeHtml(ticket.beneficiary_phone)}</span>` : '<span>بدون رقم</span>'}
                          </div>
                          <span>${escapeHtml(ticket.need_governorate || '—')}${ticket.need_district ? ` - ${escapeHtml(ticket.need_district)}` : ''}</span>
                          ${ticket.need_location_details ? `<small class="hint">الموقع: ${escapeHtml(ticket.need_location_details)}</small>` : ''}
                        </div>
                      </div>
                      <div class="notif-inline-actions">
                        <a href="${escapeHtml(buildWhatsAppHref(ticket.donor_phone, donorWaText))}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm" data-auto-read-notif="${escapeHtml(n.id)}">مراسلة المتبرع (واتساب)</a>
                        <a href="${escapeHtml(buildWhatsAppHref(ticket.beneficiary_phone, benWaText))}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" data-auto-read-notif="${escapeHtml(n.id)}">مراسلة المحتاج (واتساب)</a>
                        <button type="button" class="btn btn-ghost btn-sm" data-jump-ticket="${escapeHtml(ticket.id)}" data-auto-read-notif="${escapeHtml(n.id)}">فتح في غرفة العمليات</button>
                      </div>
                      <div class="ticket-stepper">
                        ${stages
                          .map((st) => {
                            const isCurrent = ticket.status === st.key;
                            return `<button type="button" class="ticket-step-btn ${isCurrent ? 'is-current' : ''} ${st.danger ? 'is-danger' : ''}" data-notif-ticket-stage="${escapeHtml(ticket.id)}" data-stage-val="${escapeHtml(st.key)}" data-notif-id="${escapeHtml(n.id)}" ${isLocked || isCurrent ? 'disabled' : ''}>${escapeHtml(st.label)}</button>`;
                          })
                          .join('')}
                      </div>
                    </div>
                  `;
                } else {
                  extraHtml = `
                    <div class="notif-action-panel">
                      <div class="notif-inline-actions">
                        ${meta.reference_code ? `<span class="ticket-ref-code">${escapeHtml(meta.reference_code)}</span>` : ''}
                        <button type="button" class="btn btn-primary btn-sm" data-jump-ticket="${escapeHtml(ticketId)}" data-auto-read-notif="${escapeHtml(n.id)}">فتح في غرفة العمليات</button>
                      </div>
                    </div>
                  `;
                }
              } else if (n.type === 'urgent_surplus') {
                const donationId = meta.donation_id || n.related_id || '';
                const donObj = state.donations.find((d) => d.id === donationId) || null;
                const expIso = donObj?.expiresAt || meta.expires_at || '';
                const remStr = expIso ? formatUrgentRemaining(expIso) : '';
                const donorObj = canMediate && donObj?.donorId
                  ? (adminState.linking.donors || []).find((u) => u.id === donObj.donorId) || (adminState.users || []).find((u) => u.id === donObj.donorId)
                  : null;
                const donorPhone = donorObj?.phone || '';
                const urgentWaText = `السلام عليكم، نتواصل معكم من إدارة *منصة تكافل* بخصوص الفائض العاجل (${donObj?.title || ''}) لتنسيق استلامه قبل انتهاء الصلاحية.`;

                extraHtml = `
                  <div class="notif-action-panel is-urgent-panel">
                    <div class="notif-action-panel-head">
                      <span>📍 ${escapeHtml(meta.governorate || donObj?.governorate || '')}${meta.district || donObj?.district ? ` - ${escapeHtml(meta.district || donObj?.district)}` : ''}</span>
                      ${
                        expIso
                          ? remStr
                            ? `<span class="urgent-timer-badge" data-urgent-expires="${escapeHtml(expIso)}">عاجل • متبقي ${escapeHtml(remStr)} ساعة</span>`
                            : '<span class="badge badge-danger">منتهي الصلاحية</span>'
                          : ''
                      }
                    </div>
                    <div class="notif-inline-actions">
                      ${donationId ? `<button type="button" class="btn btn-primary btn-sm" data-view-urgent-donation="${escapeHtml(donationId)}" data-auto-read-notif="${escapeHtml(n.id)}">عرض الفائض</button>` : ''}
                      ${canMediate && donorPhone ? `<a href="${escapeHtml(buildWhatsAppHref(donorPhone, urgentWaText))}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm" data-auto-read-notif="${escapeHtml(n.id)}">مراسلة المتبرع (واتساب)</a>` : ''}
                      ${canMediate ? `<button type="button" class="btn btn-secondary btn-sm" data-jump-urgent-match="${escapeHtml(donationId)}" data-auto-read-notif="${escapeHtml(n.id)}">ربط بمحتاج الآن</button>` : ''}
                    </div>
                  </div>
                `;
              } else if (['donor_need_link', 'mediation_delivered_donor', 'mediation_delivered_beneficiary'].includes(n.type)) {
                const refCode = meta.reference_code || '';
                const isBeneficiarySide = n.type === 'mediation_delivered_beneficiary';
                extraHtml = `
                  <div class="notif-action-panel">
                    <div class="notif-inline-actions">
                      ${refCode ? `<span class="ticket-ref-code">${escapeHtml(refCode)}</span>` : ''}
                      <button type="button" class="btn btn-secondary btn-sm" data-nav="${isBeneficiarySide ? 'my-requests' : 'donations'}" data-auto-read-notif="${escapeHtml(n.id)}">${isBeneficiarySide ? 'عرض طلباتي' : 'عرض التبرعات'}</button>
                    </div>
                  </div>
                `;
              } else if (isContribApproval) {
                const statusBadge =
                  contribStatus === 'approved'
                    ? '<span class="badge badge-primary">تمت الموافقة والاعتماد</span>'
                    : contribStatus === 'rejected'
                      ? '<span class="badge badge-danger">مرفوضة</span>'
                      : '<span class="badge badge-secondary">بانتظار الاعتماد</span>';

                extraHtml = `
                  <div class="notif-contrib-details">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                      <strong>تفاصيل طلب المساهمة (${escapeHtml(String(meta.amount || 1))})</strong>
                      ${statusBadge}
                    </div>
                    <div class="notif-contrib-grid">
                      <div class="notif-contrib-box">
                        <strong>بيانات صاحب طلب الاحتياج</strong>
                        <div>الاسم: ${escapeHtml(reqInfo.full_name || 'غير محدد')}</div>
                        <div>الجوال: <span dir="ltr">${escapeHtml(reqInfo.phone || 'غير متوفر')}</span></div>
                        ${reqInfo.email ? `<div>البريد: <span dir="ltr">${escapeHtml(reqInfo.email)}</span></div>` : ''}
                        <div>المنطقة: ${escapeHtml(needInfo.governorate || '')}${needInfo.district ? ` - ${escapeHtml(needInfo.district)}` : ''}</div>
                        ${needInfo.location_details ? `<div>الموقع التفصيلي: ${escapeHtml(needInfo.location_details)}</div>` : ''}
                      </div>
                      <div class="notif-contrib-box">
                        <strong>تفاصيل الاحتياج والمتبرع</strong>
                        <div>الاحتياج: ${escapeHtml(needInfo.title || '')} (${escapeHtml(needInfo.type || '')})</div>
                        <div>الوصف: ${escapeHtml(needInfo.description || '')}</div>
                        <div>الأولوية: ${escapeHtml(needInfo.urgency || '')} — الكمية: ${escapeHtml(String(needInfo.fulfilled_quantity || 0))}/${escapeHtml(String(needInfo.quantity || 0))}</div>
                        <div>المتبرع المساهم: ${escapeHtml(contribInfo.full_name || 'متبرع')} (${escapeHtml(contribInfo.phone || 'بدون رقم')})</div>
                      </div>
                    </div>
                    ${
                      contribStatus === 'pending' && (isAdmin() || hasPermission('can_view_contribution_alerts'))
                        ? `<div class="notif-contrib-actions">
                            <button type="button" class="btn btn-primary btn-sm" data-review-contribution="${escapeHtml(contribId)}" data-decision="approved" data-auto-read-notif="${escapeHtml(n.id)}">موافقة واعتماد المساهمة</button>
                            <button type="button" class="btn btn-danger btn-sm" data-review-contribution="${escapeHtml(contribId)}" data-decision="rejected" data-auto-read-notif="${escapeHtml(n.id)}">رفض المساهمة</button>
                          </div>`
                        : ''
                    }
                  </div>
                `;
              } else if (n.type === 'contact_message') {
                const reportId = meta.report_id || n.related_id || '';
                const subjectText = meta.subject || n.title || 'رسالة تواصل';
                const fullMsg = meta.message || n.message || '';
                const senderName = meta.sender_name || (meta.is_guest ? 'زائر غير مسجل' : 'عضو مسجل');
                const senderPhone = meta.sender_phone || '';
                const isReplied = meta.reply_status === 'replied';
                const canReply = isAdmin() || hasPermission('can_view_contact_messages');

                extraHtml = `
                  <div class="notif-contact-box">
                    <div class="notif-contact-meta">
                      <span><strong>الموضوع:</strong> ${escapeHtml(subjectText)}</span>
                      <span><strong>المرسل:</strong> ${escapeHtml(senderName)}</span>
                      ${senderPhone ? `<span><strong>الجوال:</strong> <span dir="ltr">${escapeHtml(senderPhone)}</span></span>` : ''}
                    </div>
                    <div class="notif-contact-msg">${escapeHtml(fullMsg)}</div>
                    ${
                      isReplied
                        ? `
                          <div class="notif-replied-box">
                            <span class="notif-replied-badge">✓ تم الرد</span>
                            <div class="notif-replied-text">${escapeHtml(meta.reply_text || '')}</div>
                            <small class="muted-text">بواسطة: ${escapeHtml(meta.replied_by_name || 'الإدارة')} ${meta.replied_at ? `• ${escapeHtml(formatArabicDateTime(meta.replied_at))}` : ''}</small>
                          </div>
                        `
                        : canReply && reportId
                          ? `
                            <div class="notif-reply-toggle-row">
                              <button type="button" class="btn btn-secondary btn-sm" data-toggle-contact-reply="${escapeHtml(n.id)}">رد على الرسالة</button>
                              ${
                                isAdmin() && meta.sender_id
                                  ? `<button type="button" class="btn btn-primary btn-sm" data-admin-open-reset-pw="${escapeHtml(meta.sender_id)}" data-member-name="${escapeHtml(senderName)}" data-member-phone="${escapeHtml(senderPhone)}" data-report-id="${escapeHtml(reportId)}" data-auto-read-notif="${escapeHtml(n.id)}">تعيين كلمة مرور جديدة</button>`
                                  : ''
                              }
                            </div>
                            <div id="contact-reply-box-${escapeHtml(n.id)}" class="notif-reply-box" hidden>
                              <textarea id="contact-reply-input-${escapeHtml(n.id)}" rows="3" maxlength="2000" aria-label="نص الرد"></textarea>
                              <div class="notif-reply-actions">
                                <button type="button" class="btn btn-primary btn-sm" data-send-contact-reply="${escapeHtml(reportId)}" data-notif-id="${escapeHtml(n.id)}" data-auto-read-notif="${escapeHtml(n.id)}">إرسال الرد</button>
                                ${senderPhone ? `<button type="button" class="btn btn-whatsapp btn-sm" data-wa-contact-reply="${escapeHtml(senderPhone)}" data-notif-id="${escapeHtml(n.id)}" data-subject="${escapeHtml(subjectText)}" data-auto-read-notif="${escapeHtml(n.id)}">رد عبر واتساب</button>` : ''}
                              </div>
                            </div>
                          `
                          : ''
                    }
                  </div>
                `;
              }

              return `
                <div class="notif-item ${n.is_read ? '' : 'is-unread'}">
                  <div class="notif-item-head">
                    <strong class="notif-item-title">${formatNotificationText(n.title)}</strong>
                    <div class="notif-item-actions">
                      ${convId ? `<button type="button" class="btn btn-secondary btn-sm" data-open-conv="${escapeHtml(convId)}" data-auto-read-notif="${escapeHtml(n.id)}">فتح المحادثة</button>` : ''}
                      ${!n.is_read ? `<button type="button" class="btn btn-ghost btn-sm" data-mark-notif-read="${escapeHtml(n.id)}">تمت القراءة</button>` : '<span class="badge badge-neutral">مقروء</span>'}
                      <button type="button" class="notif-delete-btn" data-delete-notif="${escapeHtml(n.id)}" aria-label="حذف الإشعار">حذف</button>
                    </div>
                  </div>
                  <div class="notif-item-body">
                    <p>${formatNotificationText(n.message)}</p>
                    ${extraHtml}
                    <small class="muted-text">${escapeHtml(timeStr)}</small>
                  </div>
                </div>
              `;
            })
            .join('')
        : '<div class="empty-state">لا توجد إشعارات مطابقة للتصفية الحالية.</div>';
    }
  }

  function renderAdmin() {
    const adminDonations = document.getElementById('admin-donations-list');
    const adminNeeds = document.getElementById('admin-needs-list');
    const adminUsers = document.getElementById('admin-users-list');
    const adminReports = document.getElementById('admin-reports-list');
    const adminAudit = document.getElementById('admin-audit-list');

    const canAccessAdmin = isAdmin();
    const canAccessLinking = isAdmin() || hasPermission('can_link_donors_needs');

    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.adminTab === adminState.activeTab);
    });

    document.querySelectorAll('[data-admin-section]').forEach((sec) => {
      const secType = sec.dataset.adminSection;
      const tabMatch = adminState.activeTab === 'all' || adminState.activeTab === secType;
      if (secType === 'linking') {
        sec.hidden = !(tabMatch && canAccessLinking);
      } else {
        sec.hidden = !(tabMatch && canAccessAdmin);
      }
    });

    if (!canAccessAdmin && !canAccessLinking) {
      if (adminDonations) adminDonations.innerHTML = '<div class="empty-state">غير مصرح لك بالوصول إلى لوحة الإدارة.</div>';
      if (adminNeeds) adminNeeds.innerHTML = '';
      if (adminUsers) adminUsers.innerHTML = '';
      if (adminReports) adminReports.innerHTML = '';
      if (adminAudit) adminAudit.innerHTML = '';
      return;
    }

    if (canAccessLinking) {
      renderAdminLinking();
    }

    if (!canAccessAdmin) {
      return;
    }

    const donQuery = adminState.filters.donationsSearch.trim().toLowerCase();
    const donFilter = adminState.filters.donationsFilter;
    const filteredDonations = state.donations.filter((d) => {
      if (donFilter === 'visible' && d.hidden) return false;
      if (donFilter === 'hidden' && !d.hidden) return false;
      if (donFilter === 'expired' && !isDonationExpired(d)) return false;
      if (donQuery) {
        const hay = `${d.title} ${d.type} ${d.governorate} ${d.district}`.toLowerCase();
        if (!hay.includes(donQuery)) return false;
      }
      return true;
    });

    adminDonations.innerHTML = filteredDonations.length
      ? filteredDonations
          .map(
            (d) => `
            <div class="admin-row ${d.hidden ? 'is-hidden' : ''}">
              <div>
                <strong>${escapeHtml(d.title)}</strong>
                <div class="card-meta">
                  <span>${escapeHtml(d.type)}</span>
                  <span>📍 ${escapeHtml(d.governorate)} - ${escapeHtml(d.district)}</span>
                  <span>المتاح: ${getAvailableDonationQuantity(d)}/${Number(d.quantity)}</span>
                  ${isDonationExpired(d) ? '<span class="badge badge-danger">منتهي</span>' : ''}
                  ${d.hidden ? '<span class="badge badge-danger">مخفي</span>' : ''}
                </div>
                ${d.locationDetails ? `<small class="hint">الموقع التفصيلي: ${escapeHtml(d.locationDetails)}</small>` : ''}
              </div>
              <div class="admin-controls">
                <button type="button" class="btn btn-ghost btn-sm" data-admin-toggle-donation="${escapeHtml(d.id)}">
                  ${d.hidden ? 'إظهار' : 'إخفاء'}
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-donation="${escapeHtml(d.id)}">حذف</button>
              </div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">لا توجد تبرعات مطابقة للتصفية الحالية.</div>';

    const needQuery = adminState.filters.needsSearch.trim().toLowerCase();
    const needFilter = adminState.filters.needsFilter;
    const filteredNeeds = state.needs.filter((n) => {
      if (needFilter === 'visible' && n.hidden) return false;
      if (needFilter === 'hidden' && !n.hidden) return false;
      if (needFilter !== 'all' && needFilter !== 'visible' && needFilter !== 'hidden' && n.status !== needFilter) return false;
      if (needQuery) {
        const hay = `${n.title || ''} ${n.type} ${n.description} ${n.governorate} ${n.district}`.toLowerCase();
        if (!hay.includes(needQuery)) return false;
      }
      return true;
    });

    adminNeeds.innerHTML = filteredNeeds.length
      ? filteredNeeds
          .map(
            (n) => `
            <div class="admin-row ${n.hidden ? 'is-hidden' : ''}">
              <div>
                <strong>${escapeHtml(n.title || n.type)} — ${escapeHtml(n.governorate)} (${escapeHtml(n.district)})</strong>
                <p class="card-desc">${escapeHtml(n.description)}</p>
                <div class="card-meta">
                  <span class="badge ${getUrgencyBadgeClass(n.urgency)}">${escapeHtml(n.urgency)}</span>
                  <span class="badge ${getStatusBadgeClass(n.status)}">${escapeHtml(n.status)}</span>
                  <span>الكمية: ${Number(n.fulfilledQuantity)}/${Number(n.quantity)}</span>
                  ${n.hidden ? '<span class="badge badge-danger">مخفي</span>' : ''}
                </div>
                ${n.locationDetails ? `<small class="hint">الموقع التفصيلي: ${escapeHtml(n.locationDetails)}</small>` : ''}
              </div>
              <div class="admin-controls">
                <select aria-label="تغيير حالة الطلب" data-admin-status="${escapeHtml(n.id)}">
                  ${NEED_STATUSES.map(
                    (st) => `<option value="${escapeHtml(st)}" ${n.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`
                  ).join('')}
                </select>
                <button type="button" class="btn btn-ghost btn-sm" data-admin-toggle-need="${escapeHtml(n.id)}">
                  ${n.hidden ? 'إظهار' : 'إخفاء'}
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-need="${escapeHtml(n.id)}">حذف</button>
              </div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">لا توجد احتياجات مطابقة للتصفية الحالية.</div>';

    if (adminUsers) {
      const userQuery = adminState.filters.usersSearch.trim().toLowerCase();
      const roleFilter = adminState.filters.usersRole;
      const filteredUsers = adminState.users.filter((u) => {
        if (roleFilter !== 'all' && u.role !== roleFilter) return false;
        if (userQuery) {
          const hay = `${u.full_name || ''} ${u.phone || ''} ${u.email || ''} ${u.governorate || ''} ${u.district || ''} ${ROLE_LABELS[u.role] || u.role || ''}`.toLowerCase();
          if (!hay.includes(userQuery)) return false;
        }
        return true;
      });

      adminUsers.innerHTML = filteredUsers.length
        ? filteredUsers
            .map((u) => {
              const perms = u.permissions || {};
              const activePermLabels = PERMISSION_DEFINITIONS
                .filter((p) => u.role === 'admin' || perms[p.key] === true)
                .map((p) => p.label);
              const isSuspended = u.account_status === 'suspended';

              const isCurrentSelf = Boolean(authState.user && u.id === authState.user.id);
              return `
              <div class="admin-row ${isSuspended ? 'is-hidden' : ''}">
                <div>
                  <strong>${escapeHtml(u.full_name || 'مستخدم بدون اسم')}</strong>
                  <div class="card-meta">
                    <span class="badge badge-primary">${escapeHtml(ROLE_LABELS[u.role] || u.role)}</span>
                    <span class="badge ${isSuspended ? 'badge-danger' : 'badge-secondary'}">${isSuspended ? 'موقوف' : 'نشط'}</span>
                    ${u.phone ? `<span dir="ltr">📱 ${escapeHtml(u.phone)}</span>` : ''}
                    ${u.email ? `<span dir="ltr">✉️ ${escapeHtml(u.email)}</span>` : ''}
                    ${u.governorate ? `<span>📍 ${escapeHtml(u.governorate)}${u.district ? ` - ${escapeHtml(u.district)}` : ''}</span>` : ''}
                    <span>تاريخ التسجيل: ${u.created_at ? escapeHtml(u.created_at.slice(0, 10)) : '—'}</span>
                  </div>
                  ${
                    activePermLabels.length
                      ? `<small class="hint">الصلاحيات: ${escapeHtml(activePermLabels.join(' • '))}</small>`
                      : '<small class="hint">لا توجد صلاحيات إضافية مفعّلة.</small>'
                  }
                </div>
                <div class="admin-controls">
                  <button type="button" class="btn btn-secondary btn-sm" data-admin-edit-member="${escapeHtml(u.id)}">معاينة وتعديل / الصلاحيات</button>
                  ${
                    u.role !== 'admin'
                      ? `<button type="button" class="btn btn-ghost btn-sm" data-admin-open-reset-pw="${escapeHtml(u.id)}" data-member-name="${escapeHtml(u.full_name || 'عضو')}" data-member-phone="${escapeHtml(u.phone || '')}" data-report-id="">تعيين كلمة مرور</button>`
                      : ''
                  }
                  <select aria-label="تغيير دور المستخدم" data-admin-user-role="${escapeHtml(u.id)}">
                    ${Object.entries(ROLE_LABELS)
                      .map(([val, label]) => `<option value="${escapeHtml(val)}" ${u.role === val ? 'selected' : ''}>${escapeHtml(label)}</option>`)
                      .join('')}
                  </select>
                  ${!isCurrentSelf ? `<button type="button" class="btn btn-danger btn-sm" data-admin-delete-member="${escapeHtml(u.id)}">حذف العضو</button>` : ''}
                </div>
              </div>
            `;
            })
            .join('')
        : '<div class="empty-state">لا يوجد مستخدمون مطابقون للتصفية الحالية.</div>';
    }

    if (adminReports) {
      const allReports = adminState.reports || [];
      const totalRep = allReports.length;
      const pendingRep = allReports.filter((r) => r.status === 'open' || r.status === 'in_review').length;
      const resolvedRep = allReports.filter((r) => r.status === 'resolved').length;
      const dismissedRep = allReports.filter((r) => r.status === 'dismissed').length;

      const kpiTotal = document.getElementById('reports-stat-total');
      const kpiPending = document.getElementById('reports-stat-pending');
      const kpiResolved = document.getElementById('reports-stat-resolved');
      const kpiDismissed = document.getElementById('reports-stat-dismissed');
      if (kpiTotal) kpiTotal.textContent = String(totalRep);
      if (kpiPending) kpiPending.textContent = String(pendingRep);
      if (kpiResolved) kpiResolved.textContent = String(resolvedRep);
      if (kpiDismissed) kpiDismissed.textContent = String(dismissedRep);

      if (!adminState.reportsReady) {
        adminReports.innerHTML = '<div class="empty-state">جدول البلاغات غير مفعّل بعد في قاعدة البيانات. يرجى مراجعة وتنفيذ <code>supabase/phase4_admin_reports_audit.sql</code>.</div>';
      } else {
        const repFilter = adminState.filters.reportsFilter;
        const repType = adminState.filters.reportsType;
        const repQuery = (adminState.filters.reportsSearch || '').trim().toLowerCase();

        const REPORT_STATUS_LABELS = {
          open: 'جديد / مفتوح',
          in_review: 'قيد المراجعة',
          resolved: 'تمت المعالجة',
          dismissed: 'مرفوض'
        };
        const REPORT_TARGET_META = {
          donation: { label: 'بلاغ على تبرع', cls: 'report-target-donation' },
          need: { label: 'بلاغ على احتياج', cls: 'report-target-need' },
          user: { label: 'بلاغ على عضو', cls: 'report-target-user' },
          volunteer: { label: 'بلاغ على متطوع', cls: 'report-target-other' },
          other: { label: 'بلاغ عام / أخرى', cls: 'report-target-other' }
        };

        const filteredReports = allReports.filter((r) => {
          if (repFilter === 'pending') {
            if (r.status !== 'open' && r.status !== 'in_review') return false;
          } else if (repFilter !== 'all' && r.status !== repFilter) {
            return false;
          }
          if (repType !== 'all' && r.target_type !== repType) return false;
          if (repQuery) {
            const hay = `${r.reason || ''} ${r.details || ''} ${r.reporter_name || ''} ${r.reporter_phone || ''} ${r.target_title || ''} ${r.admin_action || ''}`.toLowerCase();
            if (!hay.includes(repQuery)) return false;
          }
          return true;
        });

        adminReports.innerHTML = filteredReports.length
          ? filteredReports
              .map((r) => {
                const tMeta = REPORT_TARGET_META[r.target_type] || REPORT_TARGET_META.other;
                const statusBadgeCls =
                  r.status === 'resolved'
                    ? 'badge-primary'
                    : r.status === 'dismissed'
                      ? 'badge-neutral'
                      : 'badge-danger';
                const canPreview = Boolean(r.target_id && ['donation', 'need', 'user'].includes(r.target_type));
                const canHide = Boolean(r.target_id && ['donation', 'need'].includes(r.target_type));
                const canSuspend = Boolean(r.target_id && r.target_type === 'user');

                return `
                  <div class="admin-row report-card">
                    <div class="report-card-top">
                      <div class="report-badges">
                        <strong class="report-title">${escapeHtml(r.reason)}</strong>
                        <span class="report-target-badge ${escapeHtml(tMeta.cls)}">${escapeHtml(tMeta.label)}</span>
                        <span class="badge ${statusBadgeCls}">${escapeHtml(REPORT_STATUS_LABELS[r.status] || r.status)}</span>
                      </div>
                      <span class="report-date">🕒 ${escapeHtml(formatArabicDateTime(r.created_at))}</span>
                    </div>

                    <div class="report-meta-strip">
                      ${r.details ? `<span class="report-desc-inline">${escapeHtml(r.details)}</span>` : ''}
                      <span><strong>المُبلِّغ:</strong> ${escapeHtml(r.reporter_name || 'مستخدم')}${r.reporter_phone ? ` (<span dir="ltr">${escapeHtml(r.reporter_phone)}</span>)` : ''}</span>
                      <span><strong>العنصر:</strong> ${escapeHtml(r.target_title || 'غير محدد')}</span>
                      ${r.reviewed_by_name ? `<span><strong>المراجع:</strong> ${escapeHtml(r.reviewed_by_name)}</span>` : ''}
                      ${r.admin_action ? `<span><strong>الإجراء:</strong> ${escapeHtml(r.admin_action)}</span>` : ''}
                    </div>

                    <div class="report-actions-bar">
                      <select aria-label="حالة البلاغ" id="report-status-${escapeHtml(r.id)}">
                        ${Object.entries(REPORT_STATUS_LABELS)
                          .map(([val, label]) => `<option value="${escapeHtml(val)}" ${r.status === val ? 'selected' : ''}>${escapeHtml(label)}</option>`)
                          .join('')}
                      </select>
                      <input type="text" id="report-action-${escapeHtml(r.id)}" value="${escapeHtml(r.admin_action || '')}" placeholder="ملاحظة / إجراء إداري..." aria-label="الإجراء الإداري" />
                      ${canPreview ? `<button type="button" class="btn btn-secondary btn-sm" data-preview-report-target="${escapeHtml(r.target_id)}" data-target-type="${escapeHtml(r.target_type)}">معاينة</button>` : ''}
                      ${canHide ? `<button type="button" class="btn btn-ghost btn-sm" data-report-quick-action="${escapeHtml(r.id)}" data-action="hide_target">إخفاء</button>` : ''}
                      ${canSuspend ? `<button type="button" class="btn btn-ghost btn-sm" data-report-quick-action="${escapeHtml(r.id)}" data-action="suspend_user">إيقاف</button>` : ''}
                      <button type="button" class="btn btn-primary btn-sm" data-admin-review-report="${escapeHtml(r.id)}">حفظ</button>
                      <button type="button" class="btn btn-danger btn-sm" data-admin-delete-report="${escapeHtml(r.id)}">حذف</button>
                    </div>
                  </div>
                `;
              })
              .join('')
          : '<div class="empty-state">لا توجد بلاغات مطابقة للتصفية الحالية.</div>';
      }
    }

    if (adminAudit) {
      if (!adminState.auditReady) {
        adminAudit.innerHTML = '<div class="empty-state">سجل التدقيق غير مفعّل بعد في قاعدة البيانات. يرجى مراجعة وتنفيذ <code>supabase/phase4_admin_reports_audit.sql</code>.</div>';
      } else {
        const filteredLogs = getFilteredAuditLogs();
        adminAudit.innerHTML = filteredLogs.length
          ? filteredLogs
              .map((log) => {
                const meta = getAuditActionMeta(log.action);
                const entityLabel = AUDIT_ENTITY_LABELS[log.target_table] || log.target_table || 'النظام';
                const actorName = log.actor_name || 'النظام';
                const actorRoleLabel = log.actor_role && ROLE_LABELS[log.actor_role] ? ROLE_LABELS[log.actor_role] : '';
                const actorText = actorRoleLabel ? `${actorName} (${actorRoleLabel})` : actorName;
                const detailsTags = formatAuditDetails(log.details || {}, log);

                return `
                  <div class="admin-row audit-card">
                    <div style="width:100%;">
                      <div class="audit-card-head">
                        <span class="audit-badge ${escapeHtml(meta.badgeClass)}">${meta.icon} ${escapeHtml(meta.label)}</span>
                        <span class="audit-entity-tag">${escapeHtml(entityLabel)}</span>
                        <span class="muted-text" style="margin-inline-start:auto;font-size:0.8rem;">🕒 ${escapeHtml(formatArabicDateTime(log.created_at))}</span>
                      </div>
                      <div class="audit-details-tags">
                        <span class="audit-detail-pill"><strong>المنفّذ:</strong> ${escapeHtml(actorText)}</span>
                        ${detailsTags
                          .map((item) => `<span class="audit-detail-pill"><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.value)}</span>`)
                          .join('')}
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')
          : '<div class="empty-state">لا توجد سجلات تدقيق مطابقة للتصفية الحالية.</div>';
      }
    }
  }

  const AUDIT_ACTION_META = {
    need_status_changed: { label: 'تغيير حالة احتياج', icon: '🔄', badgeClass: 'audit-badge-edit', category: 'content' },
    need_deleted: { label: 'حذف طلب احتياج', icon: '🗑️', badgeClass: 'audit-badge-delete', category: 'content' },
    need_hidden: { label: 'إخفاء احتياج', icon: '🙈', badgeClass: 'audit-badge-delete', category: 'content' },
    need_shown: { label: 'إظهار احتياج', icon: '👁️', badgeClass: 'audit-badge-add', category: 'content' },
    donation_deleted: { label: 'حذف تبرع', icon: '🗑️', badgeClass: 'audit-badge-delete', category: 'content' },
    donation_status_changed: { label: 'تحديث حالة تبرع', icon: '🔄', badgeClass: 'audit-badge-edit', category: 'content' },
    donation_hidden: { label: 'إخفاء تبرع', icon: '🙈', badgeClass: 'audit-badge-delete', category: 'content' },
    donation_shown: { label: 'إظهار تبرع', icon: '👁️', badgeClass: 'audit-badge-add', category: 'content' },
    report_reviewed: { label: 'مراجعة بلاغ', icon: '🛡️', badgeClass: 'audit-badge-edit', category: 'reports' },
    report_deleted: { label: 'حذف بلاغ', icon: '🗑️', badgeClass: 'audit-badge-delete', category: 'reports' },
    reports_bulk_deleted: { label: 'تنظيف البلاغات', icon: '🧹', badgeClass: 'audit-badge-delete', category: 'reports' },
    report_action_taken: { label: 'إجراء فوري على بلاغ', icon: '⚡', badgeClass: 'audit-badge-add', category: 'reports' },
    contact_message_replied: { label: 'الرد على رسالة تواصل', icon: '💬', badgeClass: 'audit-badge-add', category: 'reports' },
    contribution_approved: { label: 'اعتماد مساهمة', icon: '✅', badgeClass: 'audit-badge-add', category: 'contributions' },
    contribution_rejected: { label: 'رفض مساهمة', icon: '❌', badgeClass: 'audit-badge-delete', category: 'contributions' },
    donor_need_linked: { label: 'ربط متبرع بصاحب احتياج', icon: '🤝', badgeClass: 'audit-badge-add', category: 'contributions' },
    mediation_ticket_created: { label: 'إنشاء تذكرة وساطة', icon: '🎫', badgeClass: 'audit-badge-add', category: 'contributions' },
    mediation_ticket_updated: { label: 'تحديث تذكرة وساطة', icon: '🔄', badgeClass: 'audit-badge-edit', category: 'contributions' },
    admin_member_profile_updated: { label: 'تعديل بيانات عضو', icon: '✏️', badgeClass: 'audit-badge-edit', category: 'members' },
    member_permissions_updated: { label: 'تحديث صلاحيات عضو', icon: '🔐', badgeClass: 'audit-badge-edit', category: 'members' },
    profile_role_changed: { label: 'تغيير دور عضو', icon: '👤', badgeClass: 'audit-badge-edit', category: 'members' },
    admin_member_deleted: { label: 'حذف حساب عضو', icon: '🚫', badgeClass: 'audit-badge-delete', category: 'members' },
    admin_password_reset: { label: 'تعيين كلمة مرور لعضو', icon: '🔑', badgeClass: 'audit-badge-edit', category: 'members' },
    audit_logs_cleaned: { label: 'تنظيف سجل التدقيق', icon: '🧹', badgeClass: 'audit-badge-delete', category: 'reports' }
  };

  const AUDIT_ENTITY_LABELS = {
    needs: 'الاحتياجات',
    donations: 'التبرعات',
    profiles: 'الأعضاء والصلاحيات',
    reports: 'البلاغات',
    need_contributions: 'المساهمات',
    donor_need_links: 'ربط المتبرعين',
    mediation_tickets: 'تذاكر الوساطة',
    audit_logs: 'سجل التدقيق',
    donation_claims: 'حجوزات التبرعات'
  };

  function getAuditActionMeta(action) {
    return (
      AUDIT_ACTION_META[action] || {
        label: action || 'عملية إدارية',
        icon: '📋',
        badgeClass: 'audit-badge-edit',
        category: 'reports'
      }
    );
  }

  function formatArabicDateTime(isoStr) {
    if (!isoStr) return '—';
    try {
      const date = new Date(isoStr);
      if (Number.isNaN(date.getTime())) return String(isoStr).replace('T', ' ').slice(0, 19);
      return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    } catch {
      return String(isoStr).replace('T', ' ').slice(0, 19);
    }
  }

  function formatAuditDetails(details) {
    if (!details || typeof details !== 'object') return [];
    const items = [];

    if (details.title) items.push({ label: 'العنوان', value: String(details.title) });
    if (details.full_name) items.push({ label: 'الاسم', value: String(details.full_name) });
    if (details.phone) items.push({ label: 'الجوال', value: String(details.phone) });

    if (details.old_status && details.new_status) {
      items.push({ label: 'تغيير الحالة', value: `${details.old_status} ← ${details.new_status}` });
    } else if (details.status) {
      const statusMap = { open: 'مفتوح', in_review: 'قيد المراجعة', resolved: 'تمت المعالجة', dismissed: 'مرفوض' };
      items.push({ label: 'الحالة', value: statusMap[details.status] || String(details.status) });
    }

    if (details.old_role && details.new_role) {
      items.push({
        label: 'تغيير الدور',
        value: `${ROLE_LABELS[details.old_role] || details.old_role} ← ${ROLE_LABELS[details.new_role] || details.new_role}`
      });
    } else if (details.role) {
      items.push({ label: 'الدور', value: ROLE_LABELS[details.role] || String(details.role) });
    }

    if (details.account_status) {
      items.push({ label: 'حالة الحساب', value: details.account_status === 'suspended' ? 'موقوف' : 'نشط' });
    }

    if (typeof details.hidden === 'boolean') {
      items.push({ label: 'الظهور', value: details.hidden ? 'مخفي' : 'ظاهر' });
    }

    if (details.amount !== undefined) {
      items.push({ label: 'الكمية', value: String(details.amount) });
    }

    if (details.decision) {
      items.push({ label: 'القرار', value: details.decision === 'approved' ? 'موافقة واعتماد' : 'رفض' });
    }

    if (details.admin_action) {
      items.push({ label: 'الإجراء الإداري', value: String(details.admin_action) });
    }

    if (details.channel) {
      const chMap = { in_app: 'إشعار داخل التطبيق', whatsapp: 'واتساب', copy: 'نسخ البطاقة' };
      items.push({ label: 'قناة الإرسال', value: chMap[details.channel] || String(details.channel) });
    }

    if (details.deleted_count !== undefined) {
      items.push({ label: 'السجلات المحذوفة', value: `${details.deleted_count} سجل (أقدم من ${details.days_old ?? 30} يوم)` });
    }

    const permKeys = PERMISSION_DEFINITIONS.filter((p) => details[p.key] === true).map((p) => p.label);
    if (permKeys.length) {
      items.push({ label: 'الصلاحيات المفعّلة', value: permKeys.join('، ') });
    } else if (Object.keys(details).some((k) => k.startsWith('can_'))) {
      items.push({ label: 'الصلاحيات', value: 'تم إلغاء جميع الصلاحيات الإضافية' });
    }

    return items;
  }

  function getFilteredAuditLogs() {
    const query = (adminState.filters.auditSearch || '').trim().toLowerCase();
    const category = adminState.filters.auditCategory || 'all';

    return (adminState.auditLogs || []).filter((log) => {
      const meta = getAuditActionMeta(log.action);
      if (category !== 'all' && meta.category !== category) return false;
      if (query) {
        const entityLabel = AUDIT_ENTITY_LABELS[log.target_table] || log.target_table || '';
        const detailsText = formatAuditDetails(log.details || {})
          .map((d) => `${d.label} ${d.value}`)
          .join(' ');
        const hay = `${meta.label} ${entityLabel} ${log.actor_name || ''} ${detailsText}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function exportAuditLogs(format) {
    const logs = getFilteredAuditLogs();
    if (!logs.length) {
      showToast('لا توجد سجلات مطابقة للتصدير.', 'error');
      return;
    }

    const mapped = logs.map((log) => {
      const meta = getAuditActionMeta(log.action);
      const detailsText = formatAuditDetails(log.details || {})
        .map((d) => `${d.label}: ${d.value}`)
        .join(' | ');
      return {
        العملية: meta.label,
        القسم: AUDIT_ENTITY_LABELS[log.target_table] || log.target_table || '',
        المنفذ: log.actor_name || 'النظام',
        الدور: ROLE_LABELS[log.actor_role] || log.actor_role || '',
        التفاصيل: detailsText,
        التاريخ: formatArabicDateTime(log.created_at)
      };
    });

    let content = '';
    let mime = 'application/json;charset=utf-8';
    let ext = 'json';

    if (format === 'csv') {
      const headers = Object.keys(mapped[0]);
      const escapeCsv = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
      const rows = [headers.map(escapeCsv).join(','), ...mapped.map((row) => headers.map((h) => escapeCsv(row[h])).join(','))];
      content = '\uFEFF' + rows.join('\n');
      mime = 'text/csv;charset=utf-8';
      ext = 'csv';
    } else {
      content = JSON.stringify(mapped, null, 2);
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `takafol-audit-logs-${new Date().toISOString().slice(0, 10)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`تم تصدير ${mapped.length} سجل تدقيق بصيغة ${ext.toUpperCase()}.`, 'success');
  }

  async function clearOldAuditLogs() {
    if (!isAdmin() || !ensureCloudClient()) return;
    const daysInput = window.prompt('أدخل عدد الأيام لتنظيف السجلات الأقدم منها (مثلاً 30 يومًا، أو 0 لتنظيف كل السجلات السابقة):', '30');
    if (daysInput === null) return;

    const days = Number(daysInput.trim());
    if (!Number.isFinite(days) || days < 0) {
      showToast('يرجى إدخال عدد أيام صحيح (0 أو أكثر).', 'error');
      return;
    }

    if (!window.confirm(`هل أنت متأكد من حذف سجلات التدقيق الأقدم من ${days} يوم؟ لا يمكن التراجع عن هذا الإجراء.`)) {
      return;
    }

    try {
      const { data, error } = await window.supabaseClient.rpc('admin_clear_old_audit_logs', {
        p_days_old: Math.floor(days)
      });
      if (error) {
        showToast(`تعذر تنظيف السجلات: ${error.message}`, 'error');
        return;
      }
      const count = data?.deleted_count ?? 0;
      showToast(`تم تنظيف ${count} سجل قديم بنجاح.`, 'success');
      await loadAdminCloudData();
      renderAdmin();
    } catch (err) {
      console.error('clearOldAuditLogs error:', err);
      notifyCloudError();
    }
  }

  async function adminDeleteMember(userId) {
    if (!isAdmin() || !ensureCloudClient()) return;
    if (authState.user && userId === authState.user.id) {
      showToast('لا يمكنك حذف حسابك الشخصي أثناء تسجيل الدخول.', 'error');
      return;
    }

    const member = adminState.users.find((u) => u.id === userId);
    const memberLabel = member?.full_name || member?.phone || 'هذا العضو';
    const confirmed = window.confirm(
      `تحذير: هل أنت متأكد من حذف حساب "${memberLabel}" نهائياً؟\n\nسيتم إزالة بيانات العضو وحسابه من النظام بالكامل ولن يمكن التراجع عن ذلك.`
    );
    if (!confirmed) return;

    try {
      const { error } = await window.supabaseClient.rpc('admin_delete_member', {
        p_target_user_id: userId
      });
      if (error) {
        showToast(`تعذر حذف العضو: ${error.message}`, 'error');
        return;
      }
      showToast(`تم حذف حساب "${memberLabel}" نهائياً وتسجيل العملية في سجل التدقيق.`, 'success');
      await loadCloudState();
    } catch (err) {
      console.error('adminDeleteMember error:', err);
      notifyCloudError();
    }
  }

  function previewReportedTarget(targetType, targetId) {
    if (!targetId) {
      showToast('لا يوجد عنصر مرتبط بهذا البلاغ للمعاينة.', 'error');
      return;
    }

    if (targetType === 'donation') {
      const exists = state.donations.some((d) => d.id === targetId);
      if (!exists) {
        showToast('التبرع المُبلَّغ عنه غير موجود أو تم حذفه.', 'error');
        return;
      }
      openDonationModal(targetId);
      return;
    }

    if (targetType === 'user') {
      const exists = adminState.users.some((u) => u.id === targetId);
      if (!exists) {
        showToast('العضو المُبلَّغ عنه غير موجود أو تم حذفه.', 'error');
        return;
      }
      openAdminMemberModal(targetId);
      return;
    }

    if (targetType === 'need') {
      const n = state.needs.find((item) => item.id === targetId);
      if (!n) {
        showToast('الاحتياج المُبلَّغ عنه غير موجود أو تم حذفه.', 'error');
        return;
      }
      const modal = document.getElementById('detail-modal');
      const body = document.getElementById('detail-modal-body');
      if (!modal || !body) return;
      const safeImg = sanitizeImageUrl(n.image);
      body.innerHTML = `
        ${safeImg ? `<img class="detail-img" src="${escapeHtml(safeImg)}" alt="${escapeHtml(n.title)}" />` : ''}
        <span class="badge ${getUrgencyBadgeClass(n.urgency)}">${escapeHtml(n.urgency)}</span>
        <span class="badge ${getStatusBadgeClass(n.status)}">${escapeHtml(n.status)}</span>
        <h2 id="detail-modal-title" style="margin-top:8px;">${escapeHtml(n.title || n.type)}</h2>
        <p style="color:var(--muted);margin-bottom:12px;">${escapeHtml(n.description)}</p>
        <div class="card-meta" style="margin-bottom:12px;">
          <span>النوع: ${escapeHtml(n.type)}</span>
          <span>📍 ${escapeHtml(n.governorate)} - ${escapeHtml(n.district)}</span>
          <span>الكمية: ${Number(n.fulfilledQuantity)}/${Number(n.quantity)}</span>
        </div>
        ${n.locationDetails ? `<div class="location-details-box"><strong>الموقع التفصيلي</strong>${escapeHtml(n.locationDetails)}</div>` : ''}
      `;
      modal.hidden = false;
    }
  }

  async function adminDeleteReport(reportId) {
    if (!isAdmin() || !ensureCloudClient()) return;
    if (!window.confirm('هل أنت متأكد من حذف هذا البلاغ نهائياً؟')) return;

    try {
      const { error } = await window.supabaseClient.rpc('admin_delete_report', {
        p_report_id: reportId
      });
      if (error) {
        showToast(`تعذر حذف البلاغ: ${error.message}`, 'error');
        return;
      }
      showToast('تم حذف البلاغ وتحديث الإحصائيات.', 'success');
      await loadAdminCloudData();
      renderAdmin();
    } catch (err) {
      console.error('adminDeleteReport error:', err);
      notifyCloudError();
    }
  }

  async function adminBulkDeleteReports(scope) {
    if (!isAdmin() || !ensureCloudClient()) return;
    const msg =
      scope === 'all'
        ? 'تحذير شديد: هل أنت متأكد من حذف جميع البلاغات بالكامل وتفريغ القائمة؟ لا يمكن التراجع عن هذا الإجراء.'
        : 'هل أنت متأكد من حذف جميع البلاغات المنتهية (تمت المعالجة والمرفوضة) مع الإبقاء على البلاغات قيد المراجعة؟';
    if (!window.confirm(msg)) return;

    try {
      const { data, error } = await window.supabaseClient.rpc('admin_bulk_delete_reports', {
        p_scope: scope
      });
      if (error) {
        showToast(`تعذر حذف البلاغات: ${error.message}`, 'error');
        return;
      }
      const count = data?.deleted_count ?? 0;
      showToast(`تم حذف ${count} بلاغ بنجاح.`, 'success');
      await loadAdminCloudData();
      renderAdmin();
    } catch (err) {
      console.error('adminBulkDeleteReports error:', err);
      notifyCloudError();
    }
  }

  async function adminTakeReportAction(reportId, action) {
    if (!isAdmin() || !ensureCloudClient()) return;
    const confirmMsg =
      action === 'suspend_user'
        ? 'هل أنت متأكد من إيقاف حساب العضو المُبلَّغ عنه واعتماد البلاغ؟'
        : 'هل أنت متأكد من إخفاء العنصر المُبلَّغ عنه فوراً واعتماد البلاغ؟';
    if (!window.confirm(confirmMsg)) return;

    const noteInput = document.getElementById(`report-action-${reportId}`);
    const adminNotes = noteInput ? noteInput.value.trim() : '';

    try {
      const { error } = await window.supabaseClient.rpc('admin_take_report_action', {
        p_report_id: reportId,
        p_action: action,
        p_admin_notes: adminNotes
      });
      if (error) {
        showToast(`تعذر تنفيذ الإجراء: ${error.message}`, 'error');
        return;
      }
      showToast('تم تنفيذ الإجراء واعتماد البلاغ بنجاح.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('adminTakeReportAction error:', err);
      notifyCloudError();
    }
  }

  function openAdminMemberModal(userId) {
    if (!isAdmin()) return;
    const member = adminState.users.find((u) => u.id === userId);
    if (!member) {
      showToast('تعذر العثور على بيانات العضو.', 'error');
      return;
    }

    const modal = document.getElementById('admin-member-modal');
    if (!modal) return;

    document.getElementById('admin-member-id').value = member.id;
    document.getElementById('admin-member-name').value = member.full_name || '';
    document.getElementById('admin-member-phone').value = member.phone || '';
    document.getElementById('admin-member-role').value = member.role || 'user';
    document.getElementById('admin-member-status').value = member.account_status || 'active';

    const emailInfo = document.getElementById('admin-member-email-info');
    if (emailInfo) {
      emailInfo.textContent = member.email
        ? `البريد الإلكتروني المسجل: ${member.email}`
        : 'حساب مسجل برقم الجوال (بدون بريد إلكتروني خارجي)';
    }

    const govSel = document.getElementById('admin-member-gov');
    const distSel = document.getElementById('admin-member-district');
    if (govSel && distSel) {
      populateGovernorates(govSel, false);
      govSel.value = member.governorate || '';
      populateDistricts(govSel.value, distSel, false);
      distSel.value = member.district || '';
    }

    const permsContainer = document.getElementById('admin-member-permissions-list');
    if (permsContainer) {
      const memberPerms = member.permissions || {};
      permsContainer.innerHTML = PERMISSION_DEFINITIONS.map((perm) => {
        const checked = member.role === 'admin' || memberPerms[perm.key] === true;
        return `
          <label class="permission-toggle-row">
            <div>
              <span>${escapeHtml(perm.label)}</span>
              <small>${escapeHtml(perm.description)}</small>
            </div>
            <input type="checkbox" data-member-perm-key="${escapeHtml(perm.key)}" ${checked ? 'checked' : ''} ${member.role === 'admin' ? 'disabled' : ''} />
          </label>
        `;
      }).join('');
    }

    modal.hidden = false;
  }

  function closeAdminMemberModal() {
    const modal = document.getElementById('admin-member-modal');
    if (modal) modal.hidden = true;
  }

  async function handleAdminMemberSave(e) {
    e.preventDefault();
    if (!isAdmin() || !ensureCloudClient()) return;

    const targetId = document.getElementById('admin-member-id').value;
    const fullName = document.getElementById('admin-member-name').value.trim();
    const rawPhone = document.getElementById('admin-member-phone').value.trim();
    const governorate = document.getElementById('admin-member-gov').value;
    const district = document.getElementById('admin-member-district').value;
    const role = document.getElementById('admin-member-role').value;
    const accountStatus = document.getElementById('admin-member-status').value;

    if (!fullName) {
      showToast('يرجى إدخال الاسم الكامل للعضو.', 'error');
      return;
    }

    let formattedPhone = '';
    if (rawPhone) {
      const phoneCheck = normalizePhoneNumber(rawPhone);
      if (!phoneCheck.valid) {
        showToast(phoneCheck.error, 'error');
        return;
      }
      formattedPhone = phoneCheck.formatted;
    }

    const btn = document.getElementById('admin-member-save-btn');
    if (btn) btn.disabled = true;

    try {
      const { error } = await window.supabaseClient.rpc('admin_update_member_profile', {
        p_target_user_id: targetId,
        p_full_name: fullName,
        p_phone: formattedPhone,
        p_governorate: governorate,
        p_district: district,
        p_role: role,
        p_account_status: accountStatus
      });

      if (error) {
        showToast(`تعذر حفظ بيانات العضو: ${error.message}`, 'error');
        return;
      }

      showToast('تم تحديث بيانات العضو بنجاح.', 'success');
      await loadAdminCloudData();
      renderAdmin();
      openAdminMemberModal(targetId);
    } catch (err) {
      console.error('handleAdminMemberSave error:', err);
      notifyCloudError();
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function handleAdminMemberSavePermissions() {
    if (!isAdmin() || !ensureCloudClient()) return;
    const targetId = document.getElementById('admin-member-id').value;
    if (!targetId) return;

    const permissionsPayload = {};
    document.querySelectorAll('[data-member-perm-key]').forEach((chk) => {
      permissionsPayload[chk.dataset.memberPermKey] = Boolean(chk.checked);
    });

    const btn = document.getElementById('admin-member-save-perms-btn');
    if (btn) btn.disabled = true;

    try {
      const { error } = await window.supabaseClient.rpc('admin_set_member_permissions', {
        p_target_user_id: targetId,
        p_permissions: permissionsPayload
      });

      if (error) {
        showToast(`تعذر حفظ الصلاحيات: ${error.message}`, 'error');
        return;
      }

      showToast('تم حفظ صلاحيات العضو بنجاح.', 'success');
      await loadAdminCloudData();
      renderAdmin();
    } catch (err) {
      console.error('handleAdminMemberSavePermissions error:', err);
      notifyCloudError();
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  const TICKET_STATUS_LABELS = {
    new: 'جديد',
    coordinating: 'جاري التنسيق',
    in_transit: 'في طريق التسليم',
    delivered: 'تم التسليم بنجاح',
    cancelled: 'ملغي'
  };

  const DELIVERY_MODE_LABELS = {
    admin_volunteer: 'عبر متطوع / فريق تكافل',
    neutral_point: 'نقطة تسليم محايدة',
    direct_consented: 'تواصل مباشر بموافقة الطرفين'
  };

  function buildWhatsAppHref(phone, text) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    return digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  function renderAdminLinking() {
    const donorSel = document.getElementById('link-donor-select');
    const donationSel = document.getElementById('link-donation-select');
    const needSel = document.getElementById('link-need-select');
    const historyEl = document.getElementById('admin-links-history');
    const smartListEl = document.getElementById('admin-smart-matches-list');
    const ticketsListEl = document.getElementById('admin-mediation-tickets-list');

    if (donorSel && donationSel && needSel) {
      const prevDonor = donorSel.value;
      const prevDonation = donationSel.value;
      const prevNeed = needSel.value;

      const donors = adminState.linking.donors || [];
      const donations = adminState.linking.donations || [];
      const needs = adminState.linking.needs || [];

      donorSel.innerHTML =
        '<option value="">-- اختر متبرعًا --</option>' +
        donors
          .map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.full_name)} ${d.phone ? `(${escapeHtml(d.phone)})` : ''} — ${escapeHtml(ROLE_LABELS[d.role] || d.role)}</option>`)
          .join('');
      if (prevDonor) donorSel.value = prevDonor;

      const filteredDonations = prevDonor ? donations.filter((don) => don.donor_id === prevDonor) : donations;
      const donationsToShow = filteredDonations.length ? filteredDonations : donations;
      donationSel.innerHTML =
        '<option value="">-- بدون تبرع محدد --</option>' +
        donationsToShow
          .map((don) => `<option value="${escapeHtml(don.id)}">${escapeHtml(don.title)} (${escapeHtml(don.type)} - ${escapeHtml(don.governorate)})</option>`)
          .join('');
      if (prevDonation) donationSel.value = prevDonation;

      needSel.innerHTML =
        '<option value="">-- اختر احتياجًا --</option>' +
        needs
          .filter((n) => n.status !== 'اكتملت الحاجة')
          .map((n) => {
            const rem = Math.max(0, Number(n.quantity || 1) - Number(n.fulfilled_quantity || 0));
            return `<option value="${escapeHtml(n.id)}">${escapeHtml(n.title)} — ${escapeHtml(n.requester_name)} (${escapeHtml(n.governorate)} • متبقي ${rem})</option>`;
          })
          .join('');
      if (prevNeed) needSel.value = prevNeed;
    }

    if (smartListEl) {
      const matches = adminState.smartMatches || [];
      smartListEl.innerHTML = matches.length
        ? matches
            .map((m) => {
              const isExcellent = m.match_tier === 'excellent';
              const suggestedQty = Math.max(1, Math.min(Number(m.donation_available_qty || 1), Number(m.need_remaining_qty || 1)));
              return `
                <div class="smart-match-card">
                  <div class="smart-match-top">
                    <span class="smart-match-score ${isExcellent ? 'is-excellent' : 'is-good'}">${isExcellent ? '✨ تطابق ممتاز (نفس المديرية)' : '✓ تطابق جيد (نفس المحافظة)'}</span>
                    <span class="badge badge-neutral">${escapeHtml(m.donation_type)}</span>
                  </div>
                  <div class="smart-match-pair">
                    <div>
                      <strong>🎁 ${escapeHtml(m.donation_title)}</strong>
                      <div class="muted-text" style="font-size:0.8rem;">المتبرع: ${escapeHtml(m.donor_name)}</div>
                      <div class="muted-text" style="font-size:0.8rem;">📍 ${escapeHtml(m.donation_governorate)} - ${escapeHtml(m.donation_district)} (متاح: ${Number(m.donation_available_qty)})</div>
                    </div>
                    <span class="smart-match-arrow">⇄</span>
                    <div>
                      <strong>🎯 ${escapeHtml(m.need_title)}</strong>
                      <div class="muted-text" style="font-size:0.8rem;">المستفيد: ${escapeHtml(m.beneficiary_name)}</div>
                      <div class="muted-text" style="font-size:0.8rem;">📍 ${escapeHtml(m.need_governorate)} - ${escapeHtml(m.need_district)} (متبقي: ${Number(m.need_remaining_qty)})</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    data-create-match-ticket="${escapeHtml(m.need_id)}"
                    data-match-donor="${escapeHtml(m.donor_id)}"
                    data-match-donation="${escapeHtml(m.donation_id)}"
                    data-match-qty="${suggestedQty}">
                    إنشاء تذكرة ربط (كمية: ${suggestedQty})
                  </button>
                </div>
              `;
            })
            .join('')
        : '<div class="empty-state">لا توجد تطابقات ذكية مقترحة حاليًا.</div>';
    }

    if (ticketsListEl) {
      if (!adminState.ticketsReady) {
        ticketsListEl.innerHTML = '<div class="empty-state">نظام تذاكر الوساطة يتطلب تنفيذ ملف <code>supabase/phase23_mediation_matching_fulfillment_v2.sql</code> في قاعدة البيانات.</div>';
      } else {
        const q = (adminState.filters.ticketsSearch || '').trim().toLowerCase();
        const stFilter = adminState.filters.ticketsStatus || 'all';
        const filteredTickets = (adminState.mediationTickets || []).filter((t) => {
          if (stFilter !== 'all' && t.status !== stFilter) return false;
          if (q) {
            const hay = `${t.reference_code} ${t.donor_name} ${t.donor_phone} ${t.beneficiary_name} ${t.beneficiary_phone} ${t.need_title} ${t.need_governorate} ${t.need_district}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        ticketsListEl.innerHTML = filteredTickets.length
          ? filteredTickets
              .map((t) => {
                const modeLabel = DELIVERY_MODE_LABELS[t.delivery_mode] || t.delivery_mode;
                const donorWaText =
                  `السلام عليكم أخي الكريم *${t.donor_name}*، معكم إدارة *منصة تكافل*.\n` +
                  `بخصوص تذكرة التنسيق رقم *${t.reference_code}*:\n` +
                  `• الاحتياج: ${t.need_title}\n` +
                  `• الكمية المتعهد بها: ${t.pledged_quantity}\n` +
                  `• طريقة التسليم: ${modeLabel}\n` +
                  (t.neutral_point_details ? `• نقطة التسليم: ${t.neutral_point_details}\n` : '') +
                  `\nنرجو تأكيد جاهزيتكم لإتمام التنسيق. جزاكم الله خيرًا!`;

                const benWaText =
                  `السلام عليكم *${t.beneficiary_name}*، معكم إدارة *منصة تكافل*.\n` +
                  `نبشركم بتوفر مساعدة لطلبكم (*${t.need_title}*) بكمية (${t.pledged_quantity}) ضمن التذكرة رقم *${t.reference_code}*.\n` +
                  `• طريقة التسليم المقترحة: ${modeLabel}\n` +
                  (t.neutral_point_details ? `• نقطة الاستلام: ${t.neutral_point_details}\n` : '') +
                  `\nيرجى تأكيد التواجد والموعد المناسب للاستلام بكرامة وأمان.`;

                const donorWaHref = buildWhatsAppHref(t.donor_phone, donorWaText);
                const benWaHref = buildWhatsAppHref(t.beneficiary_phone, benWaText);
                const isLocked = t.status === 'delivered';

                const stages = [
                  { key: 'new', label: 'جديد' },
                  { key: 'coordinating', label: 'جاري التنسيق' },
                  { key: 'in_transit', label: 'في طريق التسليم' },
                  { key: 'delivered', label: 'تم التسليم بنجاح' },
                  { key: 'cancelled', label: 'ملغي', danger: true }
                ];

                return `
                  <article class="ticket-card" data-ticket-id="${escapeHtml(t.id)}">
                    <div class="ticket-head">
                      <div class="ticket-title-row">
                        <span class="ticket-ref-code">${escapeHtml(t.reference_code)}</span>
                        <strong>${escapeHtml(t.need_title)}</strong>
                        <span class="badge badge-neutral">الكمية: ${Number(t.pledged_quantity)}</span>
                        ${t.donation_title ? `<span class="badge badge-primary">🎁 ${escapeHtml(t.donation_title)}</span>` : ''}
                      </div>
                      <span class="ticket-status-pill status-${escapeHtml(t.status)}">${escapeHtml(TICKET_STATUS_LABELS[t.status] || t.status)}</span>
                    </div>

                    <div class="ticket-parties-grid">
                      <div class="ticket-party-box">
                        <strong>👤 بيانات المتبرع</strong>
                        <span>الاسم: ${escapeHtml(t.donor_name)}</span>
                        <span>الجوال: <span dir="ltr">${escapeHtml(t.donor_phone || 'غير متوفر')}</span></span>
                        <span>المنطقة: ${escapeHtml(t.donor_governorate || '—')}${t.donor_district ? ` - ${escapeHtml(t.donor_district)}` : ''}</span>
                        ${t.donor_notes ? `<small class="hint">ملاحظة المتبرع: ${escapeHtml(t.donor_notes)}</small>` : ''}
                      </div>
                      <div class="ticket-party-box is-beneficiary">
                        <strong>🏠 بيانات المستفيد (سري للإدارة فقط)</strong>
                        <span>الاسم: ${escapeHtml(t.beneficiary_name)}</span>
                        <span>الجوال: <span dir="ltr">${escapeHtml(t.beneficiary_phone || 'غير متوفر')}</span></span>
                        <span>المنطقة: ${escapeHtml(t.need_governorate || '—')}${t.need_district ? ` - ${escapeHtml(t.need_district)}` : ''}</span>
                        ${t.need_location_details ? `<small class="hint">الموقع التفصيلي: ${escapeHtml(t.need_location_details)}</small>` : ''}
                      </div>
                    </div>

                    <div class="ticket-wa-actions">
                      <a href="${escapeHtml(donorWaHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">مراسلة المتبرع (واتساب)</a>
                      <a href="${escapeHtml(benWaHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">مراسلة المحتاج (واتساب)</a>
                      <button type="button" class="btn btn-ghost btn-sm" data-open-ticket-share="${escapeHtml(t.id)}">مشاركة بطاقة بيانات مضبوطة الخصوصية</button>
                    </div>

                    <div class="ticket-controls-row">
                      <div class="form-group" style="margin-bottom:0;">
                        <label for="ticket-mode-${escapeHtml(t.id)}">طريقة التسليم</label>
                        <select id="ticket-mode-${escapeHtml(t.id)}" ${isLocked ? 'disabled' : ''}>
                          <option value="admin_volunteer" ${t.delivery_mode === 'admin_volunteer' ? 'selected' : ''}>عبر متطوع / فريق تكافل</option>
                          <option value="neutral_point" ${t.delivery_mode === 'neutral_point' ? 'selected' : ''}>نقطة تسليم محايدة</option>
                          <option value="direct_consented" ${t.delivery_mode === 'direct_consented' ? 'selected' : ''}>تواصل مباشر بموافقة الطرفين</option>
                        </select>
                      </div>
                      <div class="form-group" style="margin-bottom:0;">
                        <label for="ticket-neutral-${escapeHtml(t.id)}">تفاصيل نقطة التسليم / ملاحظات الإدارة</label>
                        <div style="display:flex;gap:6px;">
                          <input type="text" id="ticket-notes-${escapeHtml(t.id)}" value="${escapeHtml(t.admin_notes || t.neutral_point_details || '')}" placeholder="ملاحظة أو نقطة تسليم..." ${isLocked ? 'disabled' : ''} />
                          ${!isLocked ? `<button type="button" class="btn btn-ghost btn-sm" data-save-ticket-details="${escapeHtml(t.id)}">حفظ</button>` : ''}
                        </div>
                      </div>
                    </div>

                    <div class="ticket-stepper" role="group" aria-label="تحديث حالة التذكرة">
                      ${stages
                        .map((st) => {
                          const isCurrent = t.status === st.key;
                          return `<button type="button" class="ticket-step-btn ${isCurrent ? 'is-current' : ''} ${st.danger ? 'is-danger' : ''}" data-ticket-stage="${escapeHtml(t.id)}" data-stage-val="${escapeHtml(st.key)}" ${isLocked || isCurrent ? 'disabled' : ''}>${escapeHtml(st.label)}</button>`;
                        })
                        .join('')}
                    </div>
                  </article>
                `;
              })
              .join('')
          : '<div class="empty-state">لا توجد تذاكر وساطة مطابقة للتصفية الحالية.</div>';
      }
    }

    if (historyEl) {
      if (!adminState.linkingReady) {
        historyEl.innerHTML = '<div class="empty-state">أداة الربط تتطلب تنفيذ ملف <code>supabase/phase13_admin_members_contributions_linking.sql</code> في قاعدة البيانات.</div>';
        return;
      }
      const links = adminState.linking.links || [];
      historyEl.innerHTML = links.length
        ? links
            .map((l) => {
              const chLabel = l.delivery_channel === 'whatsapp' ? 'واتساب' : l.delivery_channel === 'copy' ? 'نسخ' : 'إشعار داخل التطبيق';
              return `
                <div class="admin-row">
                  <div>
                    <strong>ربط: ${escapeHtml(l.donor_name || 'متبرع')} ← ${escapeHtml(l.need_title || 'احتياج')}</strong>
                    <div class="card-meta">
                      <span>صاحب الحاجة: ${escapeHtml(l.requester_name || '—')}</span>
                      <span class="badge badge-secondary">${escapeHtml(chLabel)}</span>
                      <span>${l.created_at ? escapeHtml(l.created_at.replace('T', ' ').slice(0, 16)) : ''}</span>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')
        : '<div class="empty-state">لا توجد عمليات ربط سابقة.</div>';
    }
  }

  async function handleCreateTicketFromMatch(needId, donorId, donationId, qty) {
    if (!ensureCloudClient()) return;
    try {
      const { data, error } = await window.supabaseClient.rpc('admin_create_mediation_ticket', {
        p_donor_id: donorId,
        p_need_id: needId,
        p_donation_id: donationId || null,
        p_pledged_quantity: Number(qty) || 1,
        p_delivery_mode: 'admin_volunteer',
        p_neutral_point_details: '',
        p_admin_notes: 'تم الإنشاء عبر المطابقة الذكية التلقائية',
        p_notify_donor: false
      });
      if (error) {
        showToast(`تعذر إنشاء تذكرة الربط: ${formatCloudError(error)}`, 'error');
        return;
      }
      showToast(`تم إنشاء تذكرة الوساطة رقم ${data?.reference_code || ''} بنجاح!`, 'success');
      await loadAdminCloudData();
      renderAdminLinking();
    } catch (err) {
      console.error('handleCreateTicketFromMatch error:', err);
      notifyCloudError();
    }
  }

  async function handleManualCreateTicket() {
    if (!ensureCloudClient()) return;
    const donorId = document.getElementById('link-donor-select')?.value;
    const needId = document.getElementById('link-need-select')?.value;
    const donationId = document.getElementById('link-donation-select')?.value || null;
    const qty = Number(document.getElementById('link-pledged-qty')?.value) || 1;
    const mode = document.getElementById('link-delivery-mode')?.value || 'admin_volunteer';
    const neutralDetails = document.getElementById('link-neutral-point-input')?.value.trim() || '';
    const notes = document.getElementById('link-notes')?.value.trim() || '';

    if (!donorId || !needId) {
      showToast('يرجى اختيار المتبرع وطلب الاحتياج أولًا.', 'error');
      return;
    }

    try {
      const { data, error } = await window.supabaseClient.rpc('admin_create_mediation_ticket', {
        p_donor_id: donorId,
        p_need_id: needId,
        p_donation_id: donationId,
        p_pledged_quantity: Math.max(1, qty),
        p_delivery_mode: mode,
        p_neutral_point_details: neutralDetails,
        p_admin_notes: notes,
        p_notify_donor: false
      });
      if (error) {
        showToast(`تعذر إنشاء التذكرة: ${formatCloudError(error)}`, 'error');
        return;
      }
      showToast(`تم إنشاء تذكرة الوساطة ${data?.reference_code || ''} بنجاح!`, 'success');
      const wrap = document.getElementById('manual-ticket-form-wrap');
      if (wrap) wrap.hidden = true;
      await loadAdminCloudData();
      renderAdminLinking();
    } catch (err) {
      console.error('handleManualCreateTicket error:', err);
      notifyCloudError();
    }
  }

  async function handleUpdateMediationTicket(ticketId, nextStatus = null) {
    if (!ensureCloudClient()) return;
    const modeEl = document.getElementById(`ticket-mode-${ticketId}`);
    const notesEl = document.getElementById(`ticket-notes-${ticketId}`);
    const mode = modeEl ? modeEl.value : null;
    const notes = notesEl ? notesEl.value.trim() : null;

    if (nextStatus === 'delivered') {
      const ok = window.confirm('هل تم تسليم هذه المساعدة بنجاح؟ سيتم تحديث شريط التقدم للاحتياج تلقائيًا وإرسال إشعارات الشكر والتأكيد.');
      if (!ok) return;
    }

    try {
      const { data, error } = await window.supabaseClient.rpc('admin_update_mediation_ticket', {
        p_ticket_id: ticketId,
        p_status: nextStatus,
        p_delivery_mode: mode,
        p_neutral_point_details: mode === 'neutral_point' ? notes : null,
        p_admin_notes: notes
      });
      if (error) {
        showToast(`تعذر تحديث التذكرة: ${formatCloudError(error)}`, 'error');
        return;
      }
      if (nextStatus === 'delivered') {
        showToast(`تم اعتماد تسليم التذكرة ${data?.reference_code || ''} وتحديث تقدم الاحتياج تلقائيًا!`, 'success');
        await loadCloudState(true);
      } else {
        showToast('تم تحديث بيانات التذكرة بنجاح.', 'success');
        await loadAdminCloudData();
        renderAdminLinking();
      }
    } catch (err) {
      console.error('handleUpdateMediationTicket error:', err);
      notifyCloudError();
    }
  }

  function buildTicketShareText(ticket) {
    if (!ticket) return '';
    const showName = Boolean(document.getElementById('ticket-chk-name')?.checked);
    const showPhone = Boolean(document.getElementById('ticket-chk-phone')?.checked);
    const showRegion = Boolean(document.getElementById('ticket-chk-region')?.checked);
    const showLocation = Boolean(document.getElementById('ticket-chk-location')?.checked);
    const showDesc = Boolean(document.getElementById('ticket-chk-description')?.checked);

    const lines = [`🤝 *بطاقة تنسيق ووساطة (${ticket.reference_code}) - منصة تكافل*`];
    lines.push(`📌 *الاحتياج:* ${ticket.need_title} (${ticket.need_type})`);
    lines.push(`🔢 *الكمية المخصصة:* ${ticket.pledged_quantity}`);
    lines.push(`🚚 *طريقة التسليم:* ${DELIVERY_MODE_LABELS[ticket.delivery_mode] || ticket.delivery_mode}`);

    if (showName) lines.push(`👤 *المستفيد:* ${ticket.beneficiary_name}`);
    if (showPhone) lines.push(`📱 *جوال المستفيد:* ${ticket.beneficiary_phone || 'غير متوفر'}`);
    if (showRegion) lines.push(`📍 *المنطقة:* ${ticket.need_governorate}${ticket.need_district ? ` - ${ticket.need_district}` : ''}`);
    if (showLocation && ticket.need_location_details) lines.push(`🗺️ *الموقع التفصيلي:* ${ticket.need_location_details}`);
    if (showDesc && ticket.need_description) lines.push(`📝 *التفاصيل:* ${ticket.need_description}`);
    if (!showName && !showPhone && !showLocation) {
      lines.push('🔒 *ملاحظة:* بيانات المستفيد محفوظة لدى إدارة تكافل ويتم التنسيق عبر الوسيط.');
    }
    return lines.join('\n');
  }

  function refreshTicketSharePreview() {
    const ticketId = document.getElementById('ticket-share-id')?.value;
    const ticket = (adminState.mediationTickets || []).find((t) => t.id === ticketId);
    const previewEl = document.getElementById('ticket-share-preview');
    if (previewEl) previewEl.value = buildTicketShareText(ticket);
  }

  function openTicketShareModal(ticketId) {
    const ticket = (adminState.mediationTickets || []).find((t) => t.id === ticketId);
    if (!ticket) return;
    const modal = document.getElementById('ticket-share-modal');
    if (!modal) return;
    document.getElementById('ticket-share-id').value = ticket.id;
    const sub = document.getElementById('ticket-share-subtitle');
    if (sub) sub.textContent = `التذكرة ${ticket.reference_code} — المتبرع: ${ticket.donor_name}`;
    refreshTicketSharePreview();
    modal.hidden = false;
  }

  async function sendTicketShareCard(channel) {
    if (!ensureCloudClient()) return;
    const ticketId = document.getElementById('ticket-share-id')?.value;
    const ticket = (adminState.mediationTickets || []).find((t) => t.id === ticketId);
    if (!ticket) return;
    const cardText = buildTicketShareText(ticket);
    const fields = {
      name: Boolean(document.getElementById('ticket-chk-name')?.checked),
      phone: Boolean(document.getElementById('ticket-chk-phone')?.checked),
      region: Boolean(document.getElementById('ticket-chk-region')?.checked),
      location: Boolean(document.getElementById('ticket-chk-location')?.checked),
      description: Boolean(document.getElementById('ticket-chk-description')?.checked)
    };

    try {
      const { error } = await window.supabaseClient.rpc('admin_send_ticket_data_card', {
        p_ticket_id: ticketId,
        p_shared_fields: fields,
        p_formatted_card: cardText,
        p_channel: channel
      });
      if (error) {
        showToast(`تعذر إرسال البطاقة: ${formatCloudError(error)}`, 'error');
        return;
      }

      if (channel === 'copy') {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(cardText);
        showToast('تم نسخ بطاقة التنسيق بنجاح.', 'success');
      } else if (channel === 'whatsapp') {
        window.open(buildWhatsAppHref(ticket.donor_phone, cardText), '_blank', 'noopener,noreferrer');
        showToast('تم فتح واتساب لإرسال البطاقة للمتبرع.', 'success');
      } else {
        showToast('تم إرسال بطاقة التنسيق كإشعار للمتبرع داخل التطبيق!', 'success');
      }
      document.getElementById('ticket-share-modal').hidden = true;
    } catch (err) {
      console.error('sendTicketShareCard error:', err);
      notifyCloudError();
    }
  }

  // تسجيل الاهتمام بالتبرع ("أرغب في المساعدة")
  async function registerHelpInterest(donationId) {
    if (!requireAuth('يرجى تسجيل الدخول أولًا لتسجيل اهتمامك بالتبرع.')) return;
    if (!ensureCloudClient()) return;
    const d = state.donations.find((item) => item.id === donationId);
    if (!d) return;

    if (d.isUserCreated) {
      showToast('لا يمكنك طلب المساعدة من تبرعك الخاص.', 'error');
      return;
    }
    if (isDonationExpired(d)) {
      showToast('عذرًا، انتهى تاريخ صلاحية هذا التبرع.', 'error');
      return;
    }
    if (d.interestStatus === 'coordinating' || d.deliveryConfirmed) {
      showToast('تم حجز هذه الكمية مسبقًا ولا يمكن تكرار حجزها.', 'error');
      return;
    }
    if (d.interestStatus === 'interested') {
      showToast('لقد سجلت اهتمامك بهذا التبرع مسبقًا؛ يمكنك تأكيد المساعدة أو إلغاء الاهتمام.', 'success');
      openDonationModal(donationId);
      return;
    }
    if (getAvailableDonationQuantity(d) <= 0) {
      showToast('عذرًا، الكمية محجوزة بالكامل حاليًا.', 'error');
      return;
    }

    try {
      const { error } = await window.supabaseClient.rpc('register_help_interest', {
        p_donation_id: donationId
      });
      if (error) {
        showToast(`تعذر تسجيل الاهتمام: ${error.message}`, 'error');
        return;
      }

      showToast('تم تسجيل اهتمامك بالتبرع بنجاح! يمكنك الآن تأكيد المساعدة للبدء بالتنسيق.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('registerHelpInterest error:', err);
      notifyCloudError();
    }
  }

  // تأكيد المساعدة -> تغيير الحالة إلى "جارٍ التنسيق" ومنع التكرار
  async function confirmHelpCoordination(donationId, qtyRequested) {
    if (!requireAuth('يرجى تسجيل الدخول أولًا لتأكيد المساعدة.')) return false;
    if (!ensureCloudClient()) return false;
    const d = state.donations.find((item) => item.id === donationId);
    if (!d) return false;

    const available = getAvailableDonationQuantity(d);
    const qty = Number(qtyRequested);
    if (!Number.isFinite(qty) || qty < 1 || qty > available) {
      showToast(`يرجى إدخال كمية صحيحة بين 1 و ${available}.`, 'error');
      return false;
    }

    try {
      const { error } = await window.supabaseClient.rpc('confirm_help_coordination', {
        p_donation_id: donationId,
        p_qty: qty
      });
      if (error) {
        showToast(`تعذر تأكيد المساعدة: ${error.message}`, 'error');
        return false;
      }

      showToast('تم تأكيد المساعدة وتغيير حالة الطلب إلى «جارٍ التنسيق».', 'success');
      await loadCloudState();
      return true;
    } catch (err) {
      console.error('confirmHelpCoordination error:', err);
      notifyCloudError();
      return false;
    }
  }

  // إلغاء الاهتمام قبل تأكيد التسليم
  async function cancelHelpInterest(donationId) {
    if (!requireAuth() || !ensureCloudClient()) return;
    try {
      const { error } = await window.supabaseClient.rpc('cancel_help_interest', {
        p_donation_id: donationId
      });
      if (error) {
        showToast(`تعذر إلغاء الاهتمام: ${error.message}`, 'error');
        return;
      }

      showToast('تم إلغاء الاهتمام وإعادة الكمية إلى المتاح.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('cancelHelpInterest error:', err);
      notifyCloudError();
    }
  }

  // تأكيد التسليم النهائي
  async function confirmDelivery(donationId) {
    if (!requireAuth() || !ensureCloudClient()) return;
    try {
      const { error } = await window.supabaseClient.rpc('confirm_claim_delivery', {
        p_donation_id: donationId
      });
      if (error) {
        showToast(`تعذر تأكيد التسليم: ${error.message}`, 'error');
        return;
      }

      showToast('تم تأكيد التسليم بنجاح، جزاك الله خيرًا.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('confirmDelivery error:', err);
      notifyCloudError();
    }
  }

  // فتح نافذة تفاصيل التبرع
  function openDonationModal(donationId) {
    const d = state.donations.find((item) => item.id === donationId);
    if (!d) return;
    const modal = document.getElementById('detail-modal');
    const body = document.getElementById('detail-modal-body');
    const available = getAvailableDonationQuantity(d);

    let modalControls = '';
    if (isDonationExpired(d)) {
      modalControls = '<div class="badge badge-danger">انتهت صلاحية هذا العرض</div>';
    } else if (d.deliveryConfirmed) {
      modalControls = '<div class="badge badge-primary">تم تأكيد التسليم النهائي ✓</div>';
    } else if (d.interestStatus === 'coordinating') {
      modalControls = `
        <div class="info-banner" style="margin-top:0; margin-bottom:12px;">
          <span>الحالة الحالية: <strong>جارٍ التنسيق</strong> (الكمية المحجوزة: ${Number(d.reservedByUser)}).</span>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-primary" id="modal-confirm-delivery">تأكيد التسليم</button>
          <button type="button" class="btn btn-ghost" id="modal-cancel-interest">إلغاء الاهتمام</button>
        </div>
      `;
    } else if (available > 0) {
      modalControls = `
        <div class="form-group">
          <label for="modal-help-qty">الكمية المطلوب تنسيقها (المتاح: ${available})</label>
          <input type="number" id="modal-help-qty" min="1" max="${available}" value="1" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="modal-confirm-help">تأكيد المساعدة (جارٍ التنسيق)</button>
          ${d.interestStatus === 'interested' ? '<button type="button" class="btn btn-ghost" id="modal-cancel-interest">إلغاء الاهتمام</button>' : ''}
        </div>
      `;
    } else {
      modalControls = '<div class="badge badge-neutral">الكمية محجوزة بالكامل</div>';
    }

    const canViewDonationLocation = Boolean(
      authState.user &&
      (d.isUserCreated || isAdmin() || ['coordinating', 'delivered'].includes(d.interestStatus))
    );

    const safeModalImg = sanitizeImageUrl(d.image);
    body.innerHTML = `
      <h2 id="detail-modal-title">${escapeHtml(d.title)}</h2>
      <div class="card-top" style="margin-bottom:10px;">
        <span class="badge badge-primary">${escapeHtml(d.type)}</span>
        <span class="badge badge-neutral">الكمية المتاحة: ${available} من ${Number(d.quantity)}</span>
      </div>
      ${safeModalImg ? `<img class="card-image" src="${escapeHtml(safeModalImg)}" alt="${escapeHtml(d.title)}" style="margin-bottom:12px;" />` : ''}
      <p>${escapeHtml(d.description)}</p>
      <div class="card-meta" style="margin-bottom:16px;">
        <span>📍 ${escapeHtml(d.governorate)} - ${escapeHtml(d.district)}</span>
        <span>🚚 ${escapeHtml(d.deliveryMethod)}</span>
        <span>📅 ينتهي العرض: ${escapeHtml(d.expiryDate)}</span>
      </div>
      ${canViewDonationLocation ? '<div id="modal-authorized-location-wrap"></div>' : ''}
      ${modalControls}
    `;
    modal.hidden = false;

    if (canViewDonationLocation) {
      const locWrap = document.getElementById('modal-authorized-location-wrap');
      if (locWrap) {
        const renderLocBox = (locText) => {
          if (!locText) return;
          locWrap.innerHTML = `<div class="location-details-box"><strong>وصف الموقع التفصيلي (للأطراف المصرح لهم):</strong><span>${escapeHtml(locText)}</span></div>`;
        };
        if (d.locationDetails) {
          renderLocBox(d.locationDetails);
        } else {
          fetchAuthorizedDonationLocation(d.id).then((locText) => {
            if (locText && !modal.hidden) {
              renderLocBox(locText);
            }
          });
        }
      }
    }

    const confirmHelpBtn = document.getElementById('modal-confirm-help');
    if (confirmHelpBtn) {
      confirmHelpBtn.onclick = async () => {
        const qtyVal = document.getElementById('modal-help-qty').value;
        confirmHelpBtn.disabled = true;
        const ok = await confirmHelpCoordination(d.id, qtyVal);
        confirmHelpBtn.disabled = false;
        if (ok) {
          modal.hidden = true;
        }
      };
    }

    const cancelBtn = document.getElementById('modal-cancel-interest');
    if (cancelBtn) {
      cancelBtn.onclick = async () => {
        await cancelHelpInterest(d.id);
        modal.hidden = true;
      };
    }

    const deliveryBtn = document.getElementById('modal-confirm-delivery');
    if (deliveryBtn) {
      deliveryBtn.onclick = async () => {
        await confirmDelivery(d.id);
        modal.hidden = true;
      };
    }

    if (['interested', 'coordinating', 'delivered'].includes(d.interestStatus)) {
      const chatRow = document.createElement('div');
      chatRow.className = 'form-actions';
      chatRow.style.marginTop = '12px';
      chatRow.innerHTML = `<button type="button" class="btn btn-secondary btn-sm" id="modal-open-chat-btn">فتح المحادثة مع المتبرع</button>`;
      body.appendChild(chatRow);
      document.getElementById('modal-open-chat-btn').onclick = () => openDonationConversation(d.id);
    } else if (d.isUserCreated && window.supabaseClient && authState.user) {
      const donorClaimsWrap = document.createElement('div');
      donorClaimsWrap.style.marginTop = '14px';
      donorClaimsWrap.innerHTML = '<small class="muted-text">جاري التحقق من طلبات التنسيق المرتبطة...</small>';
      body.appendChild(donorClaimsWrap);

      window.supabaseClient
        .from('donation_claims')
        .select('id, status, quantity_requested, created_at')
        .eq('donation_id', d.id)
        .in('status', ['interested', 'coordinating', 'delivered'])
        .order('created_at', { ascending: false })
        .then(({ data: claimsData }) => {
          if (!Array.isArray(claimsData) || claimsData.length === 0) {
            donorClaimsWrap.innerHTML = '';
            return;
          }
          const statusMap = { interested: 'مهتم', coordinating: 'جارٍ التنسيق', delivered: 'تم التسليم' };
          donorClaimsWrap.innerHTML = `
            <div style="border-top:1px solid var(--border); padding-top:12px;">
              <strong style="display:block; margin-bottom:8px;">المتفاعلون مع تبرعك (${claimsData.length})</strong>
              <div class="stack-list">
                ${claimsData
                  .map(
                    (c, idx) => `
                    <div class="list-item-card">
                      <div>
                        <strong>طلب #${idx + 1} (${escapeHtml(statusMap[c.status] || c.status)})</strong>
                        <small class="muted-text">الكمية: ${Number(c.quantity_requested)}</small>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" data-open-donation-chat="${escapeHtml(d.id)}" data-open-claim-id="${escapeHtml(c.id)}">محادثة</button>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            </div>
          `;
        });
    }
  }

  // فتح نافذة تعهد المتبرع بتلبية احتياج ("سألبّي هذه الحاجة")
  function openPledgeModal(needId) {
    if (!requireAuth('يرجى تسجيل الدخول أولًا لتلبية الاحتياج.')) return;
    const need = state.needs.find((n) => n.id === needId);
    if (!need) return;

    const totalQty = Math.max(1, Number(need.quantity) || 1);
    const fulfilledQty = Math.min(totalQty, Math.max(0, Number(need.fulfilledQuantity) || 0));
    const remaining = Math.max(0, totalQty - fulfilledQty);
    if (remaining <= 0 || need.status === 'اكتملت الحاجة') {
      showToast('اكتملت هذه الحاجة بحمد الله بالفعل.', 'success');
      return;
    }

    const modal = document.getElementById('pledge-modal');
    if (!modal) return;

    document.getElementById('pledge-need-id').value = need.id;
    document.getElementById('pledge-need-summary').textContent = `${need.title || need.type} — ${need.governorate} (${need.district})`;
    const qtyInput = document.getElementById('pledge-quantity');
    qtyInput.max = String(remaining);
    qtyInput.value = String(remaining === 1 ? 1 : Math.min(1, remaining));
    document.getElementById('pledge-remaining-hint').textContent = `المتبقي المطلوب تغطيته: ${remaining} من أصل ${totalQty}`;
    document.getElementById('pledge-delivery-mode').value = 'admin_volunteer';
    document.getElementById('pledge-notes').value = '';
    modal.hidden = false;
  }

  function closePledgeModal() {
    const modal = document.getElementById('pledge-modal');
    if (modal) modal.hidden = true;
  }

  async function handlePledgeSubmit(e) {
    e.preventDefault();
    if (!requireAuth('يرجى تسجيل الدخول أولًا لتلبية الاحتياج.')) return;
    if (!ensureCloudClient()) return;

    const needId = document.getElementById('pledge-need-id').value;
    const need = state.needs.find((n) => n.id === needId);
    if (!need) return;

    const remaining = Math.max(0, Number(need.quantity) - Number(need.fulfilledQuantity || 0));
    const qty = Number(document.getElementById('pledge-quantity').value);
    const deliveryMode = document.getElementById('pledge-delivery-mode').value || 'admin_volunteer';
    const notes = document.getElementById('pledge-notes').value.trim();

    if (!Number.isFinite(qty) || qty < 1 || qty > remaining) {
      showToast(`يرجى إدخال كمية صحيحة بين 1 و ${remaining}.`, 'error');
      return;
    }

    const submitBtn = document.getElementById('pledge-submit-btn');
    await withButtonLoading(submitBtn, async () => {
      try {
        const { data, error } = await window.supabaseClient.rpc('pledge_to_need', {
          p_need_id: needId,
          p_quantity: qty,
          p_delivery_mode: deliveryMode,
          p_notes: notes
        });
        if (error) {
          showToast(`تعذر تسجيل التعهد: ${formatCloudError(error)}`, 'error');
          return;
        }
        closePledgeModal();
        showToast(
          `تم استلام تعهدك بنجاح (تذكرة رقم ${data?.reference_code || ''})! ستتولى الإدارة التنسيق معك قريبًا.`,
          'success'
        );
        await loadCloudState(true);
      } catch (err) {
        console.error('handlePledgeSubmit error:', err);
        notifyCloudError();
      }
    });
  }

  // المساهمة الجزئية في إكمال الاحتياج (تُرسل كطلب معلّق للمدير والمصرح لهم)
  async function contributeToNeed(needId) {
    if (!requireAuth('يرجى تسجيل الدخول أولًا للمساهمة في إكمال الاحتياج.')) return;
    if (!ensureCloudClient()) return;
    const need = state.needs.find((n) => n.id === needId);
    if (!need) return;

    const remaining = Math.max(0, Number(need.quantity) - Number(need.fulfilledQuantity));
    if (remaining <= 0) {
      showToast('اكتملت هذه الحاجة بالفعل، جزاك الله خيرًا.', 'success');
      return;
    }

    const qtyInput = document.getElementById(`contrib-qty-${needId}`);
    const amount = qtyInput ? Number(qtyInput.value) : 1;

    if (!Number.isFinite(amount) || amount < 1) {
      showToast('يرجى إدخال كمية مساهمة صحيحة (1 على الأقل).', 'error');
      return;
    }

    if (amount > remaining) {
      showToast(`لا يمكن تجاوز الكمية المتبقية المطلوبة (${remaining}).`, 'error');
      return;
    }

    try {
      const { data, error } = await window.supabaseClient.rpc('contribute_to_need', {
        p_need_id: needId,
        p_amount: amount
      });
      if (error) {
        showToast(`تعذر إرسال طلب المساهمة: ${error.message}`, 'error');
        return;
      }

      if (data && data.status === 'pending') {
        showToast('تم إرسال طلب مساهمتك بنجاح وهو بانتظار موافقة واعتماد الإدارة! سيصلك إشعار بالنتيجة.', 'success');
      } else if (data && data.status === 'اكتملت الحاجة') {
        showToast('بمساهمتك اكتملت هذه الحاجة بالكامل! جزاك الله خيرًا.', 'success');
      } else if (data) {
        const newRemaining = Number(data.quantity) - Number(data.fulfilled_quantity);
        showToast(`تم تسجيل مساهمتك (${amount}). المتبقي لإكمال الحاجة: ${newRemaining}.`, 'success');
      }
      await loadCloudState();
    } catch (err) {
      console.error('contributeToNeed error:', err);
      notifyCloudError();
    }
  }

  async function reviewNeedContribution(contributionId, decision) {
    if (!ensureCloudClient()) return;
    if (!isAdmin() && !hasPermission('can_view_contribution_alerts')) {
      showToast('غير مصرح لك باعتماد أو رفض المساهمات.', 'error');
      return;
    }

    let reviewNotes = '';
    if (decision === 'rejected') {
      const reason = window.prompt('أدخل سبب الرفض (اختياري):', '') ?? '';
      reviewNotes = reason.trim();
    }

    try {
      const { data, error } = await window.supabaseClient.rpc('review_need_contribution', {
        p_contribution_id: contributionId,
        p_decision: decision,
        p_review_notes: reviewNotes
      });
      if (error) {
        showToast(`تعذر معالجة المساهمة: ${error.message}`, 'error');
        return;
      }
      showToast(
        decision === 'approved'
          ? 'تمت الموافقة على المساهمة واعتمادها وتحديث حالة الاحتياج!'
          : 'تم رفض طلب المساهمة وإشعار المتبرع.',
        'success'
      );
      await loadCloudState();
      await loadCommunicationsCloudData();
      renderCommunications();
    } catch (err) {
      console.error('reviewNeedContribution error:', err);
      notifyCloudError();
    }
  }

  // تجهيز نموذج التبرع (إضافة أو تعديل)
  function openDonationForm(editId = '') {
    if (!requireAuth('يرجى تسجيل الدخول أولًا لإضافة أو تعديل تبرع.')) return;
    if (editId) {
      const item = state.donations.find((d) => d.id === editId);
      if (!item || (!item.isUserCreated && !isAdmin())) {
        showToast('غير مصرح لك بتعديل هذا التبرع.', 'error');
        return;
      }
    }
    const form = document.getElementById('donation-form');
    form.reset();
    document.getElementById('donation-edit-id').value = editId;
    clearSelectedImage('donation-image', 'donation-image-status', 'donation-image');

    const govSelect = document.getElementById('donation-gov');
    const distSelect = document.getElementById('donation-district');
    populateGovernorates(govSelect, false);

    if (editId) {
      const item = state.donations.find((d) => d.id === editId);
      if (item) {
        document.getElementById('donation-title').value = item.title;
        document.getElementById('donation-type').value = item.type;
        document.getElementById('donation-quantity').value = item.quantity;
        document.getElementById('donation-desc').value = item.description;
        govSelect.value = item.governorate;
        populateDistricts(item.governorate, distSelect, false);
        distSelect.value = item.district;
        document.getElementById('donation-location-details').value = item.locationDetails || '';
        if (!item.locationDetails) {
          fetchAuthorizedDonationLocation(item.id).then((locText) => {
            const locInput = document.getElementById('donation-location-details');
            if (locInput && document.getElementById('donation-edit-id').value === editId && !locInput.value) {
              locInput.value = locText;
            }
          });
        }
        const presetDeliveries = [
          'تسليم عبر متطوع تكافل',
          'استلام من نقطة تجميع قريبة',
          'توصيل مباشر من المتبرع'
        ];
        const deliverySel = document.getElementById('donation-delivery');
        const customDeliveryEl = document.getElementById('donation-custom-delivery-input');
        const customDeliveryWrap = document.getElementById('donation-custom-delivery-wrap');
        if (presetDeliveries.includes(item.deliveryMethod)) {
          if (deliverySel) deliverySel.value = item.deliveryMethod;
          if (customDeliveryEl) customDeliveryEl.value = '';
          if (customDeliveryWrap) customDeliveryWrap.classList.remove('is-highlighted');
        } else {
          if (deliverySel) deliverySel.value = 'طريقة تسليم أخرى';
          if (customDeliveryEl) customDeliveryEl.value = item.deliveryMethod || '';
          if (customDeliveryWrap) customDeliveryWrap.classList.add('is-highlighted');
        }
        document.getElementById('donation-expiry').value = item.expiryDate;
        const urgentChk = document.getElementById('donation-is-urgent');
        const urgentGroup = document.getElementById('donation-urgent-hours-group');
        if (urgentChk) urgentChk.checked = Boolean(item.isUrgent);
        if (urgentGroup) urgentGroup.hidden = !item.isUrgent;
        document.getElementById('donation-submit-btn').textContent = 'حفظ التعديلات';
      }
    } else {
      document.getElementById('donation-expiry').value = getFutureDate(14);
      const urgentChk = document.getElementById('donation-is-urgent');
      const urgentGroup = document.getElementById('donation-urgent-hours-group');
      if (urgentChk) urgentChk.checked = false;
      if (urgentGroup) urgentGroup.hidden = true;
      populateDistricts('', distSelect, false);
      document.getElementById('donation-location-details').value = '';
      document.getElementById('donation-submit-btn').textContent = 'نشر التبرع';
    }

    navigateTo('add-donation');
  }

  // تجهيز نموذج الاحتياج (إضافة أو تعديل)
  function openNeedForm(editId = '') {
    if (!requireAuth('يرجى تسجيل الدخول أولًا لتقديم أو تعديل طلب احتياج.')) return;
    if (editId) {
      const item = state.needs.find((n) => n.id === editId);
      if (!item || (!item.isUserCreated && !isAdmin())) {
        showToast('غير مصرح لك بتعديل هذا الطلب.', 'error');
        return;
      }
    }
    const form = document.getElementById('need-form');
    form.reset();
    document.getElementById('need-edit-id').value = editId;
    clearSelectedImage('need-image', 'need-image-status', 'need-image');

    const govSelect = document.getElementById('need-gov');
    const distSelect = document.getElementById('need-district');
    populateGovernorates(govSelect, false);

    if (editId) {
      const item = state.needs.find((n) => n.id === editId);
      if (item) {
        document.getElementById('need-title').value = item.title || '';
        document.getElementById('need-type').value = item.type;
        document.getElementById('need-quantity').value = item.quantity;
        document.getElementById('need-desc').value = item.description;
        govSelect.value = item.governorate;
        populateDistricts(item.governorate, distSelect, false);
        distSelect.value = item.district;
        document.getElementById('need-location-details').value = item.locationDetails || '';
        if (!item.locationDetails && window.supabaseClient) {
          fetchAuthorizedNeedLocation(item.id).then((locText) => {
            if (!locText) return;
            item.locationDetails = locText;
            const input = document.getElementById('need-location-details');
            if (input && !input.value) input.value = locText;
          });
        }
        document.getElementById('need-urgency').value = item.urgency;
        document.getElementById('need-allow-partial').checked = Boolean(item.allowPartial);
        document.getElementById('need-submit-btn').textContent = 'حفظ التعديلات';
      }
    } else {
      populateDistricts('', distSelect, false);
      document.getElementById('need-location-details').value = '';
      document.getElementById('need-submit-btn').textContent = 'إرسال الطلب';
    }

    navigateTo('add-need');
  }

  // معالجة إرسال نموذج التبرع (مع منع التكرار)
  async function handleDonationSubmit(e) {
    e.preventDefault();
    if (!requireAuth('يرجى تسجيل الدخول أولًا لإضافة أو تعديل تبرع.')) return;
    if (!ensureCloudClient()) return;
    const editId = document.getElementById('donation-edit-id').value;
    const title = document.getElementById('donation-title').value.trim();
    const type = document.getElementById('donation-type').value;
    const quantity = Number(document.getElementById('donation-quantity').value);
    const description = document.getElementById('donation-desc').value.trim();
    const governorate = document.getElementById('donation-gov').value;
    const district = document.getElementById('donation-district').value;
    const locationDetails = document.getElementById('donation-location-details').value.trim();
    const selectDelivery = document.getElementById('donation-delivery').value;
    const customDeliveryInput = document.getElementById('donation-custom-delivery-input');
    const customDelivery = customDeliveryInput ? customDeliveryInput.value.trim() : '';
    if (selectDelivery === 'طريقة تسليم أخرى' && !customDelivery) {
      showToast('يرجى كتابة طريقة التسليم المخصصة أو اختيار إحدى الطرق الجاهزة.', 'error');
      customDeliveryInput?.focus();
      return;
    }
    const deliveryMethod = customDelivery || selectDelivery;
    const expiryDate = document.getElementById('donation-expiry').value;
    const isUrgent = Boolean(document.getElementById('donation-is-urgent')?.checked);
    const urgentHours = Math.max(1, Number(document.getElementById('donation-urgent-hours')?.value) || 4);
    const expiresAt = isUrgent ? new Date(Date.now() + urgentHours * 3600 * 1000).toISOString() : null;

    if (!title || !type || !description || !governorate || !district || !locationDetails || !expiryDate || quantity < 1) {
      showToast('يرجى تعبئة جميع الحقول المطلوبة بما فيها وصف الموقع التفصيلي.', 'error');
      return;
    }

    if (!editId) {
      const duplicate = state.donations.some(
        (d) =>
          !d.hidden &&
          d.title.trim() === title &&
          d.type === type &&
          d.governorate === governorate &&
          d.district === district
      );
      if (duplicate) {
        showToast('يوجد تبرع مماثل مسجل مسبقًا في نفس المنطقة.', 'error');
        return;
      }
    }

    let imageData = '';
    try {
      imageData = await readOptionalImage(
        document.getElementById('donation-image'),
        document.getElementById('donation-image-status')
      );
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }

    const submitBtn = document.getElementById('donation-submit-btn');
    await withButtonLoading(submitBtn, async () => {
      try {
        if (editId) {
          const existing = state.donations.find((d) => d.id === editId);
          const updatePayload = {
            title,
            type,
            quantity,
            description,
            governorate,
            district,
            location_details: locationDetails,
            delivery_method: deliveryMethod,
            expiry_date: expiryDate,
            is_urgent: isUrgent,
            expires_at: expiresAt
          };
          if (imageData) updatePayload.image_url = imageData;
          else if (existing && existing.image) updatePayload.image_url = existing.image;

          const { error } = await window.supabaseClient
            .from('donations')
            .update(updatePayload)
            .eq('id', editId);

          if (error) {
            showToast(`تعذر تحديث التبرع: ${formatCloudError(error)}`, 'error');
            return;
          }
          showToast('تم تحديث بيانات التبرع بنجاح.', 'success');
        } else {
          const { data: inserted, error } = await window.supabaseClient
            .from('donations')
            .insert({
              donor_id: authState.user.id,
              title,
              type,
              description,
              quantity,
              governorate,
              district,
              location_details: locationDetails,
              delivery_method: deliveryMethod,
              expiry_date: expiryDate,
              is_urgent: isUrgent,
              expires_at: expiresAt,
              image_url: imageData
            })
            .select(PUBLIC_DONATION_COLUMNS)
            .single();

          if (error) {
            showToast(`تعذر نشر التبرع: ${formatCloudError(error)}`, 'error');
            return;
          }

          showToast('تم نشر التبرع بنجاح وظهوره في الصفحة الرئيسية!', 'success');

          if (inserted) {
            const mapped = mapDbDonation({ ...inserted, location_details: locationDetails }, new Map());
            if (isDonationEligibleForMatching(mapped)) {
              const matchedNeed = state.needs.find(
                (n) => !n.hidden && n.status !== 'اكتملت الحاجة' && n.type === type && n.governorate === governorate
              );
              if (matchedNeed) {
                setTimeout(() => {
                  showToast('وجدنا تبرعًا قد يناسب احتياجك — تم رصد مطابقة في نفس المحافظة!', 'match');
                }, 600);
              }
            }
          }
        }

        clearSelectedImage('donation-image', 'donation-image-status', 'donation-image');
        await loadCloudState(true);
        navigateTo('home', { skipCloudRefresh: true });
      } catch (err) {
        console.error('handleDonationSubmit error:', err);
        notifyCloudError(formatCloudError(err));
      }
    });
  }

  // معالجة إرسال نموذج طلب الاحتياج (مع منع التكرار)
  async function handleNeedSubmit(e) {
    e.preventDefault();
    if (!requireAuth('يرجى تسجيل الدخول أولًا لتقديم أو تعديل طلب احتياج.')) return;
    if (!ensureCloudClient()) return;
    const editId = document.getElementById('need-edit-id').value;
    const titleInput = document.getElementById('need-title').value.trim();
    const type = document.getElementById('need-type').value;
    const title = titleInput || type;
    const quantity = Number(document.getElementById('need-quantity').value);
    const description = document.getElementById('need-desc').value.trim();
    const governorate = document.getElementById('need-gov').value;
    const district = document.getElementById('need-district').value;
    const locationDetails = document.getElementById('need-location-details').value.trim();
    const urgency = document.getElementById('need-urgency').value;
    const allowPartial = document.getElementById('need-allow-partial').checked;

    if (!type || !description || !governorate || !district || quantity < 1) {
      showToast('يرجى تعبئة جميع الحقول المطلوبة بشكل صحيح.', 'error');
      return;
    }

    if (!editId) {
      const duplicate = state.needs.some(
        (n) =>
          !n.hidden &&
          n.status !== 'اكتملت الحاجة' &&
          n.type === type &&
          n.description.trim() === description &&
          n.governorate === governorate &&
          n.district === district
      );
      if (duplicate) {
        showToast('تم تسجيل هذا الطلب مسبقًا، لا حاجة لتكراره.', 'error');
        return;
      }
    }

    let imageData = '';
    try {
      imageData = await readOptionalImage(
        document.getElementById('need-image'),
        document.getElementById('need-image-status')
      );
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }

    let targetNeed;
    let saved = false;
    const submitBtn = document.getElementById('need-submit-btn');
    await withButtonLoading(submitBtn, async () => {
      try {
        if (editId) {
          const existing = state.needs.find((n) => n.id === editId);
          const updatePayload = {
            title,
            type,
            quantity,
            description,
            governorate,
            district,
            location_details: locationDetails,
            urgency,
            allow_partial: allowPartial
          };
          if (imageData) updatePayload.image_url = imageData;
          else if (existing && existing.image) updatePayload.image_url = existing.image;

          const { data: updated, error } = await window.supabaseClient
            .from('needs')
            .update(updatePayload)
            .eq('id', editId)
            .select(NEED_PUBLIC_RETURN_COLUMNS)
            .single();

          if (error) {
            showToast(`تعذر تحديث الطلب: ${formatCloudError(error)}`, 'error');
            return;
          }
          targetNeed = updated ? mapDbNeed({ ...updated, location_details: locationDetails, is_mine: true }) : null;
          showToast('تم تحديث طلب الاحتياج بنجاح.', 'success');
        } else {
          const { data: inserted, error } = await window.supabaseClient
            .from('needs')
            .insert({
              requester_id: authState.user.id,
              title,
              type,
              description,
              quantity,
              governorate,
              district,
              location_details: locationDetails,
              urgency,
              status: 'قيد المراجعة',
              allow_partial: allowPartial,
              image_url: imageData
            })
            .select(NEED_PUBLIC_RETURN_COLUMNS)
            .single();

          if (error) {
            showToast(`تعذر إرسال الطلب: ${formatCloudError(error)}`, 'error');
            return;
          }
          targetNeed = inserted ? mapDbNeed({ ...inserted, location_details: locationDetails, is_mine: true }) : null;
          showToast('تم إرسال طلبك بسرية وكرامة تامة.', 'success');
        }

        await loadCloudState(true);
        saved = true;
      } catch (err) {
        console.error('handleNeedSubmit error:', err);
        notifyCloudError(formatCloudError(err));
      }
    });

    if (!saved) return;

    // التحقق من المطابقة الفورية
    if (targetNeed) {
      const matches = findMatchingDonationsForNeed(targetNeed);
      if (matches.length > 0) {
        setTimeout(() => {
          showToast('وجدنا تبرعًا قد يناسب احتياجك!', 'match');
        }, 500);
      }
    }

    clearSelectedImage('need-image', 'need-image-status', 'need-image');
    navigateTo('my-requests', { skipCloudRefresh: true });
  }

  // معالجة تسجيل متطوع
  async function handleVolunteerSubmit(e) {
    e.preventDefault();
    if (!requireAuth('يرجى تسجيل الدخول أولًا للتسجيل كمتطوع.')) return;
    if (!ensureCloudClient()) return;
    const name = document.getElementById('vol-name').value.trim();
    const region = document.getElementById('vol-region').value.trim();
    const type = document.getElementById('vol-type').value;
    const availability = document.getElementById('vol-time').value;

    if (!name || !region) {
      showToast('يرجى إدخال الاسم والمنطقة للتسجيل كمتطوع.', 'error');
      return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    await withButtonLoading(submitBtn, async () => {
      try {
        const { error } = await window.supabaseClient.from('volunteers').insert({
          user_id: authState.user.id,
          display_name: name,
          region,
          volunteer_type: type,
          availability
        });

        if (error) {
          showToast(`تعذر تسجيل المتطوع: ${formatCloudError(error)}`, 'error');
          return;
        }

        e.target.reset();
        showToast('شكرًا لانضمامك إلى سواعد الخير! تم حفظ تسجيلك.', 'success');
        await loadCloudState(true);
      } catch (err) {
        console.error('handleVolunteerSubmit error:', err);
        notifyCloudError(formatCloudError(err));
      }
    });
  }

  // ربط الأحداث
  function bindEvents() {
    document.body.addEventListener('click', async (e) => {
      const autoReadEl = e.target.closest('[data-auto-read-notif]');
      if (autoReadEl) {
        autoMarkNotifRead(autoReadEl.dataset.autoReadNotif);
      }

      const notifFilterBtn = e.target.closest('[data-notif-filter]');
      if (notifFilterBtn) {
        commState.notifFilter = notifFilterBtn.dataset.notifFilter || 'all';
        renderCommunications();
        return;
      }

      const delNotifBtn = e.target.closest('[data-delete-notif]');
      if (delNotifBtn) {
        await withButtonLoading(delNotifBtn, () => deleteNotification(delNotifBtn.dataset.deleteNotif));
        return;
      }

      const jumpTicketBtn = e.target.closest('[data-jump-ticket]');
      if (jumpTicketBtn) {
        jumpToAdminTicket(jumpTicketBtn.dataset.jumpTicket);
        return;
      }

      const jumpUrgentBtn = e.target.closest('[data-jump-urgent-match]');
      if (jumpUrgentBtn) {
        jumpToUrgentMatching(jumpUrgentBtn.dataset.jumpUrgentMatch);
        return;
      }

      const viewUrgentDonBtn = e.target.closest('[data-view-urgent-donation]');
      if (viewUrgentDonBtn) {
        const donId = viewUrgentDonBtn.dataset.viewUrgentDonation;
        if (state.donations.some((d) => d.id === donId)) {
          openDonationModal(donId);
        } else {
          navigateTo('donations');
        }
        return;
      }

      const notifTicketStageBtn = e.target.closest('[data-notif-ticket-stage]');
      if (notifTicketStageBtn) {
        const ticketId = notifTicketStageBtn.dataset.notifTicketStage;
        const stageVal = notifTicketStageBtn.dataset.stageVal;
        const notifId = notifTicketStageBtn.dataset.notifId;
        await withButtonLoading(notifTicketStageBtn, async () => {
          await handleUpdateMediationTicket(ticketId, stageVal);
          if (notifId) await autoMarkNotifRead(notifId);
          renderCommunications();
        });
        return;
      }

      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        navigateTo(navBtn.dataset.nav);
        return;
      }

      const viewDon = e.target.closest('[data-view-donation]');
      if (viewDon) {
        openDonationModal(viewDon.dataset.viewDonation);
        return;
      }

      const resetInlineBtn = e.target.closest('[data-reset-filters-inline]');
      if (resetInlineBtn) {
        resetAllFilters();
        return;
      }

      const helpBtn = e.target.closest('[data-help-interest]');
      if (helpBtn) {
        await withButtonLoading(helpBtn, () => registerHelpInterest(helpBtn.dataset.helpInterest));
        return;
      }

      const cancelInterestBtn = e.target.closest('[data-cancel-interest]');
      if (cancelInterestBtn) {
        await withButtonLoading(cancelInterestBtn, () => cancelHelpInterest(cancelInterestBtn.dataset.cancelInterest));
        return;
      }

      const deliveryBtn = e.target.closest('[data-confirm-delivery]');
      if (deliveryBtn) {
        await withButtonLoading(deliveryBtn, () => confirmDelivery(deliveryBtn.dataset.confirmDelivery));
        return;
      }

      const contribBtn = e.target.closest('[data-contribute-need]');
      if (contribBtn) {
        await withButtonLoading(contribBtn, () => contributeToNeed(contribBtn.dataset.contributeNeed));
        return;
      }

      const pledgeBtn = e.target.closest('[data-open-pledge]');
      if (pledgeBtn) {
        openPledgeModal(pledgeBtn.dataset.openPledge);
        return;
      }

      const matchTicketBtn = e.target.closest('[data-create-match-ticket]');
      if (matchTicketBtn) {
        await withButtonLoading(matchTicketBtn, () =>
          handleCreateTicketFromMatch(
            matchTicketBtn.dataset.createMatchTicket,
            matchTicketBtn.dataset.matchDonor,
            matchTicketBtn.dataset.matchDonation,
            matchTicketBtn.dataset.matchQty
          )
        );
        return;
      }

      const ticketStageBtn = e.target.closest('[data-ticket-stage]');
      if (ticketStageBtn) {
        await withButtonLoading(ticketStageBtn, () =>
          handleUpdateMediationTicket(ticketStageBtn.dataset.ticketStage, ticketStageBtn.dataset.stageVal)
        );
        return;
      }

      const saveTicketBtn = e.target.closest('[data-save-ticket-details]');
      if (saveTicketBtn) {
        await withButtonLoading(saveTicketBtn, () =>
          handleUpdateMediationTicket(saveTicketBtn.dataset.saveTicketDetails, null)
        );
        return;
      }

      const shareTicketBtn = e.target.closest('[data-open-ticket-share]');
      if (shareTicketBtn) {
        openTicketShareModal(shareTicketBtn.dataset.openTicketShare);
        return;
      }

      const editDon = e.target.closest('[data-edit-donation]');
      if (editDon) {
        openDonationForm(editDon.dataset.editDonation);
        return;
      }

      const delDon = e.target.closest('[data-delete-donation]');
      if (delDon) {
        if (!requireAuth() || !ensureCloudClient()) return;
        if (!window.confirm('هل أنت متأكد من حذف هذا التبرع نهائيًا؟')) return;
        await withButtonLoading(delDon, async () => {
          try {
            const { error } = await window.supabaseClient
              .from('donations')
              .delete()
              .eq('id', delDon.dataset.deleteDonation);
            if (error) {
              showToast(`تعذر حذف التبرع: ${formatCloudError(error)}`, 'error');
              return;
            }
            showToast('تم حذف التبرع.', 'success');
            await loadCloudState(true);
          } catch (err) {
            console.error('delete donation error:', err);
            notifyCloudError();
          }
        });
        return;
      }

      const editNeed = e.target.closest('[data-edit-need]');
      if (editNeed) {
        openNeedForm(editNeed.dataset.editNeed);
        return;
      }

      const delNeed = e.target.closest('[data-delete-need]');
      if (delNeed) {
        if (!requireAuth() || !ensureCloudClient()) return;
        if (!window.confirm('هل أنت متأكد من حذف طلب الاحتياج هذا نهائيًا؟')) return;
        await withButtonLoading(delNeed, async () => {
          try {
            const { error } = await window.supabaseClient
              .from('needs')
              .delete()
              .eq('id', delNeed.dataset.deleteNeed);
            if (error) {
              showToast(`تعذر حذف الطلب: ${formatCloudError(error)}`, 'error');
              return;
            }
            showToast('تم حذف الطلب.', 'success');
            await loadCloudState(true);
          } catch (err) {
            console.error('delete need error:', err);
            notifyCloudError();
          }
        });
        return;
      }

      const delVol = e.target.closest('[data-delete-volunteer]');
      if (delVol) {
        if (!requireAuth() || !ensureCloudClient()) return;
        if (!window.confirm('هل أنت متأكد من حذف تسجيل التطوع؟')) return;
        await withButtonLoading(delVol, async () => {
          try {
            const { error } = await window.supabaseClient
              .from('volunteers')
              .delete()
              .eq('id', delVol.dataset.deleteVolunteer);
            if (error) {
              showToast(`تعذر حذف تسجيل المتطوع: ${formatCloudError(error)}`, 'error');
              return;
            }
            showToast('تم حذف تسجيل المتطوع.', 'success');
            await loadCloudState(true);
          } catch (err) {
            console.error('delete volunteer error:', err);
            notifyCloudError();
          }
        });
        return;
      }

      const joinTask = e.target.closest('[data-join-task]');
      if (joinTask) {
        const task = state.volunteerTasks.find((t) => t.id === joinTask.dataset.joinTask);
        if (task) {
          task.joinedByMe = !task.joinedByMe;
          task.joinedCount += task.joinedByMe ? 1 : -1;
          saveState();
          showToast(task.joinedByMe ? 'تم تسجيل انضمامك للمهمة التطوعية.' : 'تم إلغاء الانضمام للمهمة.', 'success');
          renderAll();
        }
        return;
      }

      const toggleDon = e.target.closest('[data-admin-toggle-donation]');
      if (toggleDon) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const d = state.donations.find((item) => item.id === toggleDon.dataset.adminToggleDonation);
        if (d) {
          await withButtonLoading(toggleDon, async () => {
            try {
              const { error } = await window.supabaseClient
                .from('donations')
                .update({ hidden: !d.hidden })
                .eq('id', d.id);
              if (error) {
                showToast(`تعذر تحديث حالة التبرع: ${error.message}`, 'error');
                return;
              }
              showToast(!d.hidden ? 'تم إخفاء الإعلان من الواجهة العامة.' : 'تم إظهار الإعلان.', 'success');
              await loadCloudState();
            } catch (err) {
              console.error('toggle donation error:', err);
              notifyCloudError();
            }
          });
        }
        return;
      }

      const toggleNeed = e.target.closest('[data-admin-toggle-need]');
      if (toggleNeed) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const n = state.needs.find((item) => item.id === toggleNeed.dataset.adminToggleNeed);
        if (n) {
          await withButtonLoading(toggleNeed, async () => {
            try {
              const { error } = await window.supabaseClient
                .from('needs')
                .update({ hidden: !n.hidden })
                .eq('id', n.id);
              if (error) {
                showToast(`تعذر تحديث حالة الطلب: ${error.message}`, 'error');
                return;
              }
              showToast(!n.hidden ? 'تم إخفاء الطلب.' : 'تم إظهار الطلب.', 'success');
              await loadCloudState();
            } catch (err) {
              console.error('toggle need error:', err);
              notifyCloudError();
            }
          });
        }
        return;
      }

      const reviewReportBtn = e.target.closest('[data-admin-review-report]');
      if (reviewReportBtn) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const reportId = reviewReportBtn.dataset.adminReviewReport;
        const statusEl = document.getElementById(`report-status-${reportId}`);
        const actionEl = document.getElementById(`report-action-${reportId}`);
        if (!statusEl) return;
        await withButtonLoading(reviewReportBtn, async () => {
          try {
            const { error } = await window.supabaseClient.rpc('review_report', {
              p_report_id: reportId,
              p_status: statusEl.value,
              p_admin_action: actionEl ? actionEl.value.trim() : ''
            });
            if (error) {
              showToast(`تعذر تحديث البلاغ: ${error.message}`, 'error');
              return;
            }
            showToast('تم حفظ مراجعة البلاغ بنجاح.', 'success');
            await loadCloudState();
          } catch (err) {
            console.error('review report error:', err);
            notifyCloudError();
          }
        });
        return;
      }

      const reportBtn = e.target.closest('[data-report-type]');
      if (reportBtn) {
        openReportModal(
          reportBtn.dataset.reportType,
          reportBtn.dataset.reportId || '',
          reportBtn.dataset.reportLabel || ''
        );
        return;
      }

      const commTabBtn = e.target.closest('[data-comm-tab]');
      if (commTabBtn) {
        commState.activeTab = commTabBtn.dataset.commTab;
        renderCommunications();
        return;
      }

      const openConvBtn = e.target.closest('[data-open-conv]');
      if (openConvBtn) {
        const convId = openConvBtn.dataset.openConv;
        commState.activeTab = 'conversations';
        navigateTo('messages', { skipCloudRefresh: true });
        await loadConversationMessages(convId, true);
        updateAuthHeaderAndGuards();
        if (window.innerWidth < 820) {
          document.getElementById('chat-thread-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      const openDonChatBtn = e.target.closest('[data-open-donation-chat]');
      if (openDonChatBtn) {
        await withButtonLoading(openDonChatBtn, () =>
          openDonationConversation(
            openDonChatBtn.dataset.openDonationChat,
            openDonChatBtn.dataset.openClaimId || null
          )
        );
        return;
      }

      const markNotifBtn = e.target.closest('[data-mark-notif-read]');
      if (markNotifBtn) {
        await withButtonLoading(markNotifBtn, () =>
          markNotificationsRead([markNotifBtn.dataset.markNotifRead])
        );
        return;
      }

      const reviewContribBtn = e.target.closest('[data-review-contribution]');
      if (reviewContribBtn) {
        await withButtonLoading(reviewContribBtn, () =>
          reviewNeedContribution(reviewContribBtn.dataset.reviewContribution, reviewContribBtn.dataset.decision)
        );
        return;
      }

      const toggleReplyBtn = e.target.closest('[data-toggle-contact-reply]');
      if (toggleReplyBtn) {
        const notifId = toggleReplyBtn.dataset.toggleContactReply;
        const box = document.getElementById(`contact-reply-box-${notifId}`);
        if (box) {
          box.hidden = !box.hidden;
          if (!box.hidden) {
            document.getElementById(`contact-reply-input-${notifId}`)?.focus();
          }
        }
        return;
      }

      const sendReplyBtn = e.target.closest('[data-send-contact-reply]');
      if (sendReplyBtn) {
        const reportId = sendReplyBtn.dataset.sendContactReply;
        const notifId = sendReplyBtn.dataset.notifId;
        const inputEl = document.getElementById(`contact-reply-input-${notifId}`);
        const replyText = inputEl ? inputEl.value.trim() : '';
        if (!replyText) {
          showToast('يرجى كتابة نص الرد أولًا.', 'error');
          inputEl?.focus();
          return;
        }
        if (!ensureCloudClient()) return;
        await withButtonLoading(sendReplyBtn, async () => {
          try {
            const { error } = await window.supabaseClient.rpc('reply_to_contact_message', {
              p_report_id: reportId,
              p_reply_text: replyText
            });
            if (error) {
              showToast(`تعذر إرسال الرد: ${formatCloudError(error)}`, 'error');
              return;
            }
            showToast('تم إرسال الرد على رسالة التواصل بنجاح!', 'success');
            await loadCommunicationsCloudData();
            renderCommunications();
            updateAuthHeaderAndGuards();
          } catch (err) {
            console.error('reply_to_contact_message error:', err);
            notifyCloudError(formatCloudError(err));
          }
        });
        return;
      }

      const openResetPwBtn = e.target.closest('[data-admin-open-reset-pw]');
      if (openResetPwBtn) {
        openAdminResetPasswordModal(
          openResetPwBtn.dataset.adminOpenResetPw,
          openResetPwBtn.dataset.memberName || 'عضو',
          openResetPwBtn.dataset.memberPhone || '',
          openResetPwBtn.dataset.reportId || ''
        );
        return;
      }

      const waReplyBtn = e.target.closest('[data-wa-contact-reply]');
      if (waReplyBtn) {
        const rawPhone = (waReplyBtn.dataset.waContactReply || '').replace(/[^\d]/g, '');
        const notifId = waReplyBtn.dataset.notifId;
        const subject = waReplyBtn.dataset.subject || '';
        const inputEl = document.getElementById(`contact-reply-input-${notifId}`);
        const replyText = inputEl ? inputEl.value.trim() : '';
        const waText = replyText
          ? `*رد من إدارة تكافل*${subject ? `\n*بخصوص:* ${subject}` : ''}\n\n${replyText}`
          : `*مرحبًا، نتواصل معكم من إدارة منصة تكافل*${subject ? ` بخصوص: ${subject}` : ''}`;
        const waUrl = rawPhone
          ? `https://wa.me/${rawPhone}?text=${encodeURIComponent(waText)}`
          : `https://wa.me/?text=${encodeURIComponent(waText)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        return;
      }

      const adminTabBtn = e.target.closest('[data-admin-tab]');
      if (adminTabBtn) {
        adminState.activeTab = adminTabBtn.dataset.adminTab || 'all';
        renderAdmin();
        return;
      }

      const editMemberBtn = e.target.closest('[data-admin-edit-member]');
      if (editMemberBtn) {
        openAdminMemberModal(editMemberBtn.dataset.adminEditMember);
        return;
      }

      const deleteMemberBtn = e.target.closest('[data-admin-delete-member]');
      if (deleteMemberBtn) {
        await withButtonLoading(deleteMemberBtn, () =>
          adminDeleteMember(deleteMemberBtn.dataset.adminDeleteMember)
        );
        return;
      }

      const previewRepBtn = e.target.closest('[data-preview-report-target]');
      if (previewRepBtn) {
        previewReportedTarget(previewRepBtn.dataset.targetType, previewRepBtn.dataset.previewReportTarget);
        return;
      }

      const quickRepActionBtn = e.target.closest('[data-report-quick-action]');
      if (quickRepActionBtn) {
        await withButtonLoading(quickRepActionBtn, () =>
          adminTakeReportAction(quickRepActionBtn.dataset.reportQuickAction, quickRepActionBtn.dataset.action)
        );
        return;
      }

      const deleteRepBtn = e.target.closest('[data-admin-delete-report]');
      if (deleteRepBtn) {
        await withButtonLoading(deleteRepBtn, () =>
          adminDeleteReport(deleteRepBtn.dataset.adminDeleteReport)
        );
        return;
      }
    });

    const adminReportsSearch = document.getElementById('admin-reports-search');
    if (adminReportsSearch) {
      adminReportsSearch.addEventListener('input', (e) => {
        adminState.filters.reportsSearch = e.target.value;
        renderAdmin();
      });
    }
    const adminReportsType = document.getElementById('admin-reports-type-filter');
    if (adminReportsType) {
      adminReportsType.addEventListener('change', (e) => {
        adminState.filters.reportsType = e.target.value;
        renderAdmin();
      });
    }
    const bulkResolvedBtn = document.getElementById('admin-reports-bulk-resolved-btn');
    if (bulkResolvedBtn) {
      bulkResolvedBtn.addEventListener('click', () => withButtonLoading(bulkResolvedBtn, () => adminBulkDeleteReports('resolved')));
    }
    const bulkAllBtn = document.getElementById('admin-reports-bulk-all-btn');
    if (bulkAllBtn) {
      bulkAllBtn.addEventListener('click', () => withButtonLoading(bulkAllBtn, () => adminBulkDeleteReports('all')));
    }

    const adminAuditSearch = document.getElementById('admin-audit-search');
    if (adminAuditSearch) {
      adminAuditSearch.addEventListener('input', (e) => {
        adminState.filters.auditSearch = e.target.value;
        renderAdmin();
      });
    }
    const adminAuditCat = document.getElementById('admin-audit-category-filter');
    if (adminAuditCat) {
      adminAuditCat.addEventListener('change', (e) => {
        adminState.filters.auditCategory = e.target.value;
        renderAdmin();
      });
    }
    const exportCsvBtn = document.getElementById('admin-audit-export-csv-btn');
    if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => exportAuditLogs('csv'));
    const exportJsonBtn = document.getElementById('admin-audit-export-json-btn');
    if (exportJsonBtn) exportJsonBtn.addEventListener('click', () => exportAuditLogs('json'));
    const cleanupAuditBtn = document.getElementById('admin-audit-cleanup-btn');
    if (cleanupAuditBtn) cleanupAuditBtn.addEventListener('click', () => withButtonLoading(cleanupAuditBtn, clearOldAuditLogs));

    const closeAdminMemberBtn = document.getElementById('close-admin-member-modal');
    if (closeAdminMemberBtn) closeAdminMemberBtn.addEventListener('click', closeAdminMemberModal);
    const cancelAdminMemberBtn = document.getElementById('cancel-admin-member-btn');
    if (cancelAdminMemberBtn) cancelAdminMemberBtn.addEventListener('click', closeAdminMemberModal);
    const adminMemberForm = document.getElementById('admin-member-form');
    if (adminMemberForm) adminMemberForm.addEventListener('submit', handleAdminMemberSave);
    const adminSavePermsBtn = document.getElementById('admin-member-save-perms-btn');
    if (adminSavePermsBtn) adminSavePermsBtn.addEventListener('click', handleAdminMemberSavePermissions);
    const adminMemberGov = document.getElementById('admin-member-gov');
    const adminMemberDist = document.getElementById('admin-member-district');
    if (adminMemberGov && adminMemberDist) {
      adminMemberGov.addEventListener('change', (e) => populateDistricts(e.target.value, adminMemberDist, false));
    }

    const refreshMatchesBtn = document.getElementById('refresh-smart-matches-btn');
    if (refreshMatchesBtn) {
      refreshMatchesBtn.addEventListener('click', () =>
        withButtonLoading(refreshMatchesBtn, async () => {
          await loadAdminCloudData();
          renderAdminLinking();
          showToast('تم تحديث المطابقات الذكية.', 'success');
        })
      );
    }

    const toggleManualTicketBtn = document.getElementById('toggle-manual-ticket-btn');
    const manualTicketWrap = document.getElementById('manual-ticket-form-wrap');
    const cancelManualTicketBtn = document.getElementById('cancel-manual-ticket-btn');
    if (toggleManualTicketBtn && manualTicketWrap) {
      toggleManualTicketBtn.addEventListener('click', () => {
        manualTicketWrap.hidden = !manualTicketWrap.hidden;
      });
    }
    if (cancelManualTicketBtn && manualTicketWrap) {
      cancelManualTicketBtn.addEventListener('click', () => {
        manualTicketWrap.hidden = true;
      });
    }

    const manualCreateTicketBtn = document.getElementById('manual-create-ticket-btn');
    if (manualCreateTicketBtn) {
      manualCreateTicketBtn.addEventListener('click', () =>
        withButtonLoading(manualCreateTicketBtn, handleManualCreateTicket)
      );
    }

    const linkDonorSel = document.getElementById('link-donor-select');
    if (linkDonorSel) {
      linkDonorSel.addEventListener('change', renderAdminLinking);
    }

    const linkDeliveryModeSel = document.getElementById('link-delivery-mode');
    const linkNeutralGroup = document.getElementById('link-neutral-point-group');
    if (linkDeliveryModeSel && linkNeutralGroup) {
      linkDeliveryModeSel.addEventListener('change', () => {
        linkNeutralGroup.hidden = linkDeliveryModeSel.value !== 'neutral_point';
      });
    }

    const ticketsSearchInput = document.getElementById('admin-tickets-search');
    if (ticketsSearchInput) {
      ticketsSearchInput.addEventListener('input', (e) => {
        adminState.filters.ticketsSearch = e.target.value;
        renderAdminLinking();
      });
    }
    const ticketsStatusSel = document.getElementById('admin-tickets-status-filter');
    if (ticketsStatusSel) {
      ticketsStatusSel.addEventListener('change', (e) => {
        adminState.filters.ticketsStatus = e.target.value;
        renderAdminLinking();
      });
    }

    // نافذة تعهد المتبرع ("سألبّي هذه الحاجة")
    const pledgeModal = document.getElementById('pledge-modal');
    const pledgeForm = document.getElementById('pledge-form');
    if (pledgeModal) {
      document.getElementById('close-pledge-modal')?.addEventListener('click', closePledgeModal);
      document.getElementById('cancel-pledge-btn')?.addEventListener('click', closePledgeModal);
      pledgeModal.addEventListener('click', (e) => {
        if (e.target === pledgeModal) closePledgeModal();
      });
    }
    if (pledgeForm) {
      pledgeForm.addEventListener('submit', handlePledgeSubmit);
    }

    // نافذة مشاركة بطاقة التذكرة مضبوطة الخصوصية
    const ticketShareModal = document.getElementById('ticket-share-modal');
    if (ticketShareModal) {
      document.getElementById('close-ticket-share-modal')?.addEventListener('click', () => {
        ticketShareModal.hidden = true;
      });
      ticketShareModal.addEventListener('click', (e) => {
        if (e.target === ticketShareModal) ticketShareModal.hidden = true;
      });
      ['ticket-chk-name', 'ticket-chk-phone', 'ticket-chk-region', 'ticket-chk-location', 'ticket-chk-description'].forEach((id) => {
        document.getElementById(id)?.addEventListener('change', refreshTicketSharePreview);
      });
      const setTicketPreset = (n, p, r, l, d) => {
        const setChk = (id, v) => {
          const el = document.getElementById(id);
          if (el) el.checked = v;
        };
        setChk('ticket-chk-name', n);
        setChk('ticket-chk-phone', p);
        setChk('ticket-chk-region', r);
        setChk('ticket-chk-location', l);
        setChk('ticket-chk-description', d);
        refreshTicketSharePreview();
      };
      document.getElementById('ticket-share-preset-full')?.addEventListener('click', () => setTicketPreset(true, true, true, true, true));
      document.getElementById('ticket-share-preset-partial')?.addEventListener('click', () => setTicketPreset(true, false, true, false, true));
      document.getElementById('ticket-share-preset-hidden')?.addEventListener('click', () => setTicketPreset(false, false, true, false, true));
      document.getElementById('ticket-share-inapp-btn')?.addEventListener('click', () => sendTicketShareCard('in_app'));
      document.getElementById('ticket-share-copy-btn')?.addEventListener('click', () => sendTicketShareCard('copy'));
      document.getElementById('ticket-share-wa-btn')?.addEventListener('click', () => sendTicketShareCard('whatsapp'));
    }

    // خيار الفائض العاجل في نموذج إضافة التبرع
    const urgentChk = document.getElementById('donation-is-urgent');
    const urgentHoursGroup = document.getElementById('donation-urgent-hours-group');
    if (urgentChk && urgentHoursGroup) {
      urgentChk.addEventListener('change', () => {
        urgentHoursGroup.hidden = !urgentChk.checked;
      });
    }

    // تغيير حالة الطلب أو دور المستخدم من لوحة الإدارة
    document.body.addEventListener('change', async (e) => {
      const statusSel = e.target.closest('[data-admin-status]');
      if (statusSel) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const need = state.needs.find((n) => n.id === statusSel.dataset.adminStatus);
        if (need) {
          const newStatus = statusSel.value;
          const payload = { status: newStatus };
          if (newStatus === 'اكتملت الحاجة') {
            payload.fulfilled_quantity = need.quantity;
          }
          try {
            const { error } = await window.supabaseClient
              .from('needs')
              .update(payload)
              .eq('id', need.id);
            if (error) {
              showToast(`تعذر تحديث الحالة: ${error.message}`, 'error');
              return;
            }
            showToast(`تم تحديث حالة الطلب إلى: ${newStatus}`, 'success');
            await loadCloudState();
          } catch (err) {
            console.error('admin status error:', err);
            notifyCloudError();
          }
        }
        return;
      }

      const userRoleSel = e.target.closest('[data-admin-user-role]');
      if (userRoleSel) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const targetId = userRoleSel.dataset.adminUserRole;
        const newRole = userRoleSel.value;
        if (!['user', 'donor', 'volunteer', 'admin'].includes(newRole)) {
          showToast('الدور المختار غير صالح.', 'error');
          renderAdmin();
          return;
        }
        if (authState.user && targetId === authState.user.id && newRole !== 'admin') {
          showToast('لا يمكنك إزالة صلاحية المدير عن حسابك الحالي من هنا.', 'error');
          renderAdmin();
          return;
        }
        try {
          const { error } = await window.supabaseClient
            .from('profiles')
            .update({ role: newRole })
            .eq('id', targetId);
          if (error) {
            showToast(`تعذر تحديث دور المستخدم: ${error.message}`, 'error');
            renderAdmin();
            return;
          }
          showToast(`تم تحديث دور المستخدم إلى: ${ROLE_LABELS[newRole] || newRole}`, 'success');
          await loadCloudState();
        } catch (err) {
          console.error('admin user role error:', err);
          notifyCloudError();
        }
      }
    });

    // فلاتر البحث والتصفية في لوحة الإدارة
    const bindAdminFilter = (id, key, eventName = 'input') => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener(eventName, (e) => {
          adminState.filters[key] = e.target.value;
          renderAdmin();
        });
      }
    };
    bindAdminFilter('admin-donations-search', 'donationsSearch', 'input');
    bindAdminFilter('admin-donations-filter', 'donationsFilter', 'change');
    bindAdminFilter('admin-needs-search', 'needsSearch', 'input');
    bindAdminFilter('admin-needs-filter', 'needsFilter', 'change');
    bindAdminFilter('admin-users-search', 'usersSearch', 'input');
    bindAdminFilter('admin-users-role-filter', 'usersRole', 'change');
    bindAdminFilter('admin-reports-filter', 'reportsFilter', 'change');

    const markAllNotifBtn = document.getElementById('mark-all-notifications-read-btn');
    if (markAllNotifBtn) {
      markAllNotifBtn.addEventListener('click', () => markNotificationsRead(null));
    }
    const deleteReadNotifsBtn = document.getElementById('delete-read-notifications-btn');
    if (deleteReadNotifsBtn) {
      deleteReadNotifsBtn.addEventListener('click', () => withButtonLoading(deleteReadNotifsBtn, deleteReadNotifications));
    }

    const closeConvBtn = document.getElementById('close-conversation-btn');
    if (closeConvBtn) {
      closeConvBtn.addEventListener('click', async () => {
        if (!commState.activeConversationId || !ensureCloudClient()) return;
        const { error } = await window.supabaseClient.rpc('close_conversation', {
          p_conversation_id: commState.activeConversationId
        });
        if (error) {
          showToast(`تعذر إغلاق المحادثة: ${error.message}`, 'error');
          return;
        }
        showToast('تم إغلاق المحادثة.', 'success');
        await loadCommunicationsCloudData();
        renderCommunications();
      });
    }

    const chatForm = document.getElementById('chat-message-form');
    if (chatForm) {
      chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('chat-message-input');
        const btn = document.getElementById('chat-send-btn');
        if (!input || !btn) return;
        btn.disabled = true;
        const ok = await sendChatMessage(input.value);
        btn.disabled = false;
        if (ok) {
          input.value = '';
          input.focus();
        }
      });
    }

    // أزرار الترحيب والصفحات
    document.getElementById('hero-donate-btn').addEventListener('click', () => openDonationForm());
    document.getElementById('donations-add-btn').addEventListener('click', () => openDonationForm());
    document.getElementById('open-need-from-home').addEventListener('click', () => openNeedForm());
    document.getElementById('my-requests-add-btn').addEventListener('click', () => openNeedForm());

    document.getElementById('hero-need-btn').addEventListener('click', () => {
      document.getElementById('urgent-needs-section').scrollIntoView({ behavior: 'smooth' });
    });

    // البحث والفلترة
    const filterGov = document.getElementById('filter-governorate');
    const filterDist = document.getElementById('filter-district');
    populateGovernorates(filterGov, true);
    populateDistricts('all', filterDist, true);

    let searchTimer = null;
    document.getElementById('search-input').addEventListener('input', (e) => {
      const val = e.target.value;
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        filters.search = val;
        renderHome();
        renderDonationsPage();
      }, 150);
    });

    filterGov.addEventListener('change', (e) => {
      filters.governorate = e.target.value;
      filters.district = 'all';
      populateDistricts(filters.governorate, filterDist, true);
      renderHome();
      renderDonationsPage();
    });

    filterDist.addEventListener('change', (e) => {
      filters.district = e.target.value;
      renderHome();
      renderDonationsPage();
    });

    document.getElementById('reset-filters-btn').addEventListener('click', resetAllFilters);

    document.getElementById('category-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      filters.category = chip.dataset.category;
      document.querySelectorAll('#category-chips .chip').forEach((c) => {
        c.classList.toggle('active', c === chip);
      });
      renderHome();
      renderDonationsPage();
    });

    // تحديث المديريات ديناميكيًا في النماذج
    document.getElementById('donation-gov').addEventListener('change', (e) => {
      populateDistricts(e.target.value, document.getElementById('donation-district'), false);
    });
    document.getElementById('need-gov').addEventListener('change', (e) => {
      populateDistricts(e.target.value, document.getElementById('need-district'), false);
    });

    // النماذج
    document.getElementById('donation-form').addEventListener('submit', handleDonationSubmit);
    document.getElementById('need-form').addEventListener('submit', handleNeedSubmit);
    document.getElementById('volunteer-form').addEventListener('submit', handleVolunteerSubmit);

    // زر الإضافة السريعة (+)
    const quickModal = document.getElementById('quick-add-modal');
    document.getElementById('fab-add-btn').addEventListener('click', () => {
      quickModal.hidden = false;
    });
    document.getElementById('close-quick-add').addEventListener('click', () => {
      quickModal.hidden = true;
    });
    quickModal.addEventListener('click', (e) => {
      if (e.target === quickModal) quickModal.hidden = true;
      const actionBtn = e.target.closest('[data-quick-action]');
      if (!actionBtn) return;
      quickModal.hidden = true;
      const action = actionBtn.dataset.quickAction;
      if (action === 'add-donation') openDonationForm();
      if (action === 'add-need') openNeedForm();
      if (action === 'add-volunteer') navigateTo('volunteers');
    });

    // إغلاق نافذة التفاصيل
    const detailModal = document.getElementById('detail-modal');
    document.getElementById('close-detail-modal').addEventListener('click', () => {
      detailModal.hidden = true;
    });
    detailModal.addEventListener('click', (e) => {
      if (e.target === detailModal) detailModal.hidden = true;
    });

    // نافذة إرسال البلاغات
    const reportModal = document.getElementById('report-modal');
    if (reportModal) {
      const closeReport = () => {
        reportModal.hidden = true;
      };
      document.getElementById('close-report-modal').addEventListener('click', closeReport);
      document.getElementById('cancel-report-btn').addEventListener('click', closeReport);
      reportModal.addEventListener('click', (e) => {
        if (e.target === reportModal) closeReport();
      });
      document.getElementById('report-form').addEventListener('submit', handleReportSubmit);
    }

    const openGeneralReportBtn = document.getElementById('open-general-report-btn');
    if (openGeneralReportBtn) {
      openGeneralReportBtn.addEventListener('click', () => openReportModal('other', '', 'بلاغ عام'));
    }

    // تحديث البيانات من السحابة
    document.getElementById('reset-demo-data-btn').addEventListener('click', async () => {
      await loadCloudState(true);
      showToast('تم تحديث البيانات من قاعدة البيانات بنجاح.', 'success');
    });

    // إغلاق النوافذ المنبثقة بزر Escape ودعم زر الرجوع في المتصفح
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      ['quick-add-modal', 'detail-modal', 'report-modal', 'pledge-modal', 'ticket-share-modal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el && !el.hidden) el.hidden = true;
      });
    });

    window.addEventListener('hashchange', () => {
      const hashView = window.location.hash.replace('#', '');
      if (HASHABLE_VIEWS.has(hashView)) {
        navigateTo(hashView, { fromHash: true });
      }
    });

    // أحداث المصادقة والملف الشخصي (المرحلة الثانية)
    const signupGov = document.getElementById('signup-gov');
    const signupDist = document.getElementById('signup-district');
    if (signupGov && signupDist) {
      populateGovernorates(signupGov, false);
      populateDistricts('', signupDist, false);
      signupGov.addEventListener('change', (e) => populateDistricts(e.target.value, signupDist, false));
    }

    const profileGov = document.getElementById('profile-gov');
    const profileDist = document.getElementById('profile-district');
    if (profileGov && profileDist) {
      profileGov.addEventListener('change', (e) => populateDistricts(e.target.value, profileDist, false));
    }

    document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchAuthTab(btn.dataset.authTab));
    });

    document.querySelectorAll('[data-auth-method-form]').forEach((btn) => {
      btn.addEventListener('click', () => switchAuthMethod(btn.dataset.authMethodForm, btn.dataset.method));
    });

    switchAuthMethod('login', 'phone');
    switchAuthMethod('signup', 'phone');
    switchAuthMethod('reset', 'phone');

    initPasswordToggles();
    bindImageCompressionInput('donation-image', 'donation-image-status', 'donation-image');
    bindImageCompressionInput('need-image', 'need-image-status', 'need-image');

    const donationDeliverySel = document.getElementById('donation-delivery');
    const customDeliveryWrap = document.getElementById('donation-custom-delivery-wrap');
    const customDeliveryInput = document.getElementById('donation-custom-delivery-input');
    if (donationDeliverySel) {
      donationDeliverySel.addEventListener('change', () => {
        const isOther = donationDeliverySel.value === 'طريقة تسليم أخرى';
        if (customDeliveryWrap) customDeliveryWrap.classList.toggle('is-highlighted', isOther);
        if (isOther && customDeliveryInput) {
          customDeliveryInput.focus();
        }
      });
    }

    document.getElementById('auth-login-form').addEventListener('submit', handleLoginSubmit);
    document.getElementById('auth-signup-form').addEventListener('submit', handleSignupSubmit);
    document.getElementById('auth-reset-form').addEventListener('submit', handleResetPasswordSubmit);
    document.getElementById('auth-new-password-form').addEventListener('submit', handleUpdatePasswordSubmit);
    document.getElementById('profile-form').addEventListener('submit', handleProfileSubmit);
    const profilePasswordForm = document.getElementById('profile-password-form');
    if (profilePasswordForm) {
      profilePasswordForm.addEventListener('submit', handleProfilePasswordChange);
    }

    const signupVerifyOtpBtn = document.getElementById('signup-verify-otp-btn');
    if (signupVerifyOtpBtn) {
      signupVerifyOtpBtn.addEventListener('click', handleVerifySignupOtp);
    }
    const resetWaBtn = document.getElementById('reset-whatsapp-btn');
    if (resetWaBtn) {
      resetWaBtn.addEventListener('click', handleResetWhatsAppSupport);
    }
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    const headerLogoutBtn = document.getElementById('header-logout-btn');
    if (headerLogoutBtn) {
      headerLogoutBtn.addEventListener('click', handleLogout);
    }
  }

  const authMethodState = {
    login: 'phone',
    signup: 'phone',
    reset: 'phone',
    pendingSignupPhone: '',
    pendingSignupProfile: null,
    pendingResetPhone: ''
  };

  function normalizePhoneNumber(rawInput) {
    let raw = String(rawInput || '').trim();
    if (!raw) {
      return { valid: false, formatted: '', error: 'يرجى إدخال رقم الجوال.' };
    }
    raw = raw.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    let cleaned = raw.replace(/[\s\-().]/g, '');
    if (cleaned.startsWith('00')) {
      cleaned = `+${cleaned.slice(2)}`;
    }
    // الصيغة اليمنية المحلية: 9 أرقام تبدأ بـ 7 (أو 07...)
    if (/^0?7\d{8}$/.test(cleaned)) {
      const nineDigits = cleaned.startsWith('0') ? cleaned.slice(1) : cleaned;
      return { valid: true, formatted: `+967${nineDigits}`, error: '' };
    }
    if (/^9677\d{8}$/.test(cleaned)) {
      return { valid: true, formatted: `+${cleaned}`, error: '' };
    }
    if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
      if (cleaned.startsWith('+967') && !/^\+9677\d{8}$/.test(cleaned)) {
        return {
          valid: false,
          formatted: '',
          error: 'رقم الجوال اليمني يجب أن يتكون من 9 أرقام تبدأ بـ 7 (مثال: 771234567).'
        };
      }
      return { valid: true, formatted: cleaned, error: '' };
    }
    return {
      valid: false,
      formatted: '',
      error: 'رقم الجوال غير صحيح. أدخل 9 أرقام تبدأ بـ 7 (مثال: 771234567) أو صيغة دولية صحيحة (+967...).'
    };
  }

  function phoneToAuthEmail(rawPhone) {
    const phoneCheck = normalizePhoneNumber(rawPhone);
    if (!phoneCheck.valid) return '';
    return `${phoneCheck.formatted.replace(/^\+/, '')}@phone.takafol.app`;
  }

  async function checkPhoneAvailable(formattedPhone) {
    if (!window.supabaseClient) return true;
    try {
      const { data, error } = await window.supabaseClient.rpc('check_phone_available', {
        p_phone: formattedPhone
      });
      if (error) {
        // إذا لم تُطبَّق دالة التحقق في قاعدة البيانات بعد، نسمح بالمتابعة ونعتمد على قيد الفهرس الفريد إن وُجد
        return true;
      }
      return data !== false;
    } catch {
      return true;
    }
  }

  function initPasswordToggles() {
    const eyeShowSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const eyeHideSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

    document.querySelectorAll('.password-toggle-btn[data-toggle-password]').forEach((btn) => {
      if (!btn.innerHTML.trim()) {
        btn.innerHTML = eyeShowSvg;
      }
      if (btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';

      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const willShow = input.type === 'password';
        input.type = willShow ? 'text' : 'password';
        btn.setAttribute('aria-pressed', willShow ? 'true' : 'false');
        btn.setAttribute('aria-label', willShow ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
        btn.innerHTML = willShow ? eyeHideSvg : eyeShowSvg;
      });
    });
  }

  function switchAuthMethod(formName, method) {
    if (!['login', 'signup', 'reset'].includes(formName)) return;
    if (!['email', 'phone'].includes(method)) return;
    authMethodState[formName] = method;

    document.querySelectorAll(`[data-auth-method-form="${formName}"]`).forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.method === method);
    });

    if (formName === 'login') {
      const emailGroup = document.getElementById('login-email-group');
      const phoneGroup = document.getElementById('login-phone-group');
      const emailInput = document.getElementById('login-email');
      const phoneInput = document.getElementById('login-phone');
      if (emailGroup) emailGroup.hidden = method !== 'email';
      if (phoneGroup) phoneGroup.hidden = method !== 'phone';
      if (emailInput) emailInput.required = method === 'email';
      if (phoneInput) phoneInput.required = method === 'phone';
    } else if (formName === 'signup') {
      const emailGroup = document.getElementById('signup-email-group');
      const emailInput = document.getElementById('signup-email');
      const otpBox = document.getElementById('signup-otp-box');
      if (emailGroup) emailGroup.hidden = method !== 'email';
      if (emailInput) emailInput.required = method === 'email';
      if (otpBox) otpBox.hidden = true;
    } else if (formName === 'reset') {
      const emailGroup = document.getElementById('reset-email-group');
      const phoneGroup = document.getElementById('reset-phone-group');
      const emailInput = document.getElementById('reset-email');
      const phoneInput = document.getElementById('reset-phone');
      const successBox = document.getElementById('reset-success-box');
      const waBtn = document.getElementById('reset-whatsapp-btn');
      const submitBtn = document.getElementById('reset-submit-btn');
      if (emailGroup) emailGroup.hidden = method !== 'email';
      if (phoneGroup) phoneGroup.hidden = method !== 'phone';
      if (emailInput) emailInput.required = method === 'email';
      if (phoneInput) phoneInput.required = method === 'phone';
      if (successBox) successBox.hidden = true;
      if (waBtn) waBtn.hidden = method !== 'phone';
      if (submitBtn) {
        submitBtn.textContent = method === 'phone' ? 'إرسال طلب استعادة للإدارة' : 'إرسال رابط الاستعادة';
        submitBtn.classList.toggle('btn-primary', method === 'phone');
        submitBtn.classList.toggle('btn-secondary', method !== 'phone');
      }
    }
  }

  function switchAuthTab(tabName) {
    document.querySelectorAll('.auth-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.authTab === tabName);
    });
    const panels = {
      login: document.getElementById('auth-login-form'),
      signup: document.getElementById('auth-signup-form'),
      reset: document.getElementById('auth-reset-form')
    };
    Object.entries(panels).forEach(([key, el]) => {
      if (el) {
        el.hidden = key !== tabName;
        el.classList.toggle('active', key === tabName);
      }
    });
  }

  async function loadUserProfile(user) {
    if (!window.supabaseClient || !user) {
      authState.profile = null;
      return;
    }

    let { data, error } = await window.supabaseClient
      .from('profiles')
      .select(PROFILE_COLUMNS_EXTENDED)
      .eq('id', user.id)
      .maybeSingle();

    if (error && String(error.message || '').includes('column')) {
      const fallback = await window.supabaseClient
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', user.id)
        .maybeSingle();
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      console.error('Profile load error:', error.message);
      authState.profile = null;
      return;
    }

    if (data) {
      authState.profile = data;
      return;
    }

    // إنشاء سجل ملف شخصي تلقائيًا إذا لم يكن موجودًا (بدور user فقط)
    const fallbackName = user.user_metadata?.full_name || '';
    const { data: inserted } = await window.supabaseClient
      .from('profiles')
      .insert({ id: user.id, full_name: fallbackName, role: 'user' })
      .select(PROFILE_COLUMNS)
      .maybeSingle();

    authState.profile = inserted || { id: user.id, full_name: fallbackName, role: 'user' };
  }

  async function initAuth() {
    updateCloudModeUI();
    if (!window.supabaseClient) {
      updateAuthHeaderAndGuards();
      return;
    }

    const { data: sessionData } = await window.supabaseClient.auth.getSession();
    authState.user = sessionData?.session?.user || null;
    if (authState.user) {
      await loadUserProfile(authState.user);
      setupRealtimeSubscriptions();
    }
    updateAuthHeaderAndGuards();
    await loadCloudState(true);

    window.supabaseClient.auth.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION') return;

      if (event === 'PASSWORD_RECOVERY') {
        authState.recoveryMode = true;
        authState.user = session?.user || null;
        navigateTo('account', { skipCloudRefresh: true });
        return;
      }

      authState.user = session?.user || null;
      if (authState.user) {
        await loadUserProfile(authState.user);
        setupRealtimeSubscriptions();
      } else {
        teardownRealtimeSubscriptions();
        authState.profile = null;
        authState.recoveryMode = false;
        commState.notifications = [];
        commState.conversations = [];
        commState.activeConversationId = null;
        commState.messages = [];
        const adminView = document.getElementById('view-admin');
        if (adminView && adminView.classList.contains('active')) {
          navigateTo('home', { skipCloudRefresh: true });
        }
      }
      updateAuthHeaderAndGuards();
      await loadCloudState(true);
    });
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient) {
      showToast('اتصال Supabase غير مهيأ.', 'error');
      return;
    }
    const method = authMethodState.login;
    const password = document.getElementById('login-password').value;

    if (!password) {
      showToast('يرجى إدخال كلمة المرور.', 'error');
      return;
    }

    const btn = document.getElementById('login-submit-btn');
    btn.disabled = true;

    let credentials;
    if (method === 'phone') {
      const phoneRaw = document.getElementById('login-phone').value;
      const phoneCheck = normalizePhoneNumber(phoneRaw);
      if (!phoneCheck.valid) {
        btn.disabled = false;
        showToast(phoneCheck.error, 'error');
        return;
      }
      let loginEmail = '';
      try {
        const { data: resolvedEmail, error: resolveError } = await window.supabaseClient.rpc(
          'resolve_login_email_by_phone',
          { p_raw_phone: phoneCheck.formatted }
        );
        if (!resolveError && typeof resolvedEmail === 'string' && resolvedEmail.trim()) {
          loginEmail = resolvedEmail.trim();
        }
      } catch {
        // التراجع للخيار الافتراضي عند تعذر الاستعلام
      }
      if (!loginEmail) {
        loginEmail = phoneToAuthEmail(phoneCheck.formatted);
      }
      credentials = { email: loginEmail, password };
    } else {
      const email = document.getElementById('login-email').value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        btn.disabled = false;
        showToast('يرجى إدخال بريد إلكتروني صحيح.', 'error');
        return;
      }
      credentials = { email, password };
    }

    const { data, error } = await window.supabaseClient.auth.signInWithPassword(credentials);
    btn.disabled = false;

    if (error) {
      showToast(formatCloudError(error, 'تعذر تسجيل الدخول.'), 'error');
      return;
    }

    authState.user = data.user;
    await loadUserProfile(data.user);
    e.target.reset();
    showToast('تم تسجيل الدخول بنجاح!', 'success');
    renderAll();
  }

  async function handleSignupSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient) {
      showToast('اتصال Supabase غير مهيأ.', 'error');
      return;
    }
    const method = authMethodState.signup;
    const fullName = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const phoneRaw = document.getElementById('signup-phone').value;
    const password = document.getElementById('signup-password').value;
    const passwordConfirm = document.getElementById('signup-password-confirm')?.value ?? password;
    const roleVal = document.getElementById('signup-role').value;
    const governorate = document.getElementById('signup-gov').value;
    const district = document.getElementById('signup-district').value;

    const safeRole = ['user', 'donor', 'volunteer'].includes(roleVal) ? roleVal : 'user';

    if (!fullName) {
      showToast('يرجى إدخال الاسم الكامل.', 'error');
      return;
    }

    const phoneCheck = normalizePhoneNumber(phoneRaw);
    if (!phoneCheck.valid) {
      showToast(phoneCheck.error, 'error');
      return;
    }

    if (method === 'email' && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      showToast('يرجى إدخال بريد إلكتروني صحيح.', 'error');
      return;
    }

    if (password.length < 6) {
      showToast('كلمة المرور يجب أن لا تقل عن 6 أحرف.', 'error');
      return;
    }

    if (password !== passwordConfirm) {
      showToast('كلمتا المرور غير متطابقتين.', 'error');
      return;
    }

    const btn = document.getElementById('signup-submit-btn');
    btn.disabled = true;

    const isAvailable = await checkPhoneAvailable(phoneCheck.formatted);
    if (!isAvailable) {
      btn.disabled = false;
      showToast('رقم الجوال هذا مسجل مسبقًا في حساب آخر. لا يمكن ربط رقم جوال بحسابين.', 'error');
      return;
    }

    const signupPayload =
      method === 'phone'
        ? {
            email: phoneToAuthEmail(phoneCheck.formatted),
            password,
            options: {
              data: {
                full_name: fullName,
                role: safeRole,
                phone: phoneCheck.formatted,
                auth_type: 'phone',
                governorate,
                district
              }
            }
          }
        : {
            email,
            password,
            options: {
              data: {
                full_name: fullName,
                role: safeRole,
                phone: phoneCheck.formatted,
                auth_type: 'email',
                governorate,
                district
              }
            }
          };

    const { data, error } = await window.supabaseClient.auth.signUp(signupPayload);

    if (error) {
      btn.disabled = false;
      showToast(formatCloudError(error, 'تعذر إنشاء الحساب.'), 'error');
      return;
    }

    let activeSession = data?.session || null;
    let activeUser = data?.user || null;

    // إذا تم تأكيد البريد الداخلي عبر trigger قاعدة البيانات دون إرجاع جلسة مباشرة من signUp، نسجّل الدخول فوراً
    if (!activeSession && method === 'phone' && activeUser) {
      const { data: loginData, error: loginErr } = await window.supabaseClient.auth.signInWithPassword({
        email: signupPayload.email,
        password
      });
      if (!loginErr && loginData?.session && loginData?.user) {
        activeSession = loginData.session;
        activeUser = loginData.user;
      }
    }

    btn.disabled = false;

    if (activeSession && activeUser) {
      const { error: profErr } = await window.supabaseClient
        .from('profiles')
        .update({
          full_name: fullName,
          phone: phoneCheck.formatted,
          governorate,
          district
        })
        .eq('id', activeUser.id);

      if (profErr) {
        showToast(formatCloudError(profErr, 'تم إنشاء الحساب ولكن تعذر حفظ رقم الجوال.'), 'error');
      }
      authState.user = activeUser;
      await loadUserProfile(activeUser);
      e.target.reset();
      showToast('تم إنشاء الحساب وتسجيل الدخول بنجاح!', 'success');
      renderAll();
    } else if (method === 'phone') {
      e.target.reset();
      switchAuthTab('login');
      showToast('تم إنشاء الحساب! يمكنك الآن تسجيل الدخول برقم الجوال وكلمة المرور.', 'success');
    } else {
      e.target.reset();
      switchAuthTab('login');
      showToast('تم إنشاء الحساب! يرجى تأكيد بريدك الإلكتروني ثم تسجيل الدخول.', 'success');
    }
  }

  async function handleVerifySignupOtp() {
    if (!window.supabaseClient) return;
    const phone = authMethodState.pendingSignupPhone;
    const token = document.getElementById('signup-otp-code')?.value.trim();
    if (!phone || !token) {
      showToast('يرجى إدخال رمز التحقق المرسل إلى جوالك.', 'error');
      return;
    }

    const btn = document.getElementById('signup-verify-otp-btn');
    if (btn) btn.disabled = true;
    const { data, error } = await window.supabaseClient.auth.verifyOtp({
      phone,
      token,
      type: 'sms'
    });
    if (btn) btn.disabled = false;

    if (error) {
      showToast(formatCloudError(error, 'تعذر التحقق من الرمز.'), 'error');
      return;
    }

    if (data?.user) {
      const pending = authMethodState.pendingSignupProfile;
      if (pending) {
        await window.supabaseClient
          .from('profiles')
          .update(pending)
          .eq('id', data.user.id);
      }
      authState.user = data.user;
      await loadUserProfile(data.user);
      authMethodState.pendingSignupPhone = '';
      authMethodState.pendingSignupProfile = null;
      document.getElementById('auth-signup-form')?.reset();
      const otpBox = document.getElementById('signup-otp-box');
      if (otpBox) otpBox.hidden = true;
      showToast('تم تأكيد رقم الجوال وتسجيل الدخول بنجاح!', 'success');
      renderAll();
    }
  }

  async function handleResetPasswordSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient) {
      showToast('اتصال Supabase غير مهيأ.', 'error');
      return;
    }

    const method = authMethodState.reset;
    const btn = document.getElementById('reset-submit-btn');

    if (method === 'phone') {
      const phoneCheck = normalizePhoneNumber(document.getElementById('reset-phone').value);
      if (!phoneCheck.valid) {
        showToast(phoneCheck.error, 'error');
        return;
      }

      await withButtonLoading(btn, async () => {
        try {
          const { error } = await window.supabaseClient.rpc('submit_phone_recovery_request', {
            p_phone: phoneCheck.formatted
          });
          if (error) {
            showToast(`تعذر إرسال طلب الاستعادة: ${formatCloudError(error)}`, 'error');
            return;
          }

          authMethodState.pendingResetPhone = phoneCheck.formatted;
          const successBox = document.getElementById('reset-success-box');
          const successText = document.getElementById('reset-success-text');
          if (successText) {
            successText.textContent = `تم إرسال طلب استعادة كلمة المرور للرقم (${phoneCheck.formatted}) إلى إدارة تكافل. يمكنك متابعة الطلب مباشرة عبر زر الواتساب أدناه.`;
          }
          if (successBox) successBox.hidden = false;
          showToast('تم إرسال طلب الاستعادة إلى إدارة تكافل بنجاح!', 'success');
        } catch (err) {
          console.error('submit_phone_recovery_request error:', err);
          notifyCloudError(formatCloudError(err));
        }
      });
      return;
    }

    const email = document.getElementById('reset-email').value.trim();
    if (!email) {
      showToast('يرجى إدخال البريد الإلكتروني.', 'error');
      return;
    }

    btn.disabled = true;
    const { error } = await window.supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    btn.disabled = false;

    if (error) {
      showToast(`تعذر إرسال رابط الاستعادة: ${formatCloudError(error)}`, 'error');
      return;
    }

    e.target.reset();
    showToast('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.', 'success');
  }

  function handleResetWhatsAppSupport() {
    const rawInput = document.getElementById('reset-phone')?.value || authMethodState.pendingResetPhone || '';
    const phoneCheck = rawInput.trim() ? normalizePhoneNumber(rawInput) : { valid: false, formatted: '' };
    const phoneDisplay = phoneCheck.valid ? phoneCheck.formatted : rawInput.trim();
    const waText = phoneDisplay
      ? `*طلب استعادة كلمة المرور - منصة تكافل*\nمرحبًا إدارة تكافل، أرغب في استعادة كلمة المرور لحسابي المسجل برقم الجوال: ${phoneDisplay}`
      : `*طلب استعادة كلمة المرور - منصة تكافل*\nمرحبًا إدارة تكافل، أرغب في المساعدة لاستعادة كلمة المرور لحسابي المسجل برقم الجوال.`;
    const waUrl = `https://wa.me/967771817787?text=${encodeURIComponent(waText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  async function handleProfilePasswordChange(e) {
    e.preventDefault();
    if (!requireAuth('يرجى تسجيل الدخول أولًا لتغيير كلمة المرور.')) return;
    if (!ensureCloudClient()) return;

    const currentEl = document.getElementById('profile-current-password');
    const newEl = document.getElementById('profile-new-password');
    const confirmEl = document.getElementById('profile-confirm-password');
    const btn = document.getElementById('profile-change-password-btn');

    const currentPassword = currentEl ? currentEl.value : '';
    const newPassword = newEl ? newEl.value : '';
    const confirmPassword = confirmEl ? confirmEl.value : '';

    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('يرجى تعبئة جميع حقول كلمة المرور.', 'error');
      return;
    }

    if (newPassword.length < 6) {
      showToast('كلمة المرور الجديدة يجب أن تتكون من 6 أحرف على الأقل.', 'error');
      newEl?.focus();
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast('كلمتا المرور الجديدتان غير متطابقتين.', 'error');
      confirmEl?.focus();
      return;
    }

    if (newPassword === currentPassword) {
      showToast('يرجى إدخال كلمة مرور جديدة مختلفة عن الحالية.', 'error');
      newEl?.focus();
      return;
    }

    await withButtonLoading(btn, async () => {
      try {
        const { data: userData, error: userErr } = await window.supabaseClient.auth.getUser();
        const authEmail = userData?.user?.email || authState.user?.email || '';
        if (userErr || !authEmail) {
          showToast('تعذر التحقق من جلسة الحساب الحالية. يرجى إعادة تسجيل الدخول.', 'error');
          return;
        }

        const { error: verifyErr } = await window.supabaseClient.auth.signInWithPassword({
          email: authEmail,
          password: currentPassword
        });
        if (verifyErr) {
          showToast('كلمة المرور الحالية غير صحيحة.', 'error');
          currentEl?.focus();
          return;
        }

        const { error: updateErr } = await window.supabaseClient.auth.updateUser({
          password: newPassword
        });
        if (updateErr) {
          showToast(`تعذر تحديث كلمة المرور: ${formatCloudError(updateErr)}`, 'error');
          return;
        }

        e.target.reset();
        [currentEl, newEl, confirmEl].forEach((input) => {
          if (!input) return;
          if (input.type === 'text') {
            const toggleBtn = document.querySelector(`.password-toggle-btn[data-toggle-password="${input.id}"]`);
            if (toggleBtn) toggleBtn.click();
            else input.type = 'password';
          }
        });
        showToast('تم تحديث كلمة المرور بنجاح.', 'success');
      } catch (err) {
        console.error('handleProfilePasswordChange error:', err);
        notifyCloudError(formatCloudError(err));
      }
    });
  }

  async function handleUpdatePasswordSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient) return;
    const newPassword = document.getElementById('new-password-input').value;
    const newPasswordConfirm = document.getElementById('new-password-confirm')?.value ?? newPassword;
    if (newPassword.length < 6) {
      showToast('كلمة المرور يجب أن لا تقل عن 6 أحرف.', 'error');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      showToast('كلمتا المرور غير متطابقتين.', 'error');
      return;
    }
    const btn = e.target.querySelector('button[type="submit"]');
    await withButtonLoading(btn, async () => {
      const { error } = await window.supabaseClient.auth.updateUser({ password: newPassword });
      if (error) {
        showToast(`تعذر تحديث كلمة المرور: ${formatCloudError(error)}`, 'error');
        return;
      }
      authState.recoveryMode = false;
      e.target.reset();
      showToast('تم تحديث كلمة المرور بنجاح!', 'success');
      renderAccount();
    });
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient || !authState.user) return;

    const fullName = document.getElementById('profile-full-name').value.trim();
    const phoneRaw = document.getElementById('profile-phone').value.trim();
    const governorate = document.getElementById('profile-gov').value;
    const district = document.getElementById('profile-district').value;

    if (!fullName) {
      showToast('الاسم الكامل مطلوب.', 'error');
      return;
    }

    const phoneCheck = normalizePhoneNumber(phoneRaw);
    if (!phoneCheck.valid) {
      showToast(phoneCheck.error, 'error');
      return;
    }

    const btn = document.getElementById('profile-save-btn');
    btn.disabled = true;

    const currentPhone = String(authState.profile?.phone || '').trim();
    const phoneChanged = phoneCheck.formatted !== currentPhone;
    const isPhoneAuth =
      String(authState.user.email || '').toLowerCase().endsWith('@phone.takafol.app') ||
      authState.user.user_metadata?.auth_type === 'phone';

    if (phoneChanged) {
      const isAvailable = await checkPhoneAvailable(phoneCheck.formatted);
      if (!isAvailable) {
        btn.disabled = false;
        showToast('رقم الجوال هذا مستخدم بالفعل في حساب آخر.', 'error');
        return;
      }

      if (isPhoneAuth) {
        const { error: syncErr } = await window.supabaseClient.rpc('update_own_phone_auth', {
          new_raw_phone: phoneCheck.formatted
        });
        if (syncErr) {
          btn.disabled = false;
          showToast(`تعذر مزامنة رقم الجوال مع الحساب: ${formatCloudError(syncErr, syncErr.message)}`, 'error');
          return;
        }
        const { data: refreshed, error: refreshErr } = await window.supabaseClient.auth.refreshSession();
        if (!refreshErr && refreshed?.user) {
          authState.user = refreshed.user;
        }
      }
    }

    const updatePayload = {
      full_name: fullName,
      phone: phoneCheck.formatted,
      governorate,
      district
    };

    const { data, error } = await window.supabaseClient
      .from('profiles')
      .update(updatePayload)
      .eq('id', authState.user.id)
      .select(PROFILE_COLUMNS)
      .single();
    btn.disabled = false;

    if (error) {
      showToast(`تعذر حفظ البيانات: ${formatCloudError(error, error.message)}`, 'error');
      return;
    }

    authState.profile = data;
    updateAuthHeaderAndGuards();
    renderAccount();
    showToast('تم تحديث بيانات ملفك الشخصي بنجاح.', 'success');
  }

  function openReportModal(targetType = 'other', targetId = '', targetLabel = '') {
    if (!requireAuth('يرجى تسجيل الدخول أولًا لإرسال بلاغ.')) return;
    const modal = document.getElementById('report-modal');
    const form = document.getElementById('report-form');
    if (!modal || !form) return;

    form.reset();
    const allowed = ['donation', 'need', 'user', 'volunteer', 'other'];
    const safeType = allowed.includes(targetType) ? targetType : 'other';
    document.getElementById('report-target-type').value = safeType;
    document.getElementById('report-target-id').value = targetId || '';
    document.getElementById('report-type-group').hidden = Boolean(targetId);
    document.getElementById('report-target-summary').textContent = targetLabel
      ? `الإبلاغ عن: ${targetLabel}`
      : 'أدخل سبب البلاغ وسيتم إرساله بسرية إلى فريق الإدارة.';

    modal.hidden = false;
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    if (!requireAuth('يرجى تسجيل الدخول أولًا لإرسال بلاغ.')) return;
    if (!ensureCloudClient()) return;

    const targetType = document.getElementById('report-target-type').value;
    const targetId = document.getElementById('report-target-id').value.trim();
    const reason = document.getElementById('report-reason').value.trim();
    const details = document.getElementById('report-details').value.trim();

    if (!['donation', 'need', 'user', 'volunteer', 'other'].includes(targetType)) {
      showToast('نوع البلاغ غير صالح.', 'error');
      return;
    }
    if (reason.length < 3) {
      showToast('يرجى كتابة سبب البلاغ (3 أحرف على الأقل).', 'error');
      return;
    }

    const btn = document.getElementById('report-submit-btn');
    btn.disabled = true;
    try {
      const { error } = await window.supabaseClient.from('reports').insert({
        reporter_id: authState.user.id,
        target_type: targetType,
        target_id: targetId || null,
        reason,
        details
      });

      if (error) {
        showToast(`تعذر إرسال البلاغ: ${error.message}`, 'error');
        return;
      }

      document.getElementById('report-modal').hidden = true;
      e.target.reset();
      showToast('تم إرسال البلاغ للإدارة بنجاح.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('handleReportSubmit error:', err);
      notifyCloudError();
    } finally {
      btn.disabled = false;
    }
  }

  async function handleLogout() {
    if (!window.supabaseClient) return;
    teardownRealtimeSubscriptions();
    await window.supabaseClient.auth.signOut();
    authState.user = null;
    authState.profile = null;
    authState.recoveryMode = false;
    authState.reports = [];
    commState.notifications = [];
    commState.conversations = [];
    commState.activeConversationId = null;
    commState.messages = [];
    updateAuthHeaderAndGuards();
    showToast('تم تسجيل الخروج بنجاح.', 'success');
    navigateTo('home');
  }

  // مراقبة حالة الاتصال بالإنترنت وعرض شريط تنبيه للمستخدم
  function initNetworkStatusMonitoring() {
    const banner = document.getElementById('offline-banner');
    const syncBanner = () => {
      const online = navigator.onLine !== false;
      if (banner) banner.hidden = online;
    };
    syncBanner();
    window.addEventListener('offline', () => {
      syncBanner();
      showToast('انقطع الاتصال بالإنترنت. يرجى التحقق من الشبكة.', 'error');
    });
    window.addEventListener('online', () => {
      syncBanner();
      showToast('عاد الاتصال بالإنترنت، جارٍ تحديث البيانات...', 'success');
      if (window.supabaseClient) {
        loadCloudState(true).catch(() => {});
      }
    });
  }

  // ضبط شريط الحالة في تطبيق الأندرويد (أيقونات داكنة واضحة على خلفية فاتحة)
  function initNativeStatusBar() {
    try {
      const sb = window.Capacitor?.Plugins?.StatusBar;
      if (sb && window.Capacitor?.isNativePlatform?.()) {
        sb.setOverlaysWebView?.({ overlay: false }).catch(() => {});
        sb.setStyle?.({ style: 'LIGHT' }).catch(() => {});
        sb.setBackgroundColor?.({ color: '#FFFFFF' }).catch(() => {});
      }
    } catch {
      // تجاهل في بيئة المتصفح
    }
  }

  // نظام "تواصل معنا" للزوار والأعضاء (واتساب + إرسال مباشر للإدارة)
  function initContactModal() {
    const openBtn = document.getElementById('open-contact-modal-btn');
    const modal = document.getElementById('contact-us-modal');
    const closeBtn = document.getElementById('close-contact-modal');
    const subjectInput = document.getElementById('contact-subject-input');
    const messageInput = document.getElementById('contact-message-input');
    const sendAppBtn = document.getElementById('contact-send-app-btn');
    const sendWaBtn = document.getElementById('contact-send-whatsapp-btn');

    if (!modal || !subjectInput || !messageInput) return;

    const resetAndClose = () => {
      subjectInput.value = '';
      messageInput.value = '';
      const card = modal.querySelector('.contact-modal-card');
      if (card) card.style.maxHeight = '';
      modal.hidden = true;
    };

    const syncModalViewportHeight = () => {
      if (modal.hidden) return;
      const card = modal.querySelector('.contact-modal-card');
      if (!card) return;
      if (window.visualViewport) {
        card.style.maxHeight = `${Math.max(260, Math.round(window.visualViewport.height - 20))}px`;
      }
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        syncModalViewportHeight();
        const activeEl = document.activeElement;
        if (!modal.hidden && (activeEl === subjectInput || activeEl === messageInput)) {
          setTimeout(() => {
            activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }, 50);
        }
      });
    }

    [subjectInput, messageInput].forEach((el) => {
      el.addEventListener('focus', () => {
        syncModalViewportHeight();
        setTimeout(() => {
          el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }, 120);
      });
    });

    if (openBtn) {
      openBtn.addEventListener('click', () => {
        subjectInput.value = '';
        messageInput.value = '';
        modal.hidden = false;
        syncModalViewportHeight();
        setTimeout(() => subjectInput.focus(), 60);
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', resetAndClose);
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        resetAndClose();
      }
    });

    const getValidatedContactFields = () => {
      const subject = subjectInput.value.trim();
      const message = messageInput.value.trim();
      if (!subject) {
        showToast('يرجى إدخال عنوان الرسالة.', 'error');
        subjectInput.focus();
        return null;
      }
      if (!message) {
        showToast('يرجى إدخال محتوى الرسالة.', 'error');
        messageInput.focus();
        return null;
      }
      return { subject, message };
    };

    if (sendWaBtn) {
      sendWaBtn.addEventListener('click', () => {
        const fields = getValidatedContactFields();
        if (!fields) return;

        let formatted = `*رسالة من منصة تكافل*\n*العنوان:* ${fields.subject}\n\n${fields.message}`;
        if (authState.user && authState.profile) {
          const senderName = authState.profile.full_name?.trim();
          const senderPhone = authState.profile.phone?.trim();
          if (senderName || senderPhone) {
            formatted += `\n\n— *المرسل:* ${senderName || 'عضو مسجل'}${senderPhone ? ` (${senderPhone})` : ''}`;
          }
        }

        const waUrl = `https://wa.me/967771817787?text=${encodeURIComponent(formatted)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        resetAndClose();
        showToast('تم فتح واتساب لإرسال رسالتك إلى إدارة تكافل.', 'success');
      });
    }

    if (sendAppBtn) {
      sendAppBtn.addEventListener('click', () =>
        withButtonLoading(sendAppBtn, async () => {
          const fields = getValidatedContactFields();
          if (!fields) return;
          if (!window.supabaseClient) {
            showToast('تعذر الاتصال بالخادم حاليًا. يمكنك استخدام الإرسال عبر واتساب.', 'error');
            return;
          }
          try {
            const { error } = await window.supabaseClient.rpc('submit_public_contact_message', {
              p_subject: fields.subject,
              p_message: fields.message
            });
            if (error) {
              showToast(`تعذر إرسال الرسالة: ${formatCloudError(error)}`, 'error');
              return;
            }
            resetAndClose();
            showToast('تم إرسال رسالتك إلى إدارة تكافل بنجاح، شكرًا لتواصلك معنا!', 'success');
          } catch (err) {
            console.error('submit_public_contact_message error:', err);
            notifyCloudError(formatCloudError(err));
          }
        })
      );
    }
  }

  function generateReadablePassword() {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghjkmnpqrstuvwxyz';
    const digits = '23456789';
    const pick = (str) => str[Math.floor(Math.random() * str.length)];
    return `${pick(letters)}${pick(lower)}${pick(lower)}@${pick(digits)}${pick(digits)}${pick(digits)}${pick(digits)}`;
  }

  function openAdminResetPasswordModal(userId, fullName, phone, reportId = '') {
    if (!isAdmin()) {
      showToast('هذه الميزة متاحة لمدير النظام فقط.', 'error');
      return;
    }
    const modal = document.getElementById('admin-reset-password-modal');
    if (!modal) return;

    document.getElementById('admin-pw-target-id').value = userId || '';
    document.getElementById('admin-pw-report-id').value = reportId || '';
    document.getElementById('admin-pw-member-phone').value = phone || '';
    document.getElementById('admin-pw-member-name').value = fullName || 'عضو';

    const summaryEl = document.getElementById('admin-pw-member-summary');
    if (summaryEl) {
      summaryEl.textContent = phone
        ? `العضو: ${fullName || 'عضو'} — الجوال: ${phone}`
        : `العضو: ${fullName || 'عضو'}`;
    }

    const inputEl = document.getElementById('admin-new-password-input');
    if (inputEl) inputEl.value = '';

    const successBox = document.getElementById('admin-reset-password-success');
    if (successBox) successBox.hidden = true;

    const form = document.getElementById('admin-reset-password-form');
    if (form) form.hidden = false;

    modal.hidden = false;
    setTimeout(() => inputEl?.focus(), 60);
  }

  function initAdminResetPasswordModal() {
    const modal = document.getElementById('admin-reset-password-modal');
    const closeBtn = document.getElementById('close-admin-reset-pw-modal');
    const form = document.getElementById('admin-reset-password-form');
    const genBtn = document.getElementById('admin-generate-pw-btn');
    const copyBtn = document.getElementById('admin-copy-pw-btn');
    const waBtn = document.getElementById('admin-send-password-wa-btn');

    if (!modal || !form) return;

    const closeModal = () => {
      modal.hidden = true;
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    if (genBtn) {
      genBtn.addEventListener('click', () => {
        const inputEl = document.getElementById('admin-new-password-input');
        if (inputEl) {
          inputEl.value = generateReadablePassword();
          inputEl.focus();
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAdmin() || !ensureCloudClient()) return;

      const targetUserId = document.getElementById('admin-pw-target-id').value;
      const reportId = document.getElementById('admin-pw-report-id').value || null;
      const newPassword = (document.getElementById('admin-new-password-input')?.value || '').trim();

      if (newPassword.length < 6 || newPassword.length > 72) {
        showToast('كلمة المرور يجب أن تتراوح بين 6 و 72 حرفًا.', 'error');
        return;
      }

      const submitBtn = document.getElementById('admin-reset-password-submit');
      await withButtonLoading(submitBtn, async () => {
        try {
          const { error } = await window.supabaseClient.rpc('admin_reset_member_password', {
            p_target_user_id: targetUserId,
            p_new_password: newPassword,
            p_report_id: reportId
          });
          if (error) {
            showToast(`تعذر تعيين كلمة المرور: ${formatCloudError(error)}`, 'error');
            return;
          }

          const confirmedEl = document.getElementById('admin-pw-confirmed-value');
          if (confirmedEl) confirmedEl.textContent = newPassword;

          form.hidden = true;
          const successBox = document.getElementById('admin-reset-password-success');
          if (successBox) successBox.hidden = false;

          showToast('تم اعتماد كلمة المرور الجديدة بنجاح!', 'success');
          await Promise.all([loadCommunicationsCloudData(), loadAdminCloudData()]);
          renderCommunications();
          renderAdmin();
          updateAuthHeaderAndGuards();
        } catch (err) {
          console.error('admin_reset_member_password error:', err);
          notifyCloudError(formatCloudError(err));
        }
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const pw = document.getElementById('admin-pw-confirmed-value')?.textContent || '';
        if (!pw) return;
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(pw);
          }
          showToast('تم نسخ كلمة المرور الجديدة.', 'success');
        } catch {
          showToast('تعذر النسخ التلقائي، يرجى النسخ يدويًا.', 'error');
        }
      });
    }

    if (waBtn) {
      waBtn.addEventListener('click', () => {
        const memberName = document.getElementById('admin-pw-member-name').value || 'أخي/أختي';
        const phone = document.getElementById('admin-pw-member-phone').value || '';
        const pw = document.getElementById('admin-pw-confirmed-value')?.textContent || '';
        const digits = phone.replace(/[^\d]/g, '');

        const msg =
          `مرحبًا ${memberName}،\n` +
          `تم إعادة تعيين كلمة المرور لحسابك في *منصة تكافل* بنجاح.\n\n` +
          (phone ? `📱 *رقم الجوال:* ${phone}\n` : '') +
          `🔑 *كلمة المرور الجديدة:* ${pw}\n\n` +
          `يمكنك تسجيل الدخول الآن وتغييرها من ملفك الشخصي إذا رغبت.`;

        const waUrl = digits
          ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
          : `https://wa.me/?text=${encodeURIComponent(msg)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      });
    }
  }

  // تحديث مؤقتات الفائض العاجل كل 30 ثانية
  setInterval(() => {
    let anyExpiredNow = false;
    document.querySelectorAll('[data-urgent-expires]').forEach((el) => {
      const rem = formatUrgentRemaining(el.dataset.urgentExpires);
      if (!rem) {
        anyExpiredNow = true;
      } else {
        el.textContent = `عاجل • متبقي ${rem} ساعة`;
      }
    });
    if (anyExpiredNow) {
      renderHome();
      renderDonationsPage();
    }
  }, 30000);

  function initAppInstallBanner() {
    const banner = document.getElementById('takafol-app-install-banner');
    const dismissBtn = document.getElementById('dismiss-install-banner');
    const installBtn = document.getElementById('install-app-cta');
    if (!banner || !dismissBtn || !installBtn) return;

    const DISMISS_KEY = 'takafol_app_install_dismissed_at';
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const APK_URL = './downloads/Takafol-v1.0.0.apk';

    const isCapacitorNative = Boolean(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );
    const isStandalone = Boolean(
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );

    if (isCapacitorNative || isStandalone) {
      banner.style.display = 'none';
      banner.classList.remove('is-visible');
      return;
    }

    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
      if (dismissedAt && Date.now() - dismissedAt < SEVEN_DAYS_MS) {
        banner.style.display = 'none';
        banner.classList.remove('is-visible');
        return;
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي في التصفح الخاص
    }

    let deferredPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      banner.classList.remove('is-visible');
      banner.style.display = 'none';
    });

    const hideBanner = () => {
      banner.classList.remove('is-visible');
      banner.style.display = 'none';
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        // تجاهل أخطاء التخزين المحلي
      }
    };

    dismissBtn.addEventListener('click', hideBanner);

    const triggerApkDownload = () => {
      const link = document.createElement('a');
      link.href = APK_URL;
      link.setAttribute('download', 'Takafol-v1.0.0.apk');
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('جاري تحميل تطبيق تكافل للأندرويد... افتح الملف بعد التنزيل للتثبيت', 'success');
    };

    installBtn.addEventListener('click', async () => {
      const isIOS =
        (/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      if (isIOS) {
        showToast('على أجهزة آيفون وآيباد: اضغط على زر "مشاركة ← إضافة إلى الشاشة الرئيسية".', 'success');
        return;
      }

      let apkReachable = true;
      try {
        const res = await fetch(APK_URL, { method: 'HEAD', cache: 'no-store' });
        apkReachable = res.ok;
      } catch {
        apkReachable = false;
      }

      if (apkReachable) {
        triggerApkDownload();
        return;
      }

      if (deferredPrompt) {
        try {
          await deferredPrompt.prompt();
          await deferredPrompt.userChoice;
        } finally {
          deferredPrompt = null;
        }
        return;
      }

      triggerApkDownload();
    });

    banner.style.display = '';
    banner.classList.add('is-visible');
  }

  // التهيئة الأولية
  initNativeStatusBar();
  initContactModal();
  initAdminResetPasswordModal();
  initNetworkStatusMonitoring();
  initAppInstallBanner();
  bindEvents();
  renderAll();
  initAuth();
})();



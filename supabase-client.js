/* ==========================================================================
   تهيئة عميل Supabase واختبار الاتصال بقاعدة البيانات
   ========================================================================== */

(() => {
  'use strict';

  const cfg = window.TAKAFOL_CONFIG || {};
  const url = (cfg.SUPABASE_URL || '').trim();
  const key = (cfg.SUPABASE_ANON_KEY || '').trim();

  const isPlaceholder =
    !url ||
    !key ||
    url.includes('YOUR_PROJECT_ID') ||
    key.includes('YOUR_SUPABASE');

  window.supabaseClient = null;

  if (!isPlaceholder && window.supabase && typeof window.supabase.createClient === 'function') {
    window.supabaseClient = window.supabase.createClient(url, key);
  }

  /**
   * اختبار الاتصال بقاعدة بيانات Supabase دون تعديل أي بيانات حالية.
   * @returns {Promise<{ok: boolean, message: string, details?: any}>}
   */
  window.testSupabaseConnection = async function testSupabaseConnection() {
    if (isPlaceholder) {
      return {
        ok: false,
        message: 'لم يتم إدخال Project URL أو Publishable key في ملف config.js بعد.'
      };
    }

    if (!window.supabaseClient) {
      return {
        ok: false,
        message: 'تعذر تحميل مكتبة @supabase/supabase-js. تأكد من الاتصال بالإنترنت.'
      };
    }

    try {
      const { error } = await window.supabaseClient
        .from('donations')
        .select('id', { count: 'exact', head: true });

      if (error) {
        return {
          ok: false,
          message: `فشل الاتصال بقاعدة البيانات: ${error.message}`,
          details: error
        };
      }

      return {
        ok: true,
        message: 'تم الاتصال بقاعدة بيانات Supabase بنجاح وجدول donations جاهز.'
      };
    } catch (err) {
      return {
        ok: false,
        message: `حدث خطأ غير متوقع أثناء الاتصال: ${err?.message || err}`,
        details: err
      };
    }
  };
})();

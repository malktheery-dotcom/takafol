/* ==========================================================================
   Ù…Ù†ØµØ© ØªÙƒØ§ÙÙ„ - Ø§Ù„Ù…Ù†Ø·Ù‚ Ø§Ù„Ø¨Ø±Ù…Ø¬ÙŠ ÙˆØ¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø­Ø§Ù„Ø© (LocalStorage)
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'takafol_app_state_v1';

  // Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø§Øª ÙˆØ§Ù„Ù…Ø¯ÙŠØ±ÙŠØ§Øª (ØªÙØ­Ù…Ù‘Ù„ Ù…Ù† Ø§Ù„Ù…Ù„Ù Ø§Ù„Ù…Ø³ØªÙ‚Ù„ yemen-locations.js)
  const YEMEN_LOCATIONS = (window.YEMEN_LOCATIONS && Object.keys(window.YEMEN_LOCATIONS).length > 0)
    ? window.YEMEN_LOCATIONS
    : {
        'Ø­Ø¶Ø±Ù…ÙˆØª': ['Ø§Ù„Ù…ÙƒÙ„Ø§', 'Ø³ÙŠØ¦ÙˆÙ†', 'ØªØ±ÙŠÙ…', 'Ø§Ù„Ø´Ø­Ø±', 'ØºÙŠÙ„ Ø¨Ø§ÙˆØ²ÙŠØ±'],
        'Ø¹Ø¯Ù†': ['Ø§Ù„Ù…Ù†ØµÙˆØ±Ø©', 'Ø®ÙˆØ± Ù…ÙƒØ³Ø±', 'ØµÙŠØ±Ø© (ÙƒØ±ÙŠØªØ±)', 'Ø§Ù„Ø´ÙŠØ® Ø¹Ø«Ù…Ø§Ù†', 'Ø§Ù„ØªÙˆØ§Ù‡ÙŠ'],
        'Ø£Ù…Ø§Ù†Ø© Ø§Ù„Ø¹Ø§ØµÙ…Ø©': ['Ø§Ù„Ø³Ø¨Ø¹ÙŠÙ†', 'Ø§Ù„ØªØ­Ø±ÙŠØ±', 'Ù…Ø¹ÙŠÙ†', 'Ø§Ù„ÙˆØ­Ø¯Ø©']
      };

  const NEED_STATUSES = [
    'Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©',
    'Ù…Ø¹ØªÙ…Ø¯',
    'Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚',
    'Ø¬Ø§Ø±Ù ØªÙˆÙÙŠØ± Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©',
    'Ø§ÙƒØªÙ…Ù„ Ø¬Ø²Ø¦ÙŠÙ‹Ø§',
    'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©'
  ];

  // Ø¯Ø§Ù„Ø© Ù…Ø³Ø§Ø¹Ø¯Ø© Ù„Ø­Ù…Ø§ÙŠØ© Ø§Ù„Ù†ØµÙˆØµ Ù…Ù† XSS
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayStr() {
    return new Date().toISOString().split('T')[0];
  }

  function getFutureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  // Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ© Ø¹Ù†Ø¯ ÙØªØ­ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ Ù„Ø£ÙˆÙ„ Ù…Ø±Ø©
  function createInitialData() {
    return {
      donations: [
        {
          id: 'don_demo_1',
          title: 'Ø³Ù„Ø§Ù„ ØºØ°Ø§Ø¦ÙŠØ© Ø£Ø³Ø§Ø³ÙŠØ© (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          type: 'Ø·Ø¹Ø§Ù…',
          description: 'Ø³Ù„Ø§Ù„ ØºØ°Ø§Ø¦ÙŠØ© ØªØ­ØªÙˆÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ø±Ø² ÙˆØ§Ù„Ø¯Ù‚ÙŠÙ‚ ÙˆØ§Ù„Ø²ÙŠØª ÙˆØ§Ù„Ø³ÙƒØ±ØŒ Ù…ØºÙ„ÙØ© ÙˆØ¬Ø§Ù‡Ø²Ø© Ù„Ù„ØªØ³Ù„ÙŠÙ….',
          quantity: 6,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'Ø­Ø¶Ø±Ù…ÙˆØª',
          district: 'Ø§Ù„Ù…ÙƒÙ„Ø§',
          deliveryMethod: 'ØªØ³Ù„ÙŠÙ… Ø¹Ø¨Ø± Ù…ØªØ·ÙˆØ¹ ØªÙƒØ§ÙÙ„',
          expiryDate: getFutureDate(14),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000 * 2
        },
        {
          id: 'don_demo_2',
          title: 'Ù…Ù„Ø§Ø¨Ø³ Ø£Ø·ÙØ§Ù„ Ø¬Ø¯ÙŠØ¯Ø© ÙˆÙ…Ø±ØªØ¨Ø© (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          type: 'Ù…Ù„Ø§Ø¨Ø³',
          description: 'Ù…Ø¬Ù…ÙˆØ¹Ø© Ù…Ù„Ø§Ø¨Ø³ Ø£Ø·ÙØ§Ù„ Ù„Ù„Ø£Ø¹Ù…Ø§Ø± Ù…Ù† 4 Ø¥Ù„Ù‰ 10 Ø³Ù†ÙˆØ§ØªØŒ Ù†Ø¸ÙŠÙØ© ÙˆÙ…ØºØ³ÙˆÙ„Ø© ÙˆÙ…Ø±ØªØ¨Ø©.',
          quantity: 12,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'Ø¹Ø¯Ù†',
          district: 'Ø§Ù„Ù…Ù†ØµÙˆØ±Ø©',
          deliveryMethod: 'Ø§Ø³ØªÙ„Ø§Ù… Ù…Ù† Ù†Ù‚Ø·Ø© ØªØ¬Ù…ÙŠØ¹ Ù‚Ø±ÙŠØ¨Ø©',
          expiryDate: getFutureDate(25),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000 * 3
        },
        {
          id: 'don_demo_3',
          title: 'Ø¨Ø·Ø§Ù†ÙŠØ§Øª ÙˆÙ…ÙØ§Ø±Ø´ Ø´ØªÙˆÙŠØ© (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          type: 'Ø£Ø«Ø§Ø«',
          description: 'Ø¨Ø·Ø§Ù†ÙŠØ§Øª Ø¯Ø§ÙØ¦Ø© Ø¨Ø­Ø§Ù„Ø© Ù…Ù…ØªØ§Ø²Ø© ÙˆÙ…Ù†Ø§Ø³Ø¨Ø© Ù„Ù„Ø£Ø³Ø± Ø§Ù„Ù…Ø­ØªØ§Ø¬Ø©.',
          quantity: 8,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'ØµÙ†Ø¹Ø§Ø¡',
          district: 'Ø§Ù„Ø³Ø¨Ø¹ÙŠÙ†',
          deliveryMethod: 'ØªØ³Ù„ÙŠÙ… Ø¹Ø¨Ø± Ù…ØªØ·ÙˆØ¹ ØªÙƒØ§ÙÙ„',
          expiryDate: getFutureDate(30),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000
        },
        {
          id: 'don_demo_4',
          title: 'Ù…Ø±ÙˆØ­Ø© Ø³Ù‚ÙÙŠØ© ÙˆÙ…ØµØ§Ø¨ÙŠØ­ Ø´Ø­Ù† (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          type: 'Ø£Ø¬Ù‡Ø²Ø©',
          description: 'Ø£Ø¬Ù‡Ø²Ø© Ù…Ù†Ø²Ù„ÙŠØ© Ø¨Ø­Ø§Ù„Ø© Ø¬ÙŠØ¯Ø© Ø¬Ø¯Ù‹Ø§ ØªØ¹Ù…Ù„ Ø¨ÙƒÙØ§Ø¡Ø© ÙˆØªÙ†Ø§Ø³Ø¨ Ø§Ù„Ø£Ø³Ø± ÙÙŠ Ø§Ù„Ù…Ù†Ø§Ø·Ù‚ Ø§Ù„Ø­Ø§Ø±Ø©.',
          quantity: 3,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'Ø­Ø¶Ø±Ù…ÙˆØª',
          district: 'Ø³ÙŠØ¦ÙˆÙ†',
          deliveryMethod: 'ØªÙˆØµÙŠÙ„ Ù…Ø¨Ø§Ø´Ø± Ù…Ù† Ø§Ù„Ù…ØªØ¨Ø±Ø¹',
          expiryDate: getFutureDate(20),
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 43200000
        },
        {
          id: 'don_demo_5',
          title: 'Ø­Ù‚Ø§Ø¦Ø¨ ÙˆÙ‚Ø±Ø·Ø§Ø³ÙŠØ© Ù…Ø¯Ø±Ø³ÙŠØ© (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          type: 'Ù…Ø³ØªÙ„Ø²Ù…Ø§Øª',
          description: 'Ø­Ù‚Ø§Ø¦Ø¨ Ù…Ø¯Ø±Ø³ÙŠØ© Ù…Ø¹ Ø¯ÙØ§ØªØ± ÙˆØ£Ù‚Ù„Ø§Ù… Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø£Ø³Ø§Ø³ÙŠØ©.',
          quantity: 10,
          reservedQuantity: 0,
          interestStatus: null,
          reservedByUser: 0,
          deliveryConfirmed: false,
          governorate: 'Ø¹Ø¯Ù†',
          district: 'Ø®ÙˆØ± Ù…ÙƒØ³Ø±',
          deliveryMethod: 'Ø§Ø³ØªÙ„Ø§Ù… Ù…Ù† Ù†Ù‚Ø·Ø© ØªØ¬Ù…ÙŠØ¹ Ù‚Ø±ÙŠØ¨Ø©',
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
          title: 'Ø³Ù„Ø§Ù„ ØºØ°Ø§Ø¦ÙŠØ© Ù„Ø£Ø³Ø± Ù…ØªØ¹ÙÙØ©',
          type: 'Ø·Ø¹Ø§Ù…',
          description: 'Ø­Ø§Ø¬Ø© Ø¹Ø§Ø¬Ù„Ø© Ù„Ø³Ù„Ø§Ù„ ØºØ°Ø§Ø¦ÙŠØ© Ù„Ø£Ø³Ø± Ù…ØªØ¹ÙÙØ© ÙÙŠ Ø§Ù„Ù…Ù†Ø·Ù‚Ø© (Ø¨ÙŠØ§Ù† ØªØ¬Ø±ÙŠØ¨ÙŠ).',
          quantity: 5,
          fulfilledQuantity: 2,
          governorate: 'Ø­Ø¶Ø±Ù…ÙˆØª',
          district: 'Ø§Ù„Ù…ÙƒÙ„Ø§',
          urgency: 'Ø¹Ø§Ø¬Ù„ Ø¬Ø¯Ù‹Ø§',
          status: 'Ø§ÙƒØªÙ…Ù„ Ø¬Ø²Ø¦ÙŠÙ‹Ø§',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000 * 2
        },
        {
          id: 'need_demo_2',
          title: 'Ù…Ù„Ø§Ø¨Ø³ Ù…ÙˆØ³Ù…ÙŠØ© Ù„Ù„Ø£Ø·ÙØ§Ù„',
          type: 'Ù…Ù„Ø§Ø¨Ø³',
          description: 'Ù…Ù„Ø§Ø¨Ø³ Ù…ÙˆØ³Ù…ÙŠØ© Ù„Ø£Ø·ÙØ§Ù„ Ø£Ø³Ø±Ø© Ù…ÙƒÙˆÙ†Ø© Ù…Ù† 4 Ø£ÙØ±Ø§Ø¯ (Ø¨ÙŠØ§Ù† ØªØ¬Ø±ÙŠØ¨ÙŠ).',
          quantity: 4,
          fulfilledQuantity: 1,
          governorate: 'Ø¹Ø¯Ù†',
          district: 'Ø§Ù„Ù…Ù†ØµÙˆØ±Ø©',
          urgency: 'Ø¹Ø§Ø¬Ù„',
          status: 'Ù…Ø¹ØªÙ…Ø¯',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 86400000
        },
        {
          id: 'need_demo_6',
          title: 'Ø­Ø§Ø¬Ø© Ø¥Ù„Ù‰ 10 Ø¨Ø·Ø§Ù†ÙŠØ§Øª Ø´ØªÙˆÙŠØ©',
          type: 'Ø£Ø«Ø§Ø«',
          description: 'ØªÙˆÙÙŠØ± 10 Ø¨Ø·Ø§Ù†ÙŠØ§Øª Ø´ØªÙˆÙŠØ© Ù„Ø£Ø³Ø± Ù…ØªØ¹ÙÙØ© ÙÙŠ Ø§Ù„Ù…Ù†Ø·Ù‚Ø©ØŒ ÙŠÙ…ÙƒÙ† Ù„Ø£ÙƒØ«Ø± Ù…Ù† Ù…ØªØ¨Ø±Ø¹ Ø§Ù„Ù…Ø³Ø§Ù‡Ù…Ø© (Ø¨ÙŠØ§Ù† ØªØ¬Ø±ÙŠØ¨ÙŠ).',
          quantity: 10,
          fulfilledQuantity: 4,
          governorate: 'ØµÙ†Ø¹Ø§Ø¡',
          district: 'Ø§Ù„Ø³Ø¨Ø¹ÙŠÙ†',
          urgency: 'Ø¹Ø§Ø¬Ù„',
          status: 'Ø§ÙƒØªÙ…Ù„ Ø¬Ø²Ø¦ÙŠÙ‹Ø§',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 50000000
        },
        {
          id: 'need_demo_3',
          title: 'Ù…Ø³ØªÙ„Ø²Ù…Ø§Øª ÙˆØ­Ù‚Ø§Ø¦Ø¨ Ù…Ø¯Ø±Ø³ÙŠØ©',
          type: 'Ù…Ø³ØªÙ„Ø²Ù…Ø§Øª',
          description: 'ØªÙˆÙÙŠØ± Ù…Ø³ØªÙ„Ø²Ù…Ø§Øª Ù…Ø¯Ø±Ø³ÙŠØ© Ù„Ø·Ù„Ø§Ø¨ Ù…Ø­ØªØ§Ø¬ÙŠÙ† Ø¨Ø¯Ø§ÙŠØ© Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ (Ø¨ÙŠØ§Ù† ØªØ¬Ø±ÙŠØ¨ÙŠ).',
          quantity: 6,
          fulfilledQuantity: 3,
          governorate: 'ØµÙ†Ø¹Ø§Ø¡',
          district: 'Ù…Ø¹ÙŠÙ†',
          urgency: 'Ù…ØªÙˆØ³Ø·',
          status: 'Ø¬Ø§Ø±Ù ØªÙˆÙÙŠØ± Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©',
          allowPartial: true,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 40000000
        },
        {
          id: 'need_demo_4',
          title: 'Ù…Ø±ÙˆØ­Ø© Ù…Ù†Ø²Ù„ÙŠØ© Ù„ÙƒØ¨Ø§Ø± Ø§Ù„Ø³Ù†',
          type: 'Ø£Ø¬Ù‡Ø²Ø©',
          description: 'Ø¬Ù‡Ø§Ø² ØªØ¨Ø±ÙŠØ¯ Ø£Ùˆ Ù…Ø±ÙˆØ­Ø© Ù…Ù†Ø²Ù„ÙŠØ© Ù„Ø£Ø³Ø±Ø© Ù„Ø¯ÙŠÙ‡Ø§ ÙƒØ¨Ø§Ø± Ø³Ù† (Ø¨ÙŠØ§Ù† ØªØ¬Ø±ÙŠØ¨ÙŠ).',
          quantity: 1,
          fulfilledQuantity: 0,
          governorate: 'Ø­Ø¶Ø±Ù…ÙˆØª',
          district: 'Ø³ÙŠØ¦ÙˆÙ†',
          urgency: 'Ø¹Ø§Ø¬Ù„',
          status: 'Ù…Ø¹ØªÙ…Ø¯',
          allowPartial: false,
          image: '',
          hidden: false,
          isUserCreated: false,
          createdAt: Date.now() - 18000000
        },
        {
          id: 'need_demo_5',
          title: 'ÙˆØ¬Ø¨Ø§Øª Ø¬Ø§ÙØ© ÙˆÙ…ÙˆØ§Ø¯ ØªÙ…ÙˆÙŠÙ†ÙŠØ©',
          type: 'Ø·Ø¹Ø§Ù…',
          description: 'ØªÙ… ØªØ£Ù…ÙŠÙ† ÙˆØ¬Ø¨Ø§Øª Ø¬Ø§ÙØ© ÙˆÙ…ÙˆØ§Ø¯ ØªÙ…ÙˆÙŠÙ†ÙŠØ© Ù„Ø£Ø³Ø±Ø© Ù…ØªØ¹ÙÙØ© (Ø¨ÙŠØ§Ù† ØªØ¬Ø±ÙŠØ¨ÙŠ Ù…ÙƒØªÙ…Ù„).',
          quantity: 3,
          fulfilledQuantity: 3,
          governorate: 'Ø¹Ø¯Ù†',
          district: 'ÙƒØ±ÙŠØªØ±',
          urgency: 'Ø¹Ø§Ø¯ÙŠ',
          status: 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©',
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
          name: 'Ø³Ø§Ù„Ù… Ø§Ù„Ø­Ø¶Ø±Ù…ÙŠ (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          region: 'Ø­Ø¶Ø±Ù…ÙˆØª - Ø§Ù„Ù…ÙƒÙ„Ø§',
          type: 'ØªÙˆØµÙŠÙ„ Ø§Ù„ØªØ¨Ø±Ø¹Ø§Øª',
          availability: 'Ù…Ø³Ø§Ø¡Ù‹',
          isUserCreated: false
        },
        {
          id: 'vol_demo_2',
          name: 'Ø£Ù…Ù„ Ø§Ù„Ø¹Ø¯Ù†ÙŠ (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          region: 'Ø¹Ø¯Ù† - Ø§Ù„Ù…Ù†ØµÙˆØ±Ø©',
          type: 'ÙØ±Ø² ÙˆØªØ¬Ù‡ÙŠØ²',
          availability: 'Ø¹Ø·Ù„Ø© Ù†Ù‡Ø§ÙŠØ© Ø§Ù„Ø£Ø³Ø¨ÙˆØ¹',
          isUserCreated: false
        },
        {
          id: 'vol_demo_3',
          name: 'Ø¹Ø¨Ø¯Ø§Ù„Ù„Ù‡ Ø§Ù„ØµÙ†Ø¹Ø§Ù†ÙŠ (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
          region: 'ØµÙ†Ø¹Ø§Ø¡ - Ø§Ù„Ø³Ø¨Ø¹ÙŠÙ†',
          type: 'ØªÙ†Ø³ÙŠÙ‚ Ù…ÙŠØ¯Ø§Ù†ÙŠ',
          availability: 'Ù…Ø±Ù† Ø­Ø³Ø¨ Ø§Ù„Ø­Ø§Ø¬Ø©',
          isUserCreated: false
        }
      ],
      volunteerTasks: [
        {
          id: 'task_demo_1',
          title: 'ØªÙˆØµÙŠÙ„ 6 Ø³Ù„Ø§Ù„ ØºØ°Ø§Ø¦ÙŠØ© ÙÙŠ Ø§Ù„Ù…ÙƒÙ„Ø§',
          region: 'Ø­Ø¶Ø±Ù…ÙˆØª - Ø§Ù„Ù…ÙƒÙ„Ø§',
          time: 'Ø§Ù„ÙŠÙˆÙ… 4:00 Ø¹ØµØ±Ù‹Ø§',
          neededCount: 3,
          joinedCount: 1,
          joinedByMe: false
        },
        {
          id: 'task_demo_2',
          title: 'ÙØ±Ø² ÙˆØªØºÙ„ÙŠÙ Ù…Ù„Ø§Ø¨Ø³ Ø§Ù„Ø£Ø·ÙØ§Ù„ ÙÙŠ Ø§Ù„Ù…Ù†ØµÙˆØ±Ø©',
          region: 'Ø¹Ø¯Ù† - Ø§Ù„Ù…Ù†ØµÙˆØ±Ø©',
          time: 'Ø§Ù„Ø³Ø¨Øª 10:00 ØµØ¨Ø§Ø­Ù‹Ø§',
          neededCount: 4,
          joinedCount: 2,
          joinedByMe: false
        },
        {
          id: 'task_demo_3',
          title: 'ØªÙˆØ²ÙŠØ¹ Ø§Ù„Ø¨Ø·Ø§Ù†ÙŠØ§Øª Ø§Ù„Ø´ØªÙˆÙŠØ© ÙÙŠ Ø§Ù„Ø³Ø¨Ø¹ÙŠÙ†',
          region: 'ØµÙ†Ø¹Ø§Ø¡ - Ø§Ù„Ø³Ø¨Ø¹ÙŠÙ†',
          time: 'Ø§Ù„Ø£Ø­Ø¯ 5:00 Ù…Ø³Ø§Ø¡Ù‹',
          neededCount: 3,
          joinedCount: 1,
          joinedByMe: false
        }
      ]
    };
  }

  // ØªØ·Ø¨ÙŠØ¹ Ø¨ÙŠØ§Ù†Ø§Øª Ù‚Ø¯ÙŠÙ…Ø© ÙÙŠ LocalStorage Ù„Ø¶Ù…Ø§Ù† Ø§Ù„ØªÙˆØ§ÙÙ‚
  function normalizeDonation(d) {
    return {
      reservedQuantity: 0,
      interestStatus: null,
      reservedByUser: 0,
      deliveryConfirmed: false,
      locationDetails: '',
      ...d,
      quantity: Math.max(1, Number(d.quantity) || 1),
      reservedQuantity: Math.max(0, Number(d.reservedQuantity) || 0),
      reservedByUser: Math.max(0, Number(d.reservedByUser) || 0)
    };
  }

  function normalizeNeed(n) {
    return {
      title: n.title || n.type || 'Ø§Ø­ØªÙŠØ§Ø¬',
      locationDetails: '',
      ...n,
      quantity: Math.max(1, Number(n.quantity) || 1),
      fulfilledQuantity: Math.max(0, Number(n.fulfilledQuantity) || 0)
    };
  }

  let state = loadState();

  const ROLE_LABELS = {
    user: 'Ù…Ø³ØªØ®Ø¯Ù… Ø¹Ø§Ø¯ÙŠ',
    donor: 'Ù…ØªØ¨Ø±Ø¹',
    volunteer: 'Ù…ØªØ·ÙˆØ¹',
    admin: 'Ù…Ø¯ÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù…'
  };

  const authState = {
    user: null,
    profile: null,
    recoveryMode: false,
    reports: []
  };

  function isAdmin() {
    return authState.profile?.role === 'admin';
  }

  function requireAuth(actionMessage = 'ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ù„Ù…ØªØ§Ø¨Ø¹Ø©.') {
    if (authState.user) return true;
    showToast(actionMessage, 'error');
    navigateTo('account');
    return false;
  }

  function ensureCloudClient() {
    if (window.supabaseClient) return true;
    showToast('Ø§ØªØµØ§Ù„ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ØºÙŠØ± Ù…ØªØ§Ø­ Ø­Ø§Ù„ÙŠÙ‹Ø§. ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª ÙˆØ§Ù„Ø§ØªØµØ§Ù„.', 'error');
    return false;
  }

  function sanitizeImageUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
    return '';
  }

  function formatCloudError(err, fallback = 'Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹ØŒ ÙŠØ±Ø¬Ù‰ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø±Ø© Ø£Ø®Ø±Ù‰.') {
    if (!err) return fallback;
    const msg = String(err.message || err.error_description || err || '').trim();
    if (!msg) return fallback;
    const lower = msg.toLowerCase();
    if (lower.includes('invalid login credentials')) return 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ (Ø§Ù„Ø¨Ø±ÙŠØ¯/Ø§Ù„Ø¬ÙˆØ§Ù„ Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±) ØºÙŠØ± ØµØ­ÙŠØ­Ø©.';
    if (lower.includes('email not confirmed')) return 'ÙŠØ±Ø¬Ù‰ ØªØ£ÙƒÙŠØ¯ Ø¨Ø±ÙŠØ¯Ùƒ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ø£ÙˆÙ„Ù‹Ø§ Ø«Ù… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„.';
    if (lower.includes('phone not confirmed')) return 'ÙŠØ±Ø¬Ù‰ ØªØ£ÙƒÙŠØ¯ Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ Ø¹Ø¨Ø± Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ (OTP) Ø£ÙˆÙ„Ù‹Ø§.';
    if (lower.includes('user already registered') || lower.includes('phone_exists')) return 'Ù‡Ø°Ø§ Ø§Ù„Ø­Ø³Ø§Ø¨ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ Ù…Ø³Ø¬Ù„ Ù…Ø³Ø¨Ù‚Ù‹Ø§.';
    if (lower.includes('idx_profiles_unique_phone') || (lower.includes('duplicate key') && lower.includes('phone'))) {
      return 'Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ Ù‡Ø°Ø§ Ù…Ø³ØªØ®Ø¯Ù… Ø¨Ø§Ù„ÙØ¹Ù„ ÙÙŠ Ø­Ø³Ø§Ø¨ Ø¢Ø®Ø±.';
    }
    if (lower.includes('unsupported phone provider') || lower.includes('sms') || lower.includes('phone_provider')) {
      return 'Ù…ÙŠØ²Ø© Ø±Ø³Ø§Ø¦Ù„ SMS ØºÙŠØ± Ù…ÙØ¹Ù‘Ù„Ø© ÙÙŠ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Supabase Auth Ø­Ø§Ù„ÙŠÙ‹Ø§. ÙŠØ±Ø¬Ù‰ ØªÙØ¹ÙŠÙ„ Ù…Ø²ÙˆØ¯ SMS Ù…Ù† Ù„ÙˆØ­Ø© Supabase Ø£Ùˆ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ.';
    }
    if (lower.includes('otp') && lower.includes('expired')) return 'Ø§Ù†ØªÙ‡Øª ØµÙ„Ø§Ø­ÙŠØ© Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ØŒ ÙŠØ±Ø¬Ù‰ Ø·Ù„Ø¨ Ø±Ù…Ø² Ø¬Ø¯ÙŠØ¯.';
    if (lower.includes('token') && lower.includes('invalid')) return 'Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ ØºÙŠØ± ØµØ­ÙŠØ­.';
    if (lower.includes('password should be at least')) return 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙŠØ¬Ø¨ Ø£Ù† Ù„Ø§ ØªÙ‚Ù„ Ø¹Ù† 6 Ø£Ø­Ø±Ù.';
    if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
      return 'ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù…ØŒ ØªØ­Ù‚Ù‚ Ù…Ù† Ø§ØªØµØ§Ù„Ùƒ Ø¨Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª.';
    }
    if (lower.includes('jwt expired') || lower.includes('session_not_found')) {
      return 'Ø§Ù†ØªÙ‡Øª ØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„Ø¬Ù„Ø³Ø©ØŒ ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ù…Ø±Ø© Ø£Ø®Ø±Ù‰.';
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
  function notifyCloudError(message = 'ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§ØªØŒ ØªØ­Ù‚Ù‚ Ù…Ù† Ø§ØªØµØ§Ù„Ùƒ Ø¨Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª.') {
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
          'ØªÙ†ÙˆÙŠÙ‡: Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø·Ù„Ø¨Ø§Øª ØªÙØ¹Ø±Ø¶ <strong>Ø¨Ø®ØµÙˆØµÙŠØ© ÙˆÙƒØ±Ø§Ù…Ø© ØªØ§Ù…Ø©</strong> Ø¯ÙˆÙ† Ø¥Ø¸Ù‡Ø§Ø± Ø£ÙŠ Ø£Ø³Ù…Ø§Ø¡ Ø£Ùˆ Ø£Ø±Ù‚Ø§Ù… Ù‡ÙˆØ§ØªÙ Ø£Ùˆ Ø¹Ù†Ø§ÙˆÙŠÙ† Ø¯Ù‚ÙŠÙ‚Ø© Ù„Ù„Ù…Ø­ØªØ§Ø¬ÙŠÙ†.';
      }
      if (resetBtn) resetBtn.textContent = 'ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª';
      if (accDonHeading) accDonHeading.textContent = 'ØªØ¨Ø±Ø¹Ø§ØªÙŠ';
    }
  }

  const PUBLIC_DONATION_COLUMNS =
    'id, donor_id, title, type, description, quantity, reserved_quantity, governorate, district, delivery_method, expiry_date, image_url, hidden, delivery_confirmed, created_at, updated_at';
  const PUBLIC_NEED_COLUMNS =
    'id, title, type, description, quantity, fulfilled_quantity, governorate, district, urgency, status, allow_partial, image_url, hidden, created_at, updated_at, is_mine';
  const NEED_PUBLIC_RETURN_COLUMNS =
    'id, title, type, description, quantity, fulfilled_quantity, governorate, district, urgency, status, allow_partial, image_url, hidden, created_at, updated_at';
  const VOLUNTEER_COLUMNS =
    'id, user_id, display_name, region, volunteer_type, availability, created_at';
  const PROFILE_COLUMNS =
    'id, full_name, phone, governorate, district, role, created_at, updated_at';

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

        // ØªÙˆØ§ÙÙ‚ Ø§Ø­ØªÙŠØ§Ø·ÙŠ ÙÙŠ Ø­Ø§Ù„ Ù„Ù… ÙŠÙÙ†ÙÙ‘ÙŽØ° phase11 Ø¨Ø¹Ø¯ ÙˆÙ„Ù… ÙŠÙÙ†Ø´Ø£ public_donations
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
          // Ø¬Ù„Ø¨ location_details Ù„Ù„Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª Ø§Ù„Ù…ØµØ±Ø­ Ø¨Ù‡Ø§ ÙÙ‚Ø· (ØµØ§Ø­Ø¨ Ø§Ù„Ø·Ù„Ø¨ Ø£Ùˆ Ø§Ù„Ù…Ø¯ÙŠØ±) Ø¹Ø¨Ø± Ø§Ù„Ø¯Ø§Ù„Ø© Ø§Ù„Ø¢Ù…Ù†Ø©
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
          notifyCloudError('ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø¨Ø¹Ø¶ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù† Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª.');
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
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„ÙØªØ­ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©.')) return;
    if (!ensureCloudClient()) return;

    try {
      const { data, error } = await window.supabaseClient.rpc('open_donation_conversation', {
        p_donation_id: donationId,
        p_claim_id: claimId
      });

      if (error) {
        if (isMissingCommError(error)) {
          showToast('Ù†Ø¸Ø§Ù… Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª ØºÙŠØ± Ù…ÙØ¹Ù‘Ù„ Ø¨Ø¹Ø¯ ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª (phase10_notifications_chat.sql).', 'error');
        } else {
          showToast(`ØªØ¹Ø°Ø± ÙØªØ­ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©: ${error.message}`, 'error');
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
      showToast('ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© Ø±Ø³Ø§Ù„Ø© Ù‚Ø¨Ù„ Ø§Ù„Ø¥Ø±Ø³Ø§Ù„.', 'error');
      return false;
    }

    const { error } = await window.supabaseClient.from('messages').insert({
      conversation_id: commState.activeConversationId,
      sender_id: authState.user.id,
      body: clean
    });

    if (error) {
      showToast(`ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø±Ø³Ø§Ù„Ø©: ${error.message}`, 'error');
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
      showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª: ${error.message}`, 'error');
      return;
    }
    await loadCommunicationsCloudData();
    renderCommunications();
    updateAuthHeaderAndGuards();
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
            showToast(`Ø¥Ø´Ø¹Ø§Ø± Ø¬Ø¯ÙŠØ¯: ${payload.new.title}`, 'success');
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
    users: [],
    claims: [],
    reports: [],
    reportsReady: true,
    auditLogs: [],
    auditReady: true,
    filters: {
      donationsSearch: '',
      donationsFilter: 'all',
      needsSearch: '',
      needsFilter: 'all',
      usersSearch: '',
      usersRole: 'all',
      reportsFilter: 'all'
    }
  };

  function isMissingRelationError(err) {
    if (!err) return false;
    const msg = String(err.message || '');
    return err.code === 'PGRST205' || err.code === '42P01' || msg.includes('Could not find the table') || msg.includes('does not exist');
  }

  async function loadAdminCloudData() {
    if (!window.supabaseClient || !isAdmin()) {
      adminState.users = [];
      adminState.claims = [];
      adminState.reports = [];
      adminState.auditLogs = [];
      return;
    }

    try {
      const [usersRes, claimsRes, reportsRes, auditRes] = await Promise.all([
        window.supabaseClient
          .from('profiles')
          .select('id, full_name, governorate, district, role, created_at')
          .order('created_at', { ascending: false }),
        window.supabaseClient
          .from('donation_claims')
          .select('id, status, quantity_requested'),
        window.supabaseClient
          .from('reports')
          .select('id, reporter_id, target_type, target_id, reason, details, status, admin_action, reviewed_by, reviewed_at, created_at')
          .order('created_at', { ascending: false }),
        window.supabaseClient
          .from('audit_logs')
          .select('id, actor_id, action, target_table, target_id, details, created_at')
          .order('created_at', { ascending: false })
          .limit(50)
      ]);

      adminState.users = !usersRes.error && Array.isArray(usersRes.data) ? usersRes.data : [];
      adminState.claims = !claimsRes.error && Array.isArray(claimsRes.data) ? claimsRes.data : [];

      if (isMissingRelationError(reportsRes.error)) {
        adminState.reportsReady = false;
        adminState.reports = [];
      } else {
        adminState.reportsReady = true;
        adminState.reports = !reportsRes.error && Array.isArray(reportsRes.data) ? reportsRes.data : [];
      }

      if (isMissingRelationError(auditRes.error)) {
        adminState.auditReady = false;
        adminState.auditLogs = [];
      } else {
        adminState.auditReady = true;
        adminState.auditLogs = !auditRes.error && Array.isArray(auditRes.data) ? auditRes.data : [];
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
    // Ø§Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ Ø¨ÙŠØ§Ù†Ø§Øª localStorage Ø§Ù„Ù‚Ø¯ÙŠÙ…Ø© Ø¯ÙˆÙ† ØªØ¹Ø¯ÙŠÙ„ Ø¹Ù†Ø¯ ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø±Ø¨Ø· Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ
    if (window.supabaseClient) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ù…Ø­Ù„ÙŠØ© Ø§Ù„Ù‚Ø¯ÙŠÙ…Ø© (Ù‚Ø±Ø§Ø¡Ø© ÙÙ‚Ø· Ø¯ÙˆÙ† Ø£ÙŠ ØªØ¹Ø¯ÙŠÙ„)
  function readLegacyLocalStorageData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return {
        donations: Array.isArray(parsed.donations) ? parsed.donations : [],
        needs: Array.isArray(parsed.needs) ? parsed.needs : [],
        volunteers: Array.isArray(parsed.volunteers) ? parsed.volunteers : [],
        volunteerTasks: Array.isArray(parsed.volunteerTasks) ? parsed.volunteerTasks : []
      };
    } catch (err) {
      console.error('Failed to read legacy localStorage:', err);
      return null;
    }
  }

  // ØªØµØ¯ÙŠØ± Ù†Ø³Ø®Ø© Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© ÙƒØ§Ù…Ù„Ø© Ù…Ù† LocalStorage Ø¥Ù„Ù‰ Ù…Ù„Ù JSON
  function exportLocalStorageBackup() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      showToast('Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø­ÙÙˆØ¸Ø© ÙÙŠ LocalStorage Ù„ØªØµØ¯ÙŠØ±Ù‡Ø§.', 'error');
      return;
    }
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { rawText: raw };
    }

    const payload = {
      app: 'takafol',
      storageKey: STORAGE_KEY,
      exportedAt: new Date().toISOString(),
      origin: window.location.origin,
      counts: parsed && typeof parsed === 'object' ? {
        donations: Array.isArray(parsed.donations) ? parsed.donations.length : 0,
        needs: Array.isArray(parsed.needs) ? parsed.needs.length : 0,
        volunteers: Array.isArray(parsed.volunteers) ? parsed.volunteers.length : 0,
        volunteerTasks: Array.isArray(parsed.volunteerTasks) ? parsed.volunteerTasks.length : 0
      } : null,
      data: parsed
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `takafol-local-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ø§Ù„ÙƒØ§Ù…Ù„Ø© Ø¨ØµÙŠØºØ© JSON.', 'success');
  }

  // ØªØµÙ†ÙŠÙ ÙˆÙ…Ø¹Ø§ÙŠÙ†Ø© Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ±Ø­ÙŠÙ„ Ø¯ÙˆÙ† ØªÙ†ÙÙŠØ° Ø£ÙŠ ÙƒØªØ§Ø¨Ø© ÙÙŠ Supabase Ø£Ùˆ LocalStorage
  function buildMigrationPreview() {
    const legacy = readLegacyLocalStorageData();
    if (!legacy) {
      return {
        hasData: false,
        total: 0,
        ready: 0,
        needsReview: 0,
        duplicateOrInvalid: 0,
        items: []
      };
    }

    const VALID_TYPES = new Set(['Ø·Ø¹Ø§Ù…', 'Ù…Ù„Ø§Ø¨Ø³', 'Ø£Ø«Ø§Ø«', 'Ø£Ø¬Ù‡Ø²Ø©', 'Ù…Ø³ØªÙ„Ø²Ù…Ø§Øª', 'Ø£Ø®Ø±Ù‰']);
    const VALID_URGENCY = new Set(['Ø¹Ø§Ø¬Ù„ Ø¬Ø¯Ù‹Ø§', 'Ø¹Ø§Ø¬Ù„', 'Ù…ØªÙˆØ³Ø·', 'Ø¹Ø§Ø¯ÙŠ']);
    const items = [];

    const existingDonationKeys = new Set(
      state.donations.map((d) => `${(d.title || '').trim()}|${d.type}|${d.governorate}|${d.district}`)
    );
    const seenDonationKeys = new Set();

    legacy.donations.forEach((d) => {
      const title = String(d.title || '').trim();
      const type = String(d.type || '');
      const desc = String(d.description || '').trim();
      const gov = String(d.governorate || '');
      const dist = String(d.district || '');
      const qty = Number(d.quantity);
      const key = `${title}|${type}|${gov}|${dist}`;

      if (!title || !VALID_TYPES.has(type) || !desc || !gov || !dist || !d.deliveryMethod || !d.expiryDate || !Number.isFinite(qty) || qty < 1) {
        items.push({ kind: 'ØªØ¨Ø±Ø¹', title: title || d.id || 'Ø¨Ø¯ÙˆÙ† Ø¹Ù†ÙˆØ§Ù†', category: 'invalid', statusLabel: 'ØºÙŠØ± ØµØ§Ù„Ø­', reason: 'Ø­Ù‚ÙˆÙ„ Ù…Ø·Ù„ÙˆØ¨Ø© Ù†Ø§Ù‚ØµØ© Ø£Ùˆ Ù‚ÙŠÙ… ØºÙŠØ± ØµØ§Ù„Ø­Ø©.' });
        return;
      }
      if (existingDonationKeys.has(key) || seenDonationKeys.has(key)) {
        items.push({ kind: 'ØªØ¨Ø±Ø¹', title, category: 'invalid', statusLabel: 'Ù…ÙƒØ±Ø±', reason: 'Ù…Ø·Ø§Ø¨Ù‚ Ù„Ø³Ø¬Ù„ Ù…ÙˆØ¬ÙˆØ¯ Ù…Ø³Ø¨Ù‚Ù‹Ø§ ÙÙŠ Supabase Ø£Ùˆ Ù…ÙƒØ±Ø± Ù…Ø­Ù„ÙŠÙ‹Ø§.' });
        return;
      }
      seenDonationKeys.add(key);

      if (!d.isUserCreated || String(d.id || '').startsWith('don_demo_')) {
        items.push({ kind: 'ØªØ¨Ø±Ø¹', title, category: 'excluded', statusLabel: 'Ù…Ø³ØªØ¨Ø¹Ø¯ (ØªØ¬Ø±ÙŠØ¨ÙŠ)', reason: 'Ø¨ÙŠØ§Ù†Ø§Øª ØªØ¬Ø±ÙŠØ¨ÙŠØ© (isUserCreated=false) Ù…Ø³ØªØ¨Ø¹Ø¯Ø© Ø­Ø³Ø¨ Ø§Ù„Ø³ÙŠØ§Ø³Ø© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©.' });
        return;
      }
      if (Number(d.reservedQuantity) > 0 || d.deliveryConfirmed || d.interestStatus) {
        items.push({ kind: 'ØªØ¨Ø±Ø¹', title, category: 'review', statusLabel: 'ÙŠØ­ØªØ§Ø¬ Ù…Ø±Ø§Ø¬Ø¹Ø©', reason: 'ÙŠØ­ØªÙˆÙŠ Ø¹Ù„Ù‰ Ø­Ø§Ù„Ø© Ø­Ø¬Ø²/ØªØ³Ù„ÙŠÙ… Ù…Ø­Ù„ÙŠØ©Ø› Ø³ÙŠØ§Ø³Ø§Øª RLS ØªÙ…Ù†Ø¹ Ø§Ù„Ø¥Ø¯Ø±Ø§Ø¬ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ø¨Ø­Ø¬Ø² ØºÙŠØ± ØµÙØ±ÙŠ.' });
        return;
      }
      items.push({ kind: 'ØªØ¨Ø±Ø¹', title, category: 'ready', statusLabel: 'Ø¬Ø§Ù‡Ø² Ù„Ù„ØªØ±Ø­ÙŠÙ„', reason: 'Ù…Ø³ØªÙˆÙÙ Ù„Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© ÙˆØ³ÙŠØ§Ø³Ø§Øª RLS Ø¹Ù†Ø¯ Ù†Ø³Ø¨ØªÙ‡ Ù„Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø§Ù„Ù…Ø³Ø¬Ù„ Ø¨Ù…ÙˆØ§ÙÙ‚ØªÙ‡.' });
    });

    const existingNeedKeys = new Set(
      state.needs.map((n) => `${(n.title || n.type || '').trim()}|${n.type}|${n.governorate}|${n.district}|${(n.description || '').trim()}`)
    );
    const seenNeedKeys = new Set();

    legacy.needs.forEach((n) => {
      const title = String(n.title || n.type || '').trim();
      const type = String(n.type || '');
      const desc = String(n.description || '').trim();
      const gov = String(n.governorate || '');
      const dist = String(n.district || '');
      const qty = Number(n.quantity);
      const urgency = String(n.urgency || 'Ù…ØªÙˆØ³Ø·');
      const key = `${title}|${type}|${gov}|${dist}|${desc}`;

      if (!title || !VALID_TYPES.has(type) || !desc || !gov || !dist || !VALID_URGENCY.has(urgency) || !Number.isFinite(qty) || qty < 1) {
        items.push({ kind: 'Ø§Ø­ØªÙŠØ§Ø¬', title: title || n.id || 'Ø¨Ø¯ÙˆÙ† Ø¹Ù†ÙˆØ§Ù†', category: 'invalid', statusLabel: 'ØºÙŠØ± ØµØ§Ù„Ø­', reason: 'Ø­Ù‚ÙˆÙ„ Ù…Ø·Ù„ÙˆØ¨Ø© Ù†Ø§Ù‚ØµØ© Ø£Ùˆ Ù‚ÙŠÙ… ØºÙŠØ± ØµØ§Ù„Ø­Ø©.' });
        return;
      }
      if (existingNeedKeys.has(key) || seenNeedKeys.has(key)) {
        items.push({ kind: 'Ø§Ø­ØªÙŠØ§Ø¬', title, category: 'invalid', statusLabel: 'Ù…ÙƒØ±Ø±', reason: 'Ù…Ø·Ø§Ø¨Ù‚ Ù„Ø§Ø­ØªÙŠØ§Ø¬ Ù…ÙˆØ¬ÙˆØ¯ Ù…Ø³Ø¨Ù‚Ù‹Ø§ ÙÙŠ Supabase Ø£Ùˆ Ù…ÙƒØ±Ø± Ù…Ø­Ù„ÙŠÙ‹Ø§.' });
        return;
      }
      seenNeedKeys.add(key);

      if (!n.isUserCreated || String(n.id || '').startsWith('need_demo_')) {
        items.push({ kind: 'Ø§Ø­ØªÙŠØ§Ø¬', title, category: 'excluded', statusLabel: 'Ù…Ø³ØªØ¨Ø¹Ø¯ (ØªØ¬Ø±ÙŠØ¨ÙŠ)', reason: 'Ø¨ÙŠØ§Ù†Ø§Øª ØªØ¬Ø±ÙŠØ¨ÙŠØ© (isUserCreated=false) Ù…Ø³ØªØ¨Ø¹Ø¯Ø© Ø­Ø³Ø¨ Ø§Ù„Ø³ÙŠØ§Ø³Ø© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©.' });
        return;
      }
      if (Number(n.fulfilledQuantity) > 0 || (n.status && n.status !== 'Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©')) {
        items.push({ kind: 'Ø§Ø­ØªÙŠØ§Ø¬', title, category: 'review', statusLabel: 'ÙŠØ­ØªØ§Ø¬ Ù…Ø±Ø§Ø¬Ø¹Ø©', reason: 'Ø­Ø§Ù„ØªÙ‡ Ø£Ùˆ ÙƒÙ…ÙŠØªÙ‡ Ø§Ù„Ù…ÙƒØªÙ…Ù„Ø© Ù„Ø§ ØªØ·Ø§Ø¨Ù‚ Ù‚ÙŠØ¯ Ø§Ù„Ø¥Ø¯Ø±Ø§Ø¬ Ø§Ù„Ø£ÙˆÙ„ÙŠ ÙÙŠ RLS (Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© / 0).' });
        return;
      }
      items.push({ kind: 'Ø§Ø­ØªÙŠØ§Ø¬', title, category: 'ready', statusLabel: 'Ø¬Ø§Ù‡Ø² Ù„Ù„ØªØ±Ø­ÙŠÙ„', reason: 'Ù…Ø³ØªÙˆÙÙ Ù„Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© ÙˆØ³ÙŠØ§Ø³Ø§Øª RLS Ø¹Ù†Ø¯ Ù†Ø³Ø¨ØªÙ‡ Ù„Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø§Ù„Ù…Ø³Ø¬Ù„ Ø¨Ù…ÙˆØ§ÙÙ‚ØªÙ‡.' });
    });

    const existingVolKeys = new Set(
      state.volunteers.map((v) => `${(v.name || '').trim()}|${(v.region || '').trim()}|${v.type}`)
    );
    const seenVolKeys = new Set();

    legacy.volunteers.forEach((v) => {
      const name = String(v.name || '').trim();
      const region = String(v.region || '').trim();
      const type = String(v.type || '').trim();
      const avail = String(v.availability || '').trim();
      const key = `${name}|${region}|${type}`;

      if (!name || !region || !type || !avail) {
        items.push({ kind: 'Ù…ØªØ·ÙˆØ¹', title: name || v.id || 'Ø¨Ø¯ÙˆÙ† Ø§Ø³Ù…', category: 'invalid', statusLabel: 'ØºÙŠØ± ØµØ§Ù„Ø­', reason: 'Ø­Ù‚ÙˆÙ„ Ù…Ø·Ù„ÙˆØ¨Ø© Ù†Ø§Ù‚ØµØ©.' });
        return;
      }
      if (existingVolKeys.has(key) || seenVolKeys.has(key)) {
        items.push({ kind: 'Ù…ØªØ·ÙˆØ¹', title: name, category: 'invalid', statusLabel: 'Ù…ÙƒØ±Ø±', reason: 'Ù…Ø·Ø§Ø¨Ù‚ Ù„Ø³Ø¬Ù„ Ù…ØªØ·ÙˆØ¹ Ù…ÙˆØ¬ÙˆØ¯ Ù…Ø³Ø¨Ù‚Ù‹Ø§.' });
        return;
      }
      seenVolKeys.add(key);

      if (!v.isUserCreated || String(v.id || '').startsWith('vol_demo_')) {
        items.push({ kind: 'Ù…ØªØ·ÙˆØ¹', title: name, category: 'excluded', statusLabel: 'Ù…Ø³ØªØ¨Ø¹Ø¯ (ØªØ¬Ø±ÙŠØ¨ÙŠ)', reason: 'Ø³Ø¬Ù„ ØªØ¬Ø±ÙŠØ¨ÙŠ (isUserCreated=false) Ù…Ø³ØªØ¨Ø¹Ø¯ Ø­Ø³Ø¨ Ø§Ù„Ø³ÙŠØ§Ø³Ø© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©.' });
        return;
      }
      items.push({ kind: 'Ù…ØªØ·ÙˆØ¹', title: name, category: 'ready', statusLabel: 'Ø¬Ø§Ù‡Ø² Ù„Ù„ØªØ±Ø­ÙŠÙ„', reason: 'Ù…Ø³ØªÙˆÙÙ Ù„Ø´Ø±ÙˆØ· Ø¬Ø¯ÙˆÙ„ volunteers.' });
    });

    legacy.volunteerTasks.forEach((t) => {
      items.push({
        kind: 'Ù…Ù‡Ù…Ø© ØªØ·ÙˆØ¹ÙŠØ©',
        title: String(t.title || t.id || 'Ù…Ù‡Ù…Ø©'),
        category: 'excluded',
        statusLabel: 'Ù…Ø³ØªØ¨Ø¹Ø¯ (ØªØ¬Ø±ÙŠØ¨ÙŠ)',
        reason: 'Ù…Ø³ØªØ¨Ø¹Ø¯: Ø¨ÙŠØ§Ù†Ø§Øª ØªØ¬Ø±ÙŠØ¨ÙŠØ© ÙˆÙ„Ø§ ÙŠÙˆØ¬Ø¯ Ø¬Ø¯ÙˆÙ„ volunteer_tasks Ù…Ù‚Ø§Ø¨Ù„ ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª.'
      });
    });

    const readyCount = items.filter((i) => i.category === 'ready').length;
    const reviewCount = items.filter((i) => i.category === 'review').length;
    const invalidCount = items.filter((i) => i.category === 'invalid').length;
    const excludedCount = items.filter((i) => i.category === 'excluded').length;

    return {
      hasData: true,
      total: items.length,
      ready: readyCount,
      needsReview: reviewCount,
      duplicateOrInvalid: invalidCount,
      excluded: excludedCount,
      items
    };
  }

  function renderMigrationPreview() {
    const box = document.getElementById('migration-preview-result');
    if (!box) return;
    const summary = buildMigrationPreview();
    box.hidden = false;

    if (!summary.hasData || summary.total === 0) {
      box.innerHTML = '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨ÙŠØ§Ù†Ø§Øª Ù‚Ø¯ÙŠÙ…Ø© ÙÙŠ LocalStorage Ø­Ø§Ù„ÙŠÙ‹Ø§Ø› Ø§Ù„ØªØ±Ø­ÙŠÙ„ ØºÙŠØ± Ù…Ø·Ù„ÙˆØ¨.</div>';
      return;
    }

    const badgeClass = (cat) => {
      if (cat === 'ready') return 'badge-primary';
      if (cat === 'review') return 'badge-secondary';
      if (cat === 'excluded') return 'badge-neutral';
      return 'badge-danger';
    };

    const migrationNotice = summary.ready === 0 && summary.needsReview === 0
      ? '<div class="info-banner" style="margin-top:0; margin-bottom:12px;"><span>Ù„Ø§ ØªÙˆØ¬Ø¯ Ø£ÙŠ Ø³Ø¬Ù„Ø§Øª Ø®Ø§ØµØ© (<code>isUserCreated: true</code>) Ù‚Ø§Ø¨Ù„Ø© Ù„Ù„ØªØ±Ø­ÙŠÙ„Ø› <strong>Ø§Ù„ØªØ±Ø­ÙŠÙ„ ØºÙŠØ± Ù…Ø·Ù„ÙˆØ¨ Ø­Ø§Ù„ÙŠÙ‹Ø§</strong>.</span></div>'
      : '';

    box.innerHTML = `
      ${migrationNotice}
      <div class="migration-summary-grid">
        <div class="migration-stat"><strong>${summary.total}</strong><span>Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø³Ø¬Ù„Ø§Øª</span></div>
        <div class="migration-stat is-ready"><strong>${summary.ready}</strong><span>Ø¬Ø§Ù‡Ø²Ø© Ù„Ù„ØªØ±Ø­ÙŠÙ„</span></div>
        <div class="migration-stat is-review"><strong>${summary.needsReview}</strong><span>ØªØ­ØªØ§Ø¬ Ù…Ø±Ø§Ø¬Ø¹Ø©</span></div>
        <div class="migration-stat"><strong>${summary.excluded}</strong><span>Ù…Ø³ØªØ¨Ø¹Ø¯Ø© (ØªØ¬Ø±ÙŠØ¨ÙŠØ©)</span></div>
        <div class="migration-stat is-invalid"><strong>${summary.duplicateOrInvalid}</strong><span>Ù…ÙƒØ±Ø±Ø© / ØºÙŠØ± ØµØ§Ù„Ø­Ø©</span></div>
      </div>
      <div class="migration-list">
        ${summary.items
          .map(
            (item) => `
          <div class="migration-item">
            <div>
              <strong>${escapeHtml(item.kind)}: ${escapeHtml(item.title)}</strong>
              <small>${escapeHtml(item.reason)}</small>
            </div>
            <span class="badge ${badgeClass(item.category)}">${escapeHtml(item.statusLabel)}</span>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  // Ø¥Ø´Ø¹Ø§Ø±Ø§Øª Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…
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

  // Ø§Ù„ØªÙ†Ù‚Ù„ Ø¨ÙŠÙ† Ø§Ù„ØµÙØ­Ø§Øª
  function navigateTo(viewName, options = {}) {
    if (viewName === 'messages' && !authState.user) {
      showToast('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ø¹Ø±Ø¶ Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª ÙˆØ§Ù„Ù…Ø­Ø§Ø¯Ø«Ø§Øª.', 'error');
      viewName = 'account';
    }
    if (viewName === 'admin' && !isAdmin()) {
      showToast('Ø¹Ø°Ø±Ù‹Ø§ØŒ Ù„ÙˆØ­Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ù…Ø®ØµØµØ© Ù„Ù…Ø¯ÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù… ÙÙ‚Ø·.', 'error');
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

  // ØªØ¹Ø¨Ø¦Ø© Ù‚ÙˆØ§Ø¦Ù… Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø§Øª ÙˆØ§Ù„Ù…Ø¯ÙŠØ±ÙŠØ§Øª Ù…Ø¹ Ø¯Ø¹Ù… Ø§Ù„Ø¨Ø­Ø« Ø§Ù„ÙÙˆØ±ÙŠ Ø¯Ø§Ø®Ù„ Ø§Ù„Ù‚ÙˆØ§Ø¦Ù…
  function resetSelectSearch(selectEl) {
    if (!selectEl || !selectEl._searchInput) return;
    selectEl._searchInput.value = '';
    Array.from(selectEl.options).forEach((opt) => {
      opt.hidden = false;
    });
  }

  function enhanceSearchableSelect(selectEl, searchPlaceholder = 'Ø§Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù…...') {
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

      // Ø¥Ø°Ø§ ÙƒØ§Ù† Ø§Ù„Ø®ÙŠØ§Ø± Ø§Ù„Ù…Ø­Ø¯Ø¯ Ø­Ø§Ù„ÙŠÙ‹Ø§ Ù…Ø®ÙÙŠÙ‹Ø§ ÙˆÙˆØ¬Ø¯Øª Ù†ØªÙŠØ¬Ø© Ù…Ø·Ø§Ø¨Ù‚Ø©ØŒ Ø­Ø¯Ù‘Ø¯ Ø£ÙˆÙ„ Ù†ØªÙŠØ¬Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§ ÙˆØ£Ø·Ù„Ù‚ change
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
      ? '<option value="all">ÙƒÙ„ Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø§Øª (22 Ù…Ø­Ø§ÙØ¸Ø©)</option>'
      : '<option value="">Ø§Ø®ØªØ± Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø©</option>';

    Object.keys(YEMEN_LOCATIONS).forEach((gov) => {
      const opt = document.createElement('option');
      opt.value = gov;
      opt.textContent = gov;
      selectEl.appendChild(opt);
    });

    if (current && [...selectEl.options].some((o) => o.value === current)) {
      selectEl.value = current;
    }
    enhanceSearchableSelect(selectEl, 'Ø§Ø¨Ø­Ø« Ø¹Ù† Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø©...');
    resetSelectSearch(selectEl);
  }

  function populateDistricts(govValue, districtSelectEl, includeAll = false) {
    if (!districtSelectEl) return;
    districtSelectEl.innerHTML = includeAll
      ? '<option value="all">ÙƒÙ„ Ø§Ù„Ù…Ø¯ÙŠØ±ÙŠØ§Øª</option>'
      : '<option value="">Ø§Ø®ØªØ± Ø§Ù„Ù…Ø¯ÙŠØ±ÙŠØ©</option>';

    if (govValue && govValue !== 'all' && YEMEN_LOCATIONS[govValue]) {
      YEMEN_LOCATIONS[govValue].forEach((dist) => {
        const opt = document.createElement('option');
        opt.value = dist;
        opt.textContent = dist;
        districtSelectEl.appendChild(opt);
      });
    }
    enhanceSearchableSelect(districtSelectEl, 'Ø§Ø¨Ø­Ø« Ø¹Ù† Ø§Ù„Ù…Ø¯ÙŠØ±ÙŠØ©...');
    resetSelectSearch(districtSelectEl);
  }

  // Ø­Ø³Ø§Ø¨ Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…ØªØ§Ø­Ø© ÙˆØ§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ©
  function isDonationExpired(d) {
    if (!d.expiryDate) return false;
    return d.expiryDate < todayStr();
  }

  function getAvailableDonationQuantity(d) {
    return Math.max(0, Number(d.quantity) - Number(d.reservedQuantity || 0));
  }

  function isDonationEligibleForMatching(d) {
    return !d.hidden && !isDonationExpired(d) && getAvailableDonationQuantity(d) > 0;
  }

  // Ø§Ù„ÙÙ„ØªØ±Ø© ÙˆØ§Ù„Ø¨Ø­Ø« Ø§Ù„ÙØ¹Ù„ÙŠ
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
    return state.donations.filter((d) =>
      matchesFilter(d, [d.title, d.description, d.type, d.governorate, d.district])
    );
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

  // Ù†Ø¸Ø§Ù… Ø§Ù„Ù…Ø·Ø§Ø¨Ù‚Ø© Ø¨ÙŠÙ† Ø§Ù„ØªØ¨Ø±Ø¹Ø§Øª ÙˆØ§Ù„Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª (Ø¯ÙˆÙ† Ø­Ø¬Ø² ØªÙ„Ù‚Ø§Ø¦ÙŠ)
  function findMatchingDonationsForNeed(need) {
    const remainingNeed = Math.max(0, Number(need.quantity) - Number(need.fulfilledQuantity || 0));
    if (need.hidden || need.status === 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©' || remainingNeed <= 0) return [];

    const eligibleDonations = state.donations.filter(isDonationEligibleForMatching);

    // 1. ØªØ·Ø§Ø¨Ù‚ Ø§Ù„Ù†ÙˆØ¹ + Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø© + Ø§Ù„Ù…Ù†Ø·Ù‚Ø© Ø£ÙˆÙ„Ø§Ù‹
    const exactDistrict = eligibleDonations.filter(
      (d) => d.type === need.type && d.governorate === need.governorate && d.district === need.district
    );
    if (exactDistrict.length > 0) return exactDistrict;

    // 2. ØªØ·Ø§Ø¨Ù‚ Ø§Ù„Ù†ÙˆØ¹ + Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø©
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

  // Ø¶ØºØ· ÙˆØªØµØºÙŠØ± Ø§Ù„ØµÙˆØ± ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§ Ù‚Ø¨Ù„ Ø§Ù„Ø±ÙØ¹ Ù…Ø¹ Ø¯Ø¹Ù… ØµÙŠØºØ© WebP ÙˆØ§Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ Ù†Ø³Ø¨Ø© Ø§Ù„Ø£Ø¨Ø¹Ø§Ø¯
  const IMAGE_TARGET_MAX_BYTES = 350 * 1024; // 350 ÙƒÙŠÙ„ÙˆØ¨Ø§ÙŠØª Ø­Ø¯ Ø¢Ù…Ù† ÙˆÙ…Ù†Ø§Ø³Ø¨ Ù„Ù€ Supabase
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
        reject(new Error('ØµÙŠØºØ© Ø§Ù„ØµÙˆØ±Ø© ØºÙŠØ± Ù…Ø¯Ø¹ÙˆÙ…Ø©ØŒ ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± ØµÙˆØ±Ø© JPG Ø£Ùˆ PNG Ø£Ùˆ WebP Ø£Ùˆ GIF.'));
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
            reject(new Error('ØªØ¹Ø°Ø± ØªÙ‡ÙŠØ¦Ø© Ø£Ø¯Ø§Ø© Ù…Ø¹Ø§Ù„Ø¬Ø© Ø§Ù„ØµÙˆØ± ÙÙŠ Ø§Ù„Ù…ØªØµÙØ­.'));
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

            // ØªÙ‚Ù„ÙŠÙ„ Ø§Ù„Ø£Ø¨Ø¹Ø§Ø¯ ØªØ¯Ø±ÙŠØ¬ÙŠÙ‹Ø§ Ù…Ø¹ Ø§Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ Ù†Ø³Ø¨Ø© Ø§Ù„Ø£Ø¨Ø¹Ø§Ø¯ Ø¥Ø°Ø§ Ø¨Ù‚ÙŠØª Ø§Ù„ØµÙˆØ±Ø© Ø£ÙƒØ¨Ø± Ù…Ù† Ø§Ù„Ø­Ø¯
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
          reject(new Error('ØªØ¹Ø°Ø± Ø¶ØºØ· Ø§Ù„ØµÙˆØ±Ø© Ø§Ù„Ù…Ø®ØªØ§Ø±Ø©.'));
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('ØªØ¹Ø°Ø± Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„ØµÙˆØ±Ø© Ø§Ù„Ù…Ø®ØªØ§Ø±Ø©.'));
      };
      img.src = objectUrl;
    });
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
    statusEl.hidden = false;
    statusEl.className = 'image-prep-status';
    statusEl.innerHTML = `
      <img class="image-prep-thumb" src="${escapeHtml(info.dataUrl)}" alt="Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„ØµÙˆØ±Ø© Ø§Ù„Ù…Ø¶ØºÙˆØ·Ø©" />
      <div>
        <strong>âœ“ ØªÙ… ØªØ¬Ù‡ÙŠØ² Ø§Ù„ØµÙˆØ±Ø© Ø¨Ù†Ø¬Ø§Ø­ (${escapeHtml(info.format)} â€¢ ${info.width}Ã—${info.height})</strong>
        <div>Ø§Ù„Ø­Ø¬Ù…: ${escapeHtml(formatBytesLabel(info.originalSize))} â† <strong>${escapeHtml(formatBytesLabel(info.finalSize))}</strong></div>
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
      renderImageStatusBox(statusEl, prepared);
      return prepared.dataUrl;
    } catch (err) {
      renderImageStatusBox(statusEl, null, err.message);
      throw err;
    }
  }

  function bindImageCompressionInput(inputId, statusId) {
    const inputEl = document.getElementById(inputId);
    const statusEl = document.getElementById(statusId);
    if (!inputEl) return;

    inputEl.addEventListener('change', async () => {
      inputEl._preparedFile = null;
      inputEl._preparedDataUrl = '';
      const file = inputEl.files && inputEl.files[0];
      if (!file) {
        renderImageStatusBox(statusEl, null);
        return;
      }
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'image-prep-status';
        statusEl.textContent = 'Ø¬Ø§Ø±Ù ÙØ­Øµ Ø§Ù„ØµÙˆØ±Ø© ÙˆØ¶ØºØ·Ù‡Ø§ ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§...';
      }
      try {
        await readOptionalImage(inputEl, statusEl);
        showToast('ØªÙ… ØªØ¬Ù‡ÙŠØ² ÙˆØ¶ØºØ· Ø§Ù„ØµÙˆØ±Ø© Ø¨Ù†Ø¬Ø§Ø­.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // Ø´Ø§Ø±Ø© Ø§Ù„Ø­Ø§Ù„Ø© Ù„Ù„Ø·Ù„Ø¨
  function getStatusBadgeClass(status) {
    switch (status) {
      case 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©':
        return 'badge-primary';
      case 'Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚':
      case 'Ø§ÙƒØªÙ…Ù„ Ø¬Ø²Ø¦ÙŠÙ‹Ø§':
      case 'Ø¬Ø§Ø±Ù ØªÙˆÙÙŠØ± Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©':
        return 'badge-secondary';
      case 'Ù…Ø¹ØªÙ…Ø¯':
        return 'badge-primary';
      default:
        return 'badge-warning';
    }
  }

  function getUrgencyBadgeClass(urgency) {
    if (urgency === 'Ø¹Ø§Ø¬Ù„ Ø¬Ø¯Ù‹Ø§') return 'badge-danger';
    if (urgency === 'Ø¹Ø§Ø¬Ù„') return 'badge-warning';
    return 'badge-neutral';
  }

  // Ø¨Ù†Ø§Ø¡ Ø¨Ø·Ø§Ù‚Ø© Ù…Ø·Ø§Ø¨Ù‚Ø© (ÙˆØ¬Ø¯Ù†Ø§ ØªØ¨Ø±Ø¹Ù‹Ø§ Ù‚Ø¯ ÙŠÙ†Ø§Ø³Ø¨ Ø§Ø­ØªÙŠØ§Ø¬Ùƒ)
  function renderMatchCard(match) {
    const { need, donation } = match;
    const avail = getAvailableDonationQuantity(donation);
    return `
      <article class="card match-card">
        <div class="match-card-header">âœ¨ ÙˆØ¬Ø¯Ù†Ø§ ØªØ¨Ø±Ø¹Ù‹Ø§ Ù‚Ø¯ ÙŠÙ†Ø§Ø³Ø¨ Ø§Ø­ØªÙŠØ§Ø¬Ùƒ</div>
        <div class="card-top">
          <span class="badge badge-primary">${escapeHtml(donation.type)}</span>
          <span class="badge badge-neutral">Ø§Ù„Ù…ØªØ§Ø­: ${avail}</span>
        </div>
        <h3 class="card-title">${escapeHtml(donation.title)}</h3>
        <div class="card-meta">
          <span>ðŸ“ ${escapeHtml(donation.governorate)} - ${escapeHtml(donation.district)}</span>
          <span>ðŸŽ¯ ÙŠÙ†Ø§Ø³Ø¨: ${escapeHtml(need.title || need.type)}</span>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-view-donation="${escapeHtml(donation.id)}">Ø¹Ø±Ø¶ Ø§Ù„ØªØ¨Ø±Ø¹</button>
          <button type="button" class="btn btn-secondary btn-sm" data-help-interest="${escapeHtml(donation.id)}">Ø£Ø±ØºØ¨ ÙÙŠ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©</button>
        </div>
      </article>
    `;
  }

  // Ø¨Ù†Ø§Ø¡ Ø¨Ø·Ø§Ù‚Ø© ØªØ¨Ø±Ø¹
  function renderDonationCard(d, showOwnerControls = false) {
    const safeImg = sanitizeImageUrl(d.image);
    const imgHtml = safeImg
      ? `<img class="card-image" loading="lazy" src="${escapeHtml(safeImg)}" alt="${escapeHtml(d.title)}" />`
      : '';

    const availableQty = getAvailableDonationQuantity(d);
    const expired = isDonationExpired(d);

    let helpActionHtml = '';
    if (expired) {
      helpActionHtml = '<span class="badge badge-danger">Ù…Ù†ØªÙ‡ÙŠ Ø§Ù„Ø¹Ø±Ø¶</span>';
    } else if (d.deliveryConfirmed) {
      helpActionHtml = '<span class="badge badge-primary">ØªÙ… ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… âœ“</span>';
    } else if (d.interestStatus === 'coordinating') {
      helpActionHtml = `
        <span class="badge badge-secondary">Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚ (Ù…Ø­Ø¬ÙˆØ²: ${Number(d.reservedByUser)})</span>
        <button type="button" class="btn btn-primary btn-sm" data-confirm-delivery="${escapeHtml(d.id)}">ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ…</button>
        <button type="button" class="btn btn-ghost btn-sm" data-cancel-interest="${escapeHtml(d.id)}">Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù…</button>
      `;
    } else if (d.interestStatus === 'interested') {
      helpActionHtml = `
        <button type="button" class="btn btn-secondary btn-sm" data-view-donation="${escapeHtml(d.id)}">ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©</button>
        <button type="button" class="btn btn-ghost btn-sm" data-cancel-interest="${escapeHtml(d.id)}">Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù…</button>
      `;
    } else if (availableQty > 0) {
      helpActionHtml = `<button type="button" class="btn btn-secondary btn-sm" data-help-interest="${escapeHtml(d.id)}">Ø£Ø±ØºØ¨ ÙÙŠ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©</button>`;
    } else {
      helpActionHtml = '<span class="badge badge-neutral">Ù…Ø­Ø¬ÙˆØ² Ø¨Ø§Ù„ÙƒØ§Ù…Ù„</span>';
    }

    const ownerButtons = showOwnerControls
      ? `
        <button type="button" class="btn btn-ghost btn-sm" data-edit-donation="${escapeHtml(d.id)}">ØªØ¹Ø¯ÙŠÙ„</button>
        <button type="button" class="btn btn-danger btn-sm" data-delete-donation="${escapeHtml(d.id)}">Ø­Ø°Ù</button>
      `
      : '';

    const reportBtn = !d.isUserCreated
      ? `<button type="button" class="btn btn-ghost btn-sm" data-report-type="donation" data-report-id="${escapeHtml(d.id)}" data-report-label="${escapeHtml(d.title)}">Ø¥Ø¨Ù„Ø§Øº</button>`
      : '';

    const chatBtn = ['interested', 'coordinating', 'delivered'].includes(d.interestStatus)
      ? `<button type="button" class="btn btn-ghost btn-sm" data-open-donation-chat="${escapeHtml(d.id)}">Ù…Ø±Ø§Ø³Ù„Ø© Ø§Ù„Ù…ØªØ¨Ø±Ø¹</button>`
      : '';

    return `
      <article class="card">
        ${imgHtml}
        <div class="card-top">
          <span class="badge badge-primary">${escapeHtml(d.type)}</span>
          <span class="badge badge-neutral">Ø§Ù„Ù…ØªØ§Ø­: ${availableQty} Ù…Ù† ${Number(d.quantity)}</span>
          ${showOwnerControls && d.hidden ? '<span class="badge badge-danger">Ù…Ø®ÙÙŠ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©</span>' : ''}
        </div>
        <h3 class="card-title">${escapeHtml(d.title)}</h3>
        <p class="card-desc">${escapeHtml(d.description)}</p>
        <div class="card-meta">
          <span>ðŸ“ ${escapeHtml(d.governorate)} - ${escapeHtml(d.district)}</span>
          <span>ðŸšš ${escapeHtml(d.deliveryMethod)}</span>
          <span>ðŸ“… ÙŠÙ†ØªÙ‡ÙŠ: ${escapeHtml(d.expiryDate)}</span>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-view-donation="${escapeHtml(d.id)}">Ø¹Ø±Ø¶ Ø§Ù„ØªØ¨Ø±Ø¹</button>
          ${helpActionHtml}
          ${chatBtn}
          ${ownerButtons}
          ${reportBtn}
        </div>
      </article>
    `;
  }

  // Ø¨Ù†Ø§Ø¡ Ø¨Ø·Ø§Ù‚Ø© Ø§Ø­ØªÙŠØ§Ø¬ (Ù…Ø¹ Ø­ÙØ¸ Ø§Ù„ÙƒØ±Ø§Ù…Ø© ÙˆØ¹Ø¯Ù… Ø¹Ø±Ø¶ Ø£ÙŠ Ø¨ÙŠØ§Ù†Ø§Øª Ø´Ø®ØµÙŠØ©)
  function renderNeedCard(n, showOwnerControls = false) {
    const safeImg = sanitizeImageUrl(n.image);
    const imgHtml = safeImg
      ? `<img class="card-image" loading="lazy" src="${escapeHtml(safeImg)}" alt="ØµÙˆØ±Ø© ØªÙˆØ¶ÙŠØ­ÙŠØ© Ù„Ù„Ø§Ø­ØªÙŠØ§Ø¬" />`
      : '';

    const matches = findMatchingDonationsForNeed(n);
    const matchHtml = matches.length > 0
      ? `<div class="badge badge-primary">âœ¨ ÙˆØ¬Ø¯Ù†Ø§ ØªØ¨Ø±Ø¹Ù‹Ø§ Ù‚Ø¯ ÙŠÙ†Ø§Ø³Ø¨ Ø§Ø­ØªÙŠØ§Ø¬Ùƒ (${matches.length})</div>`
      : '';

    const remaining = Math.max(0, Number(n.quantity) - Number(n.fulfilledQuantity));
    const pct = n.quantity > 0 ? Math.min(100, Math.round((n.fulfilledQuantity / n.quantity) * 100)) : 0;

    const progressHtml = n.allowPartial
      ? `
        <div class="partial-stats">
          <div><small>Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©</small><strong>${Number(n.quantity)}</strong></div>
          <div><small>ØªÙ… ØªÙˆÙÙŠØ±Ù‡Ø§</small><strong>${Number(n.fulfilledQuantity)}</strong></div>
          <div><small>Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ©</small><strong>${remaining}</strong></div>
        </div>
        <div class="progress-wrap">
          <div class="progress-head">
            <span>Ù†Ø³Ø¨Ø© Ø§ÙƒØªÙ…Ø§Ù„ Ø§Ù„Ø­Ø§Ø¬Ø©</span>
            <span>${pct}%</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      `
      : '';

    const canContribute = n.allowPartial && n.status !== 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©' && remaining > 0;
    const contributeBtn = canContribute
      ? `
        <div class="partial-contribute-row">
          <input type="number" class="partial-qty-input" id="contrib-qty-${escapeHtml(n.id)}" min="1" max="${remaining}" value="1" aria-label="ÙƒÙ…ÙŠØ© Ø§Ù„Ù…Ø³Ø§Ù‡Ù…Ø©" />
          <button type="button" class="btn btn-secondary btn-sm" data-contribute-need="${escapeHtml(n.id)}">Ø³Ø§Ù‡Ù… ÙÙŠ Ø§Ù„Ø¥ÙƒÙ…Ø§Ù„</button>
        </div>
      `
      : '';

    const ownerButtons = showOwnerControls
      ? `
        <button type="button" class="btn btn-ghost btn-sm" data-edit-need="${escapeHtml(n.id)}">ØªØ¹Ø¯ÙŠÙ„</button>
        <button type="button" class="btn btn-danger btn-sm" data-delete-need="${escapeHtml(n.id)}">Ø­Ø°Ù</button>
      `
      : '';

    const reportBtn = !n.isUserCreated
      ? `<button type="button" class="btn btn-ghost btn-sm" data-report-type="need" data-report-id="${escapeHtml(n.id)}" data-report-label="${escapeHtml(n.title || n.type)}">Ø¥Ø¨Ù„Ø§Øº</button>`
      : '';

    return `
      <article class="card">
        ${imgHtml}
        <div class="card-top">
          <span class="badge badge-secondary">${escapeHtml(n.type)}</span>
          <span class="badge ${getUrgencyBadgeClass(n.urgency)}">${escapeHtml(n.urgency)}</span>
          <span class="badge ${getStatusBadgeClass(n.status)}">${escapeHtml(n.status)}</span>
          ${showOwnerControls && n.hidden ? '<span class="badge badge-danger">Ù…Ø®ÙÙŠ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©</span>' : ''}
        </div>
        ${matchHtml}
        <h3 class="card-title">${escapeHtml(n.title || n.type)}</h3>
        <p class="card-desc">${escapeHtml(n.description)}</p>
        ${progressHtml}
        <div class="card-meta">
          <span>ðŸ“ ${escapeHtml(n.governorate)} - ${escapeHtml(n.district)}</span>
          <span>ðŸ“¦ Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©: ${Number(n.quantity)}</span>
        </div>
        ${showOwnerControls && n.locationDetails ? `<div class="location-details-box"><strong>ÙˆØµÙ Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ø§Ù„ØªÙØµÙŠÙ„ÙŠ (Ø®Ø§Øµ Ø¨Ùƒ):</strong><span>${escapeHtml(n.locationDetails)}</span></div>` : ''}
        <div class="card-actions">
          ${contributeBtn}
          ${ownerButtons}
          ${reportBtn}
        </div>
      </article>
    `;
  }

  // ØªØ­Ø¯ÙŠØ« Ø¬Ù…ÙŠØ¹ Ø§Ù„ÙˆØ§Ø¬Ù‡Ø§Øª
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
      (n) => (n.urgency === 'Ø¹Ø§Ø¬Ù„ Ø¬Ø¯Ù‹Ø§' || n.urgency === 'Ø¹Ø§Ø¬Ù„') && n.status !== 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©'
    ).length;
    const completedCount = visibleNeeds.filter((n) => n.status === 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©').length;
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
    if (filters.search.trim()) parts.push(`Ø§Ù„Ø¨Ø­Ø«: "${filters.search.trim()}"`);
    if (filters.category !== 'all') parts.push(`Ø§Ù„Ù†ÙˆØ¹: ${filters.category}`);
    if (filters.governorate !== 'all') parts.push(`Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø©: ${filters.governorate}`);
    if (filters.district !== 'all') parts.push(`Ø§Ù„Ù…Ù†Ø·Ù‚Ø©: ${filters.district}`);

    if (parts.length > 0) {
      summaryEl.hidden = false;
      summaryEl.innerHTML = `
        <span>Ø§Ù„ÙÙ„Ø§ØªØ± Ø§Ù„Ù…ÙØ¹Ù‘Ù„Ø©: ${escapeHtml(parts.join(' â€¢ '))}</span>
        <button type="button" class="text-link" id="clear-filters-inline">Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ÙÙ„Ø§ØªØ± ÙˆØ¹Ø±Ø¶ Ø§Ù„ÙƒÙ„</button>
      `;
      document.getElementById('clear-filters-inline').onclick = resetAllFilters;
    } else {
      summaryEl.hidden = true;
      summaryEl.innerHTML = '';
    }
  }

  function renderLoadingHtml(text = 'Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª...') {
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
        <button type="button" class="btn btn-ghost btn-sm" data-reset-filters-inline>Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ÙÙ„Ø§ØªØ± ÙˆØ¹Ø±Ø¶ Ø§Ù„ÙƒÙ„</button>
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
      matchedGrid.innerHTML = renderLoadingHtml('Ø¬Ø§Ø±ÙŠ Ù…Ø·Ø§Ø¨Ù‚Ø© Ø§Ù„ØªØ¨Ø±Ø¹Ø§Øª ÙˆØ§Ù„Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª...');
      donationsGrid.innerHTML = renderLoadingHtml('Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ØªØ¨Ø±Ø¹Ø§Øª Ø§Ù„Ù…ØªØ§Ø­Ø©...');
      sharedGrid.innerHTML = renderLoadingHtml('Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª Ø§Ù„ØªØ´Ø§Ø±ÙƒÙŠØ©...');
      needsGrid.innerHTML = renderLoadingHtml('Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª Ø§Ù„Ø¹Ø§Ø¬Ù„Ø©...');
      return;
    }

    // Ù‚Ø³Ù… ØªØ¨Ø±Ø¹Ø§Øª ØªÙ†Ø§Ø³Ø¨ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª
    const allMatches = findAllMatches().filter((m) =>
      matchesFilter(m.donation, [m.donation.title, m.donation.description, m.donation.type, m.donation.governorate, m.donation.district])
    );
    matchedGrid.innerHTML = allMatches.length
      ? allMatches.slice(0, 6).map((m) => renderMatchCard(m)).join('')
      : renderEmptyWithReset('Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø·Ø§Ø¨Ù‚Ø§Øª Ù…ØªØ§Ø­Ø© Ø¶Ù…Ù† Ø§Ù„ÙÙ„Ø§ØªØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©.');

    // Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„ØªØ¨Ø±Ø¹Ø§Øª Ø§Ù„Ù…ØªØ§Ø­Ø©
    const filteredDonations = getFilteredDonations();
    donationsGrid.innerHTML = filteredDonations.length
      ? filteredDonations.slice(0, 6).map((d) => renderDonationCard(d)).join('')
      : renderEmptyWithReset('Ù„Ø§ ØªÙˆØ¬Ø¯ ØªØ¨Ø±Ø¹Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„Ø¨Ø­Ø« Ø§Ù„Ø­Ø§Ù„ÙŠØ©.');

    // Ù‚Ø³Ù… Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ù…Ø³Ø§Ù‡Ù…Ø© ÙÙŠ Ø¥ÙƒÙ…Ø§Ù„Ù‡Ø§
    const sharedNeeds = getFilteredNeeds().filter(
      (n) => n.allowPartial && n.status !== 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©'
    );
    sharedGrid.innerHTML = sharedNeeds.length
      ? sharedNeeds.map((n) => renderNeedCard(n)).join('')
      : renderEmptyWithReset('Ù„Ø§ ØªÙˆØ¬Ø¯ Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª ØªØ´Ø§Ø±ÙƒÙŠØ© Ù…ÙØªÙˆØ­Ø© Ø¶Ù…Ù† Ù‡Ø°Ø§ Ø§Ù„ØªØµÙ†ÙŠÙ Ø­Ø§Ù„ÙŠÙ‹Ø§.');

    // Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª Ø§Ù„Ø¹Ø§Ø¬Ù„Ø©
    const urgentNeeds = getFilteredNeeds().filter((n) => n.status !== 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©');
    needsGrid.innerHTML = urgentNeeds.length
      ? urgentNeeds.map((n) => renderNeedCard(n)).join('')
      : renderEmptyWithReset('Ù„Ø§ ØªÙˆØ¬Ø¯ Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ù„Ø¨Ø­Ø« Ø­Ø§Ù„ÙŠÙ‹Ø§.');
  }

  function renderDonationsPage() {
    const grid = document.getElementById('all-donations-grid');
    if (cloudMeta.isLoading && !cloudMeta.hasLoadedOnce) {
      grid.innerHTML = renderLoadingHtml('Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ØªØ¨Ø±Ø¹Ø§Øª...');
      return;
    }
    const list = getFilteredDonations();
    grid.innerHTML = list.length
      ? list.map((d) => renderDonationCard(d)).join('')
      : renderEmptyWithReset('Ù„Ø§ ØªÙˆØ¬Ø¯ ØªØ¨Ø±Ø¹Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ù„ÙÙ„Ø§ØªØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©.');
  }

  function renderMyRequests() {
    const matchBox = document.getElementById('matching-results-box');
    const myNeedsGrid = document.getElementById('my-needs-grid');
    if (cloudMeta.isLoading && !cloudMeta.hasLoadedOnce) {
      matchBox.innerHTML = '';
      myNeedsGrid.innerHTML = renderLoadingHtml('Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø·Ù„Ø¨Ø§Øª ÙˆØ§Ù„Ù…Ø·Ø§Ø¨Ù‚Ø§Øª...');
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
      : '<div class="empty-state">Ù„Ù… ÙŠØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø£ÙŠ Ø·Ù„Ø¨Ø§Øª Ø§Ø­ØªÙŠØ§Ø¬ Ø¨Ø¹Ø¯.</div>';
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
                  <span>ðŸ“ ${escapeHtml(t.region)}</span>
                  <span>ðŸ•’ ${escapeHtml(t.time)}</span>
                  <span>ðŸ‘¥ ${Number(t.joinedCount)} / ${Number(t.neededCount)} Ù…ØªØ·ÙˆØ¹ÙŠÙ†</span>
                </div>
              </div>
              <button type="button" class="btn ${t.joinedByMe ? 'btn-ghost' : 'btn-primary'} btn-sm" data-join-task="${escapeHtml(t.id)}">
                ${t.joinedByMe ? 'ØªÙ… Ø§Ù„Ø§Ù†Ø¶Ù…Ø§Ù… âœ“' : 'Ø§Ù†Ø¶Ù…Ø§Ù… Ù„Ù„Ù…Ù‡Ù…Ø©'}
              </button>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ù‡Ø§Ù… ØªØ·ÙˆØ¹ÙŠØ© Ù…ØªØ§Ø­Ø© Ø­Ø§Ù„ÙŠÙ‹Ø§.</div>';

    const volEl = document.getElementById('volunteers-list');
    if (cloudMeta.isLoading && !cloudMeta.hasLoadedOnce) {
      volEl.innerHTML = renderLoadingHtml('Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…ØªØ·ÙˆØ¹ÙŠÙ†...');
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
                  <span>ðŸ“ ${escapeHtml(v.region)}</span>
                  <span>ðŸ¤ ${escapeHtml(v.type)}</span>
                  <span>ðŸ•’ ${escapeHtml(v.availability)}</span>
                </div>
              </div>
              ${
                v.isUserCreated
                  ? `<button type="button" class="btn btn-danger btn-sm" data-delete-volunteer="${escapeHtml(v.id)}">Ø­Ø°Ù</button>`
                  : '<span class="badge badge-neutral">Ù…Ø³Ø¬Ù„</span>'
              }
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…ØªØ·ÙˆØ¹ÙˆÙ† Ù…Ø³Ø¬Ù„ÙˆÙ† Ø¨Ø¹Ø¯. ÙƒÙ† Ø£ÙˆÙ„ Ø§Ù„Ù…Ø¨Ø§Ø¯Ø±ÙŠÙ†!</div>';
  }

  function updateAuthHeaderAndGuards() {
    const adminAllowed = isAdmin();
    const navAdminBtn = document.getElementById('nav-admin-btn');
    const accountAdminBtn = document.getElementById('account-admin-btn');
    const headerAuthBtn = document.getElementById('header-auth-btn');
    const headerAuthStatus = document.getElementById('header-auth-status');
    const headerLogoutBtn = document.getElementById('header-logout-btn');
    const headerMessagesBtn = document.getElementById('header-messages-btn');
    const headerUnreadBadge = document.getElementById('header-unread-badge');
    const accountUnreadBadge = document.getElementById('account-messages-badge');

    if (navAdminBtn) navAdminBtn.hidden = !adminAllowed;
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
        headerAuthStatus.textContent = adminAllowed ? 'Ù…ØªØµÙ„ (Ù…Ø¯ÙŠØ±)' : 'Ù…ØªØµÙ„';
        headerAuthStatus.classList.add('is-online');
      } else {
        headerAuthStatus.textContent = 'ØºÙŠØ± Ù…Ø³Ø¬Ù„';
        headerAuthStatus.classList.remove('is-online');
      }
    }

    if (headerAuthBtn) {
      if (authState.user) {
        const displayName = authState.profile?.full_name?.trim() || authState.user.email || 'Ø­Ø³Ø§Ø¨ÙŠ';
        headerAuthBtn.textContent = displayName;
      } else {
        headerAuthBtn.textContent = 'ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„';
      }
    }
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
    const displayName = p.full_name?.trim() || authState.user.email || p.phone || authState.user.phone || 'Ù…Ø³ØªØ®Ø¯Ù… ØªÙƒØ§ÙÙ„';
    const role = p.role || 'user';

    document.getElementById('profile-avatar').textContent = displayName.charAt(0).toUpperCase();
    document.getElementById('profile-display-name').textContent = displayName;
    document.getElementById('profile-email-text').textContent = authState.user.email || p.phone || authState.user.phone || '';
    document.getElementById('profile-role-badge').textContent = ROLE_LABELS[role] || 'Ù…Ø³ØªØ®Ø¯Ù… Ø¹Ø§Ø¯ÙŠ';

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
      : '<div class="empty-state">Ù„Ù… ØªØ¶Ù ØªØ¨Ø±Ø¹Ø§Øª Ø¨Ø¹Ø¯. ÙŠÙ…ÙƒÙ†Ùƒ Ø¥Ø¶Ø§ÙØ© ØªØ¨Ø±Ø¹ Ù…Ù† Ø²Ø± (+) Ø¨Ø§Ù„Ø£Ø³ÙÙ„.</div>';

    document.getElementById('user-needs-grid').innerHTML = userNeeds.length
      ? userNeeds.map((n) => renderNeedCard(n, true)).join('')
      : '<div class="empty-state">Ù„Ù… ØªÙ‚Ø¯Ù… Ø·Ù„Ø¨Ø§Øª Ø§Ø­ØªÙŠØ§Ø¬ Ø¨Ø¹Ø¯.</div>';

    const userReportsEl = document.getElementById('user-reports-list');
    if (userReportsEl) {
      const REPORT_STATUS_LABELS = {
        open: 'Ù…ÙØªÙˆØ­',
        in_review: 'Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©',
        resolved: 'ØªÙ…Øª Ø§Ù„Ù…Ø¹Ø§Ù„Ø¬Ø©',
        dismissed: 'Ù…Ø±ÙÙˆØ¶'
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
                    ${r.admin_action ? `<span>Ø±Ø¯ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©: ${escapeHtml(r.admin_action)}</span>` : ''}
                    <span>${r.created_at ? escapeHtml(r.created_at.slice(0, 10)) : ''}</span>
                  </div>
                </div>
              </div>
            `
            )
            .join('')
        : '<div class="empty-state">Ù„Ù… ØªØ±Ø³Ù„ Ø£ÙŠ Ø¨Ù„Ø§ØºØ§Øª Ø¨Ø¹Ø¯.</div>';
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
                  <strong>${escapeHtml(c.context_title || 'Ù…Ø­Ø§Ø¯Ø«Ø©')}</strong>
                  ${Number(c.unread_count) > 0 ? `<span class="badge badge-danger">${Number(c.unread_count)}</span>` : `<span class="badge badge-neutral">${c.status === 'open' ? 'Ù…ÙØªÙˆØ­Ø©' : 'Ù…ØºÙ„Ù‚Ø©'}</span>`}
                </div>
                <div class="card-meta" style="margin-bottom:4px;">
                  <span>${escapeHtml(c.partner_label || '')}</span>
                  <span>${c.last_message_at ? escapeHtml(String(c.last_message_at).replace('T', ' ').slice(0, 16)) : ''}</span>
                </div>
                <span class="conv-item-preview">${escapeHtml(c.last_message_preview || 'Ø§Ø¨Ø¯Ø£ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø© Ø§Ù„Ø¢Ù†...')}</span>
              </button>
            `
            )
            .join('')
        : '<div class="empty-state" style="margin:12px;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø­Ø§Ø¯Ø«Ø§Øª Ø¨Ø¹Ø¯. ØªØ¨Ø¯Ø£ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø© Ø¹Ù†Ø¯ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù… Ø¨ØªØ¨Ø±Ø¹ Ø£Ùˆ ØªÙ†Ø³ÙŠÙ‚Ù‡.</div>';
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
      if (threadTitle) threadTitle.textContent = activeConv.context_title || 'Ù…Ø­Ø§Ø¯Ø«Ø©';
      if (threadSub) {
        threadSub.textContent = `${activeConv.partner_label || ''} â€¢ ${activeConv.status === 'open' ? 'Ù…ÙØªÙˆØ­Ø©' : 'Ù…ØºÙ„Ù‚Ø©'}`;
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
                    <span class="chat-bubble-time">${escapeHtml(timeStr)}${isMine && m.is_read ? ' â€¢ ØªÙ…Ù‘Øª Ø§Ù„Ù‚Ø±Ø§Ø¡Ø©' : ''}</span>
                  </div>
                `;
              })
              .join('')
          : '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø±Ø³Ø§Ø¦Ù„ Ø¨Ø¹Ø¯ ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©. Ø§ÙƒØªØ¨ Ø±Ø³Ø§Ù„ØªÙƒ Ø§Ù„Ø£ÙˆÙ„Ù‰ Ø¨Ø§Ù„Ø£Ø³ÙÙ„.</div>';
        messagesListEl.scrollTop = messagesListEl.scrollHeight;
      }
    } else {
      if (threadHead) threadHead.hidden = true;
      if (chatForm) chatForm.hidden = true;
      if (messagesListEl) {
        messagesListEl.innerHTML = '<div class="empty-state">Ø§Ø®ØªØ± Ù…Ø­Ø§Ø¯Ø«Ø© Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ù„Ø¹Ø±Ø¶ Ø§Ù„Ø±Ø³Ø§Ø¦Ù„ Ø£Ùˆ Ø§Ø¨Ø¯Ø£ Ù…Ø­Ø§Ø¯Ø«Ø© Ù…Ù† Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„ØªØ¨Ø±Ø¹ Ø¨Ø¹Ø¯ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù….</div>';
      }
    }

    const notifListEl = document.getElementById('notifications-list');
    if (notifListEl) {
      notifListEl.innerHTML = commState.notifications.length
        ? commState.notifications
            .map((n) => {
              const timeStr = n.created_at ? String(n.created_at).replace('T', ' ').slice(0, 16) : '';
              const convId = n.related_type === 'conversation' ? n.related_id : n.metadata?.conversation_id;
              return `
                <div class="notif-item ${n.is_read ? '' : 'is-unread'}">
                  <div class="notif-item-body">
                    <strong>${escapeHtml(n.title)}</strong>
                    <p>${escapeHtml(n.message)}</p>
                    <small class="muted-text">${escapeHtml(timeStr)}</small>
                  </div>
                  <div class="notif-item-actions">
                    ${convId ? `<button type="button" class="btn btn-secondary btn-sm" data-open-conv="${escapeHtml(convId)}">ÙØªØ­ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©</button>` : ''}
                    ${!n.is_read ? `<button type="button" class="btn btn-ghost btn-sm" data-mark-notif-read="${escapeHtml(n.id)}">ØªÙ…Øª Ø§Ù„Ù‚Ø±Ø§Ø¡Ø©</button>` : '<span class="badge badge-neutral">Ù…Ù‚Ø±ÙˆØ¡</span>'}
                  </div>
                </div>
              `;
            })
            .join('')
        : '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¥Ø´Ø¹Ø§Ø±Ø§Øª Ø­Ø§Ù„ÙŠÙ‹Ø§.</div>';
    }
  }

  function renderAdmin() {
    const adminDonations = document.getElementById('admin-donations-list');
    const adminNeeds = document.getElementById('admin-needs-list');
    const adminUsers = document.getElementById('admin-users-list');
    const adminReports = document.getElementById('admin-reports-list');
    const adminAudit = document.getElementById('admin-audit-list');

    if (!isAdmin()) {
      if (adminDonations) adminDonations.innerHTML = '<div class="empty-state">ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ùƒ Ø¨Ø§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ù„ÙˆØ­Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.</div>';
      if (adminNeeds) adminNeeds.innerHTML = '';
      if (adminUsers) adminUsers.innerHTML = '';
      if (adminReports) adminReports.innerHTML = '';
      if (adminAudit) adminAudit.innerHTML = '';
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
                  <span>ðŸ“ ${escapeHtml(d.governorate)} - ${escapeHtml(d.district)}</span>
                  <span>Ø§Ù„Ù…ØªØ§Ø­: ${getAvailableDonationQuantity(d)}/${Number(d.quantity)}</span>
                  ${isDonationExpired(d) ? '<span class="badge badge-danger">Ù…Ù†ØªÙ‡ÙŠ</span>' : ''}
                  ${d.hidden ? '<span class="badge badge-danger">Ù…Ø®ÙÙŠ</span>' : ''}
                </div>
                ${d.locationDetails ? `<small class="hint">Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ø§Ù„ØªÙØµÙŠÙ„ÙŠ: ${escapeHtml(d.locationDetails)}</small>` : ''}
              </div>
              <div class="admin-controls">
                <button type="button" class="btn btn-ghost btn-sm" data-admin-toggle-donation="${escapeHtml(d.id)}">
                  ${d.hidden ? 'Ø¥Ø¸Ù‡Ø§Ø±' : 'Ø¥Ø®ÙØ§Ø¡'}
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-donation="${escapeHtml(d.id)}">Ø­Ø°Ù</button>
              </div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ ØªØ¨Ø±Ø¹Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ù„ØªØµÙÙŠØ© Ø§Ù„Ø­Ø§Ù„ÙŠØ©.</div>';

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
                <strong>${escapeHtml(n.title || n.type)} â€” ${escapeHtml(n.governorate)} (${escapeHtml(n.district)})</strong>
                <p class="card-desc">${escapeHtml(n.description)}</p>
                <div class="card-meta">
                  <span class="badge ${getUrgencyBadgeClass(n.urgency)}">${escapeHtml(n.urgency)}</span>
                  <span class="badge ${getStatusBadgeClass(n.status)}">${escapeHtml(n.status)}</span>
                  <span>Ø§Ù„ÙƒÙ…ÙŠØ©: ${Number(n.fulfilledQuantity)}/${Number(n.quantity)}</span>
                  ${n.hidden ? '<span class="badge badge-danger">Ù…Ø®ÙÙŠ</span>' : ''}
                </div>
                ${n.locationDetails ? `<small class="hint">Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ø§Ù„ØªÙØµÙŠÙ„ÙŠ: ${escapeHtml(n.locationDetails)}</small>` : ''}
              </div>
              <div class="admin-controls">
                <select aria-label="ØªØºÙŠÙŠØ± Ø­Ø§Ù„Ø© Ø§Ù„Ø·Ù„Ø¨" data-admin-status="${escapeHtml(n.id)}">
                  ${NEED_STATUSES.map(
                    (st) => `<option value="${escapeHtml(st)}" ${n.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`
                  ).join('')}
                </select>
                <button type="button" class="btn btn-ghost btn-sm" data-admin-toggle-need="${escapeHtml(n.id)}">
                  ${n.hidden ? 'Ø¥Ø¸Ù‡Ø§Ø±' : 'Ø¥Ø®ÙØ§Ø¡'}
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-need="${escapeHtml(n.id)}">Ø­Ø°Ù</button>
              </div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø§Ø­ØªÙŠØ§Ø¬Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ù„ØªØµÙÙŠØ© Ø§Ù„Ø­Ø§Ù„ÙŠØ©.</div>';

    if (adminUsers) {
      const userQuery = adminState.filters.usersSearch.trim().toLowerCase();
      const roleFilter = adminState.filters.usersRole;
      const filteredUsers = adminState.users.filter((u) => {
        if (roleFilter !== 'all' && u.role !== roleFilter) return false;
        if (userQuery) {
          const hay = `${u.full_name || ''} ${u.governorate || ''} ${u.district || ''}`.toLowerCase();
          if (!hay.includes(userQuery)) return false;
        }
        return true;
      });

      adminUsers.innerHTML = filteredUsers.length
        ? filteredUsers
            .map(
              (u) => `
              <div class="admin-row">
                <div>
                  <strong>${escapeHtml(u.full_name || 'Ù…Ø³ØªØ®Ø¯Ù… Ø¨Ø¯ÙˆÙ† Ø§Ø³Ù…')}</strong>
                  <div class="card-meta">
                    <span class="badge badge-primary">${escapeHtml(ROLE_LABELS[u.role] || u.role)}</span>
                    ${u.governorate ? `<span>ðŸ“ ${escapeHtml(u.governorate)}${u.district ? ` - ${escapeHtml(u.district)}` : ''}</span>` : ''}
                    <span>ØªØ§Ø±ÙŠØ® Ø§Ù„ØªØ³Ø¬ÙŠÙ„: ${u.created_at ? escapeHtml(u.created_at.slice(0, 10)) : 'â€”'}</span>
                  </div>
                </div>
                <div class="admin-controls">
                  <select aria-label="ØªØºÙŠÙŠØ± Ø¯ÙˆØ± Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…" data-admin-user-role="${escapeHtml(u.id)}">
                    ${Object.entries(ROLE_LABELS)
                      .map(([val, label]) => `<option value="${escapeHtml(val)}" ${u.role === val ? 'selected' : ''}>${escapeHtml(label)}</option>`)
                      .join('')}
                  </select>
                </div>
              </div>
            `
            )
            .join('')
        : '<div class="empty-state">Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…Ø³ØªØ®Ø¯Ù…ÙˆÙ† Ù…Ø·Ø§Ø¨Ù‚ÙˆÙ† Ù„Ù„ØªØµÙÙŠØ© Ø§Ù„Ø­Ø§Ù„ÙŠØ©.</div>';
    }

    if (adminReports) {
      if (!adminState.reportsReady) {
        adminReports.innerHTML = '<div class="empty-state">Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ø¨Ù„Ø§ØºØ§Øª ØºÙŠØ± Ù…ÙØ¹Ù‘Ù„ Ø¨Ø¹Ø¯ ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª. ÙŠØ±Ø¬Ù‰ Ù…Ø±Ø§Ø¬Ø¹Ø© ÙˆØªÙ†ÙÙŠØ° <code>supabase/phase4_admin_reports_audit.sql</code>.</div>';
      } else {
        const repFilter = adminState.filters.reportsFilter;
        const filteredReports = adminState.reports.filter((r) => repFilter === 'all' || r.status === repFilter);
        const REPORT_STATUS_LABELS = {
          open: 'Ù…ÙØªÙˆØ­',
          in_review: 'Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©',
          resolved: 'ØªÙ…Øª Ø§Ù„Ù…Ø¹Ø§Ù„Ø¬Ø©',
          dismissed: 'Ù…Ø±ÙÙˆØ¶'
        };
        adminReports.innerHTML = filteredReports.length
          ? filteredReports
              .map(
                (r) => `
                <div class="admin-row">
                  <div>
                    <strong>${escapeHtml(r.reason)} (${escapeHtml(r.target_type)})</strong>
                    ${r.details ? `<p class="card-desc">${escapeHtml(r.details)}</p>` : ''}
                    <div class="card-meta">
                      <span class="badge badge-secondary">${escapeHtml(REPORT_STATUS_LABELS[r.status] || r.status)}</span>
                      ${r.admin_action ? `<span>Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡: ${escapeHtml(r.admin_action)}</span>` : ''}
                      <span>${r.created_at ? escapeHtml(r.created_at.slice(0, 10)) : ''}</span>
                    </div>
                  </div>
                  <div class="admin-controls">
                    <select aria-label="Ø­Ø§Ù„Ø© Ø§Ù„Ø¨Ù„Ø§Øº" id="report-status-${escapeHtml(r.id)}">
                      ${Object.entries(REPORT_STATUS_LABELS)
                        .map(([val, label]) => `<option value="${escapeHtml(val)}" ${r.status === val ? 'selected' : ''}>${escapeHtml(label)}</option>`)
                        .join('')}
                    </select>
                    <input type="text" id="report-action-${escapeHtml(r.id)}" value="${escapeHtml(r.admin_action || '')}" placeholder="Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡ Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠ..." aria-label="Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡ Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠ" />
                    <button type="button" class="btn btn-primary btn-sm" data-admin-review-report="${escapeHtml(r.id)}">Ø­ÙØ¸</button>
                  </div>
                </div>
              `
              )
              .join('')
          : '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨Ù„Ø§ØºØ§Øª Ø­Ø§Ù„ÙŠÙ‹Ø§.</div>';
      }
    }

    if (adminAudit) {
      if (!adminState.auditReady) {
        adminAudit.innerHTML = '<div class="empty-state">Ø³Ø¬Ù„ Ø§Ù„ØªØ¯Ù‚ÙŠÙ‚ ØºÙŠØ± Ù…ÙØ¹Ù‘Ù„ Ø¨Ø¹Ø¯ ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª. ÙŠØ±Ø¬Ù‰ Ù…Ø±Ø§Ø¬Ø¹Ø© ÙˆØªÙ†ÙÙŠØ° <code>supabase/phase4_admin_reports_audit.sql</code>.</div>';
      } else {
        adminAudit.innerHTML = adminState.auditLogs.length
          ? adminState.auditLogs
              .map(
                (log) => `
                <div class="admin-row">
                  <div>
                    <strong>${escapeHtml(log.action)} â€” ${escapeHtml(log.target_table)}</strong>
                    <div class="card-meta">
                      <span>Ø§Ù„ØªÙØ§ØµÙŠÙ„: ${escapeHtml(JSON.stringify(log.details || {}))}</span>
                      <span>${log.created_at ? escapeHtml(log.created_at.replace('T', ' ').slice(0, 19)) : ''}</span>
                    </div>
                  </div>
                </div>
              `
              )
              .join('')
          : '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø³Ø¬Ù„Ø§Øª ØªØ¯Ù‚ÙŠÙ‚ Ø¨Ø¹Ø¯.</div>';
      }
    }
  }

  // ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù… Ø¨Ø§Ù„ØªØ¨Ø±Ø¹ ("Ø£Ø±ØºØ¨ ÙÙŠ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©")
  async function registerHelpInterest(donationId) {
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù‡ØªÙ…Ø§Ù…Ùƒ Ø¨Ø§Ù„ØªØ¨Ø±Ø¹.')) return;
    if (!ensureCloudClient()) return;
    const d = state.donations.find((item) => item.id === donationId);
    if (!d) return;

    if (d.isUserCreated) {
      showToast('Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø·Ù„Ø¨ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© Ù…Ù† ØªØ¨Ø±Ø¹Ùƒ Ø§Ù„Ø®Ø§Øµ.', 'error');
      return;
    }
    if (isDonationExpired(d)) {
      showToast('Ø¹Ø°Ø±Ù‹Ø§ØŒ Ø§Ù†ØªÙ‡Ù‰ ØªØ§Ø±ÙŠØ® ØµÙ„Ø§Ø­ÙŠØ© Ù‡Ø°Ø§ Ø§Ù„ØªØ¨Ø±Ø¹.', 'error');
      return;
    }
    if (d.interestStatus === 'coordinating' || d.deliveryConfirmed) {
      showToast('ØªÙ… Ø­Ø¬Ø² Ù‡Ø°Ù‡ Ø§Ù„ÙƒÙ…ÙŠØ© Ù…Ø³Ø¨Ù‚Ù‹Ø§ ÙˆÙ„Ø§ ÙŠÙ…ÙƒÙ† ØªÙƒØ±Ø§Ø± Ø­Ø¬Ø²Ù‡Ø§.', 'error');
      return;
    }
    if (d.interestStatus === 'interested') {
      showToast('Ù„Ù‚Ø¯ Ø³Ø¬Ù„Øª Ø§Ù‡ØªÙ…Ø§Ù…Ùƒ Ø¨Ù‡Ø°Ø§ Ø§Ù„ØªØ¨Ø±Ø¹ Ù…Ø³Ø¨Ù‚Ù‹Ø§Ø› ÙŠÙ…ÙƒÙ†Ùƒ ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© Ø£Ùˆ Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù….', 'success');
      openDonationModal(donationId);
      return;
    }
    if (getAvailableDonationQuantity(d) <= 0) {
      showToast('Ø¹Ø°Ø±Ù‹Ø§ØŒ Ø§Ù„ÙƒÙ…ÙŠØ© Ù…Ø­Ø¬ÙˆØ²Ø© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ Ø­Ø§Ù„ÙŠÙ‹Ø§.', 'error');
      return;
    }

    try {
      const { error } = await window.supabaseClient.rpc('register_help_interest', {
        p_donation_id: donationId
      });
      if (error) {
        showToast(`ØªØ¹Ø°Ø± ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù…: ${error.message}`, 'error');
        return;
      }

      showToast('ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù‡ØªÙ…Ø§Ù…Ùƒ Ø¨Ø§Ù„ØªØ¨Ø±Ø¹ Ø¨Ù†Ø¬Ø§Ø­! ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø¢Ù† ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© Ù„Ù„Ø¨Ø¯Ø¡ Ø¨Ø§Ù„ØªÙ†Ø³ÙŠÙ‚.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('registerHelpInterest error:', err);
      notifyCloudError();
    }
  }

  // ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© -> ØªØºÙŠÙŠØ± Ø§Ù„Ø­Ø§Ù„Ø© Ø¥Ù„Ù‰ "Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚" ÙˆÙ…Ù†Ø¹ Ø§Ù„ØªÙƒØ±Ø§Ø±
  async function confirmHelpCoordination(donationId, qtyRequested) {
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©.')) return false;
    if (!ensureCloudClient()) return false;
    const d = state.donations.find((item) => item.id === donationId);
    if (!d) return false;

    const available = getAvailableDonationQuantity(d);
    const qty = Number(qtyRequested);
    if (!Number.isFinite(qty) || qty < 1 || qty > available) {
      showToast(`ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙ…ÙŠØ© ØµØ­ÙŠØ­Ø© Ø¨ÙŠÙ† 1 Ùˆ ${available}.`, 'error');
      return false;
    }

    try {
      const { error } = await window.supabaseClient.rpc('confirm_help_coordination', {
        p_donation_id: donationId,
        p_qty: qty
      });
      if (error) {
        showToast(`ØªØ¹Ø°Ø± ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©: ${error.message}`, 'error');
        return false;
      }

      showToast('ØªÙ… ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© ÙˆØªØºÙŠÙŠØ± Ø­Ø§Ù„Ø© Ø§Ù„Ø·Ù„Ø¨ Ø¥Ù„Ù‰ Â«Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚Â».', 'success');
      await loadCloudState();
      return true;
    } catch (err) {
      console.error('confirmHelpCoordination error:', err);
      notifyCloudError();
      return false;
    }
  }

  // Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù… Ù‚Ø¨Ù„ ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ…
  async function cancelHelpInterest(donationId) {
    if (!requireAuth() || !ensureCloudClient()) return;
    try {
      const { error } = await window.supabaseClient.rpc('cancel_help_interest', {
        p_donation_id: donationId
      });
      if (error) {
        showToast(`ØªØ¹Ø°Ø± Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù…: ${error.message}`, 'error');
        return;
      }

      showToast('ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù… ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø§Ù„ÙƒÙ…ÙŠØ© Ø¥Ù„Ù‰ Ø§Ù„Ù…ØªØ§Ø­.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('cancelHelpInterest error:', err);
      notifyCloudError();
    }
  }

  // ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ
  async function confirmDelivery(donationId) {
    if (!requireAuth() || !ensureCloudClient()) return;
    try {
      const { error } = await window.supabaseClient.rpc('confirm_claim_delivery', {
        p_donation_id: donationId
      });
      if (error) {
        showToast(`ØªØ¹Ø°Ø± ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ…: ${error.message}`, 'error');
        return;
      }

      showToast('ØªÙ… ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø¨Ù†Ø¬Ø§Ø­ØŒ Ø¬Ø²Ø§Ùƒ Ø§Ù„Ù„Ù‡ Ø®ÙŠØ±Ù‹Ø§.', 'success');
      await loadCloudState();
    } catch (err) {
      console.error('confirmDelivery error:', err);
      notifyCloudError();
    }
  }

  // ÙØªØ­ Ù†Ø§ÙØ°Ø© ØªÙØ§ØµÙŠÙ„ Ø§Ù„ØªØ¨Ø±Ø¹
  function openDonationModal(donationId) {
    const d = state.donations.find((item) => item.id === donationId);
    if (!d) return;
    const modal = document.getElementById('detail-modal');
    const body = document.getElementById('detail-modal-body');
    const available = getAvailableDonationQuantity(d);

    let modalControls = '';
    if (isDonationExpired(d)) {
      modalControls = '<div class="badge badge-danger">Ø§Ù†ØªÙ‡Øª ØµÙ„Ø§Ø­ÙŠØ© Ù‡Ø°Ø§ Ø§Ù„Ø¹Ø±Ø¶</div>';
    } else if (d.deliveryConfirmed) {
      modalControls = '<div class="badge badge-primary">ØªÙ… ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ âœ“</div>';
    } else if (d.interestStatus === 'coordinating') {
      modalControls = `
        <div class="info-banner" style="margin-top:0; margin-bottom:12px;">
          <span>Ø§Ù„Ø­Ø§Ù„Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©: <strong>Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚</strong> (Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…Ø­Ø¬ÙˆØ²Ø©: ${Number(d.reservedByUser)}).</span>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-primary" id="modal-confirm-delivery">ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ…</button>
          <button type="button" class="btn btn-ghost" id="modal-cancel-interest">Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù…</button>
        </div>
      `;
    } else if (available > 0) {
      modalControls = `
        <div class="form-group">
          <label for="modal-help-qty">Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ ØªÙ†Ø³ÙŠÙ‚Ù‡Ø§ (Ø§Ù„Ù…ØªØ§Ø­: ${available})</label>
          <input type="number" id="modal-help-qty" min="1" max="${available}" value="1" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="modal-confirm-help">ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© (Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚)</button>
          ${d.interestStatus === 'interested' ? '<button type="button" class="btn btn-ghost" id="modal-cancel-interest">Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù…</button>' : ''}
        </div>
      `;
    } else {
      modalControls = '<div class="badge badge-neutral">Ø§Ù„ÙƒÙ…ÙŠØ© Ù…Ø­Ø¬ÙˆØ²Ø© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„</div>';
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
        <span class="badge badge-neutral">Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…ØªØ§Ø­Ø©: ${available} Ù…Ù† ${Number(d.quantity)}</span>
      </div>
      ${safeModalImg ? `<img class="card-image" src="${escapeHtml(safeModalImg)}" alt="${escapeHtml(d.title)}" style="margin-bottom:12px;" />` : ''}
      <p>${escapeHtml(d.description)}</p>
      <div class="card-meta" style="margin-bottom:16px;">
        <span>ðŸ“ ${escapeHtml(d.governorate)} - ${escapeHtml(d.district)}</span>
        <span>ðŸšš ${escapeHtml(d.deliveryMethod)}</span>
        <span>ðŸ“… ÙŠÙ†ØªÙ‡ÙŠ Ø§Ù„Ø¹Ø±Ø¶: ${escapeHtml(d.expiryDate)}</span>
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
          locWrap.innerHTML = `<div class="location-details-box"><strong>ÙˆØµÙ Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ø§Ù„ØªÙØµÙŠÙ„ÙŠ (Ù„Ù„Ø£Ø·Ø±Ø§Ù Ø§Ù„Ù…ØµØ±Ø­ Ù„Ù‡Ù…):</strong><span>${escapeHtml(locText)}</span></div>`;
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
      chatRow.innerHTML = `<button type="button" class="btn btn-secondary btn-sm" id="modal-open-chat-btn">ÙØªØ­ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø© Ù…Ø¹ Ø§Ù„Ù…ØªØ¨Ø±Ø¹</button>`;
      body.appendChild(chatRow);
      document.getElementById('modal-open-chat-btn').onclick = () => openDonationConversation(d.id);
    } else if (d.isUserCreated && window.supabaseClient && authState.user) {
      const donorClaimsWrap = document.createElement('div');
      donorClaimsWrap.style.marginTop = '14px';
      donorClaimsWrap.innerHTML = '<small class="muted-text">Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø·Ù„Ø¨Ø§Øª Ø§Ù„ØªÙ†Ø³ÙŠÙ‚ Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø©...</small>';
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
          const statusMap = { interested: 'Ù…Ù‡ØªÙ…', coordinating: 'Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†Ø³ÙŠÙ‚', delivered: 'ØªÙ… Ø§Ù„ØªØ³Ù„ÙŠÙ…' };
          donorClaimsWrap.innerHTML = `
            <div style="border-top:1px solid var(--border); padding-top:12px;">
              <strong style="display:block; margin-bottom:8px;">Ø§Ù„Ù…ØªÙØ§Ø¹Ù„ÙˆÙ† Ù…Ø¹ ØªØ¨Ø±Ø¹Ùƒ (${claimsData.length})</strong>
              <div class="stack-list">
                ${claimsData
                  .map(
                    (c, idx) => `
                    <div class="list-item-card">
                      <div>
                        <strong>Ø·Ù„Ø¨ #${idx + 1} (${escapeHtml(statusMap[c.status] || c.status)})</strong>
                        <small class="muted-text">Ø§Ù„ÙƒÙ…ÙŠØ©: ${Number(c.quantity_requested)}</small>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" data-open-donation-chat="${escapeHtml(d.id)}" data-open-claim-id="${escapeHtml(c.id)}">Ù…Ø­Ø§Ø¯Ø«Ø©</button>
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

  // Ø§Ù„Ù…Ø³Ø§Ù‡Ù…Ø© Ø§Ù„Ø¬Ø²Ø¦ÙŠØ© ÙÙŠ Ø¥ÙƒÙ…Ø§Ù„ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬ (Ù…Ø¹ Ù…Ù†Ø¹ ØªØ¬Ø§ÙˆØ² Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©)
  async function contributeToNeed(needId) {
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ù„Ù…Ø³Ø§Ù‡Ù…Ø© ÙÙŠ Ø¥ÙƒÙ…Ø§Ù„ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬.')) return;
    if (!ensureCloudClient()) return;
    const need = state.needs.find((n) => n.id === needId);
    if (!need) return;

    const remaining = Math.max(0, Number(need.quantity) - Number(need.fulfilledQuantity));
    if (remaining <= 0) {
      showToast('Ø§ÙƒØªÙ…Ù„Øª Ù‡Ø°Ù‡ Ø§Ù„Ø­Ø§Ø¬Ø© Ø¨Ø§Ù„ÙØ¹Ù„ØŒ Ø¬Ø²Ø§Ùƒ Ø§Ù„Ù„Ù‡ Ø®ÙŠØ±Ù‹Ø§.', 'success');
      return;
    }

    const qtyInput = document.getElementById(`contrib-qty-${needId}`);
    const amount = qtyInput ? Number(qtyInput.value) : 1;

    if (!Number.isFinite(amount) || amount < 1) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙ…ÙŠØ© Ù…Ø³Ø§Ù‡Ù…Ø© ØµØ­ÙŠØ­Ø© (1 Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„).', 'error');
      return;
    }

    if (amount > remaining) {
      showToast(`Ù„Ø§ ÙŠÙ…ÙƒÙ† ØªØ¬Ø§ÙˆØ² Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© (${remaining}).`, 'error');
      return;
    }

    try {
      const { data, error } = await window.supabaseClient.rpc('contribute_to_need', {
        p_need_id: needId,
        p_amount: amount
      });
      if (error) {
        showToast(`ØªØ¹Ø°Ø± ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø³Ø§Ù‡Ù…Ø©: ${error.message}`, 'error');
        return;
      }

      if (data && data.status === 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©') {
        showToast('Ø¨Ù…Ø³Ø§Ù‡Ù…ØªÙƒ Ø§ÙƒØªÙ…Ù„Øª Ù‡Ø°Ù‡ Ø§Ù„Ø­Ø§Ø¬Ø© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„! Ø¬Ø²Ø§Ùƒ Ø§Ù„Ù„Ù‡ Ø®ÙŠØ±Ù‹Ø§.', 'success');
      } else if (data) {
        const newRemaining = Number(data.quantity) - Number(data.fulfilled_quantity);
        showToast(`ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ù…Ø³Ø§Ù‡Ù…ØªÙƒ (${amount}). Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ Ù„Ø¥ÙƒÙ…Ø§Ù„ Ø§Ù„Ø­Ø§Ø¬Ø©: ${newRemaining}.`, 'success');
      }
      await loadCloudState();
    } catch (err) {
      console.error('contributeToNeed error:', err);
      notifyCloudError();
    }
  }

  // ØªØ¬Ù‡ÙŠØ² Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„ØªØ¨Ø±Ø¹ (Ø¥Ø¶Ø§ÙØ© Ø£Ùˆ ØªØ¹Ø¯ÙŠÙ„)
  function openDonationForm(editId = '') {
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ø¥Ø¶Ø§ÙØ© Ø£Ùˆ ØªØ¹Ø¯ÙŠÙ„ ØªØ¨Ø±Ø¹.')) return;
    if (editId) {
      const item = state.donations.find((d) => d.id === editId);
      if (!item || (!item.isUserCreated && !isAdmin())) {
        showToast('ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ùƒ Ø¨ØªØ¹Ø¯ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„ØªØ¨Ø±Ø¹.', 'error');
        return;
      }
    }
    const form = document.getElementById('donation-form');
    form.reset();
    document.getElementById('donation-edit-id').value = editId;
    renderImageStatusBox(document.getElementById('donation-image-status'), null);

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
        document.getElementById('donation-delivery').value = item.deliveryMethod;
        document.getElementById('donation-expiry').value = item.expiryDate;
        document.getElementById('donation-submit-btn').textContent = 'Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª';
      }
    } else {
      document.getElementById('donation-expiry').value = getFutureDate(14);
      populateDistricts('', distSelect, false);
      document.getElementById('donation-location-details').value = '';
      document.getElementById('donation-submit-btn').textContent = 'Ù†Ø´Ø± Ø§Ù„ØªØ¨Ø±Ø¹';
    }

    navigateTo('add-donation');
  }

  // ØªØ¬Ù‡ÙŠØ² Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬ (Ø¥Ø¶Ø§ÙØ© Ø£Ùˆ ØªØ¹Ø¯ÙŠÙ„)
  function openNeedForm(editId = '') {
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„ØªÙ‚Ø¯ÙŠÙ… Ø£Ùˆ ØªØ¹Ø¯ÙŠÙ„ Ø·Ù„Ø¨ Ø§Ø­ØªÙŠØ§Ø¬.')) return;
    if (editId) {
      const item = state.needs.find((n) => n.id === editId);
      if (!item || (!item.isUserCreated && !isAdmin())) {
        showToast('ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ùƒ Ø¨ØªØ¹Ø¯ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„Ø·Ù„Ø¨.', 'error');
        return;
      }
    }
    const form = document.getElementById('need-form');
    form.reset();
    document.getElementById('need-edit-id').value = editId;
    renderImageStatusBox(document.getElementById('need-image-status'), null);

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
        document.getElementById('need-submit-btn').textContent = 'Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª';
      }
    } else {
      populateDistricts('', distSelect, false);
      document.getElementById('need-location-details').value = '';
      document.getElementById('need-submit-btn').textContent = 'Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø·Ù„Ø¨';
    }

    navigateTo('add-need');
  }

  // Ù…Ø¹Ø§Ù„Ø¬Ø© Ø¥Ø±Ø³Ø§Ù„ Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„ØªØ¨Ø±Ø¹ (Ù…Ø¹ Ù…Ù†Ø¹ Ø§Ù„ØªÙƒØ±Ø§Ø±)
  async function handleDonationSubmit(e) {
    e.preventDefault();
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ø¥Ø¶Ø§ÙØ© Ø£Ùˆ ØªØ¹Ø¯ÙŠÙ„ ØªØ¨Ø±Ø¹.')) return;
    if (!ensureCloudClient()) return;
    const editId = document.getElementById('donation-edit-id').value;
    const title = document.getElementById('donation-title').value.trim();
    const type = document.getElementById('donation-type').value;
    const quantity = Number(document.getElementById('donation-quantity').value);
    const description = document.getElementById('donation-desc').value.trim();
    const governorate = document.getElementById('donation-gov').value;
    const district = document.getElementById('donation-district').value;
    const locationDetails = document.getElementById('donation-location-details').value.trim();
    const deliveryMethod = document.getElementById('donation-delivery').value;
    const expiryDate = document.getElementById('donation-expiry').value;

    if (!title || !type || !description || !governorate || !district || !locationDetails || !expiryDate || quantity < 1) {
      showToast('ÙŠØ±Ø¬Ù‰ ØªØ¹Ø¨Ø¦Ø© Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© Ø¨Ù…Ø§ ÙÙŠÙ‡Ø§ ÙˆØµÙ Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ø§Ù„ØªÙØµÙŠÙ„ÙŠ.', 'error');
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
        showToast('ÙŠÙˆØ¬Ø¯ ØªØ¨Ø±Ø¹ Ù…Ù…Ø§Ø«Ù„ Ù…Ø³Ø¬Ù„ Ù…Ø³Ø¨Ù‚Ù‹Ø§ ÙÙŠ Ù†ÙØ³ Ø§Ù„Ù…Ù†Ø·Ù‚Ø©.', 'error');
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
            expiry_date: expiryDate
          };
          if (imageData) updatePayload.image_url = imageData;
          else if (existing && existing.image) updatePayload.image_url = existing.image;

          const { error } = await window.supabaseClient
            .from('donations')
            .update(updatePayload)
            .eq('id', editId);

          if (error) {
            showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø§Ù„ØªØ¨Ø±Ø¹: ${formatCloudError(error)}`, 'error');
            return;
          }
          showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ØªØ¨Ø±Ø¹ Ø¨Ù†Ø¬Ø§Ø­.', 'success');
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
              image_url: imageData
            })
            .select(PUBLIC_DONATION_COLUMNS)
            .single();

          if (error) {
            showToast(`ØªØ¹Ø°Ø± Ù†Ø´Ø± Ø§Ù„ØªØ¨Ø±Ø¹: ${formatCloudError(error)}`, 'error');
            return;
          }

          showToast('ØªÙ… Ù†Ø´Ø± Ø§Ù„ØªØ¨Ø±Ø¹ Ø¨Ù†Ø¬Ø§Ø­ ÙˆØ¸Ù‡ÙˆØ±Ù‡ ÙÙŠ Ø§Ù„ØµÙØ­Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©!', 'success');

          if (inserted) {
            const mapped = mapDbDonation({ ...inserted, location_details: locationDetails }, new Map());
            if (isDonationEligibleForMatching(mapped)) {
              const matchedNeed = state.needs.find(
                (n) => !n.hidden && n.status !== 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©' && n.type === type && n.governorate === governorate
              );
              if (matchedNeed) {
                setTimeout(() => {
                  showToast('ÙˆØ¬Ø¯Ù†Ø§ ØªØ¨Ø±Ø¹Ù‹Ø§ Ù‚Ø¯ ÙŠÙ†Ø§Ø³Ø¨ Ø§Ø­ØªÙŠØ§Ø¬Ùƒ â€” ØªÙ… Ø±ØµØ¯ Ù…Ø·Ø§Ø¨Ù‚Ø© ÙÙŠ Ù†ÙØ³ Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø©!', 'match');
                }, 600);
              }
            }
          }
        }

        await loadCloudState(true);
        navigateTo('home', { skipCloudRefresh: true });
      } catch (err) {
        console.error('handleDonationSubmit error:', err);
        notifyCloudError(formatCloudError(err));
      }
    });
  }

  // Ù…Ø¹Ø§Ù„Ø¬Ø© Ø¥Ø±Ø³Ø§Ù„ Ù†Ù…ÙˆØ°Ø¬ Ø·Ù„Ø¨ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬ (Ù…Ø¹ Ù…Ù†Ø¹ Ø§Ù„ØªÙƒØ±Ø§Ø±)
  async function handleNeedSubmit(e) {
    e.preventDefault();
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„ØªÙ‚Ø¯ÙŠÙ… Ø£Ùˆ ØªØ¹Ø¯ÙŠÙ„ Ø·Ù„Ø¨ Ø§Ø­ØªÙŠØ§Ø¬.')) return;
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
      showToast('ÙŠØ±Ø¬Ù‰ ØªØ¹Ø¨Ø¦Ø© Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© Ø¨Ø´ÙƒÙ„ ØµØ­ÙŠØ­.', 'error');
      return;
    }

    if (!editId) {
      const duplicate = state.needs.some(
        (n) =>
          !n.hidden &&
          n.status !== 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©' &&
          n.type === type &&
          n.description.trim() === description &&
          n.governorate === governorate &&
          n.district === district
      );
      if (duplicate) {
        showToast('ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„Ø·Ù„Ø¨ Ù…Ø³Ø¨Ù‚Ù‹Ø§ØŒ Ù„Ø§ Ø­Ø§Ø¬Ø© Ù„ØªÙƒØ±Ø§Ø±Ù‡.', 'error');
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
            showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø·Ù„Ø¨: ${formatCloudError(error)}`, 'error');
            return;
          }
          targetNeed = updated ? mapDbNeed({ ...updated, location_details: locationDetails, is_mine: true }) : null;
          showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø·Ù„Ø¨ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬ Ø¨Ù†Ø¬Ø§Ø­.', 'success');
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
              status: 'Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©',
              allow_partial: allowPartial,
              image_url: imageData
            })
            .select(NEED_PUBLIC_RETURN_COLUMNS)
            .single();

          if (error) {
            showToast(`ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø·Ù„Ø¨: ${formatCloudError(error)}`, 'error');
            return;
          }
          targetNeed = inserted ? mapDbNeed({ ...inserted, location_details: locationDetails, is_mine: true }) : null;
          showToast('ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø·Ù„Ø¨Ùƒ Ø¨Ø³Ø±ÙŠØ© ÙˆÙƒØ±Ø§Ù…Ø© ØªØ§Ù…Ø©.', 'success');
        }

        await loadCloudState(true);
        saved = true;
      } catch (err) {
        console.error('handleNeedSubmit error:', err);
        notifyCloudError(formatCloudError(err));
      }
    });

    if (!saved) return;

    // Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„Ù…Ø·Ø§Ø¨Ù‚Ø© Ø§Ù„ÙÙˆØ±ÙŠØ©
    if (targetNeed) {
      const matches = findMatchingDonationsForNeed(targetNeed);
      if (matches.length > 0) {
        setTimeout(() => {
          showToast('ÙˆØ¬Ø¯Ù†Ø§ ØªØ¨Ø±Ø¹Ù‹Ø§ Ù‚Ø¯ ÙŠÙ†Ø§Ø³Ø¨ Ø§Ø­ØªÙŠØ§Ø¬Ùƒ!', 'match');
        }, 500);
      }
    }

    navigateTo('my-requests', { skipCloudRefresh: true });
  }

  // Ù…Ø¹Ø§Ù„Ø¬Ø© ØªØ³Ø¬ÙŠÙ„ Ù…ØªØ·ÙˆØ¹
  async function handleVolunteerSubmit(e) {
    e.preventDefault();
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ù„ØªØ³Ø¬ÙŠÙ„ ÙƒÙ…ØªØ·ÙˆØ¹.')) return;
    if (!ensureCloudClient()) return;
    const name = document.getElementById('vol-name').value.trim();
    const region = document.getElementById('vol-region').value.trim();
    const type = document.getElementById('vol-type').value;
    const availability = document.getElementById('vol-time').value;

    if (!name || !region) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø§Ù„Ø§Ø³Ù… ÙˆØ§Ù„Ù…Ù†Ø·Ù‚Ø© Ù„Ù„ØªØ³Ø¬ÙŠÙ„ ÙƒÙ…ØªØ·ÙˆØ¹.', 'error');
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
          showToast(`ØªØ¹Ø°Ø± ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…ØªØ·ÙˆØ¹: ${formatCloudError(error)}`, 'error');
          return;
        }

        e.target.reset();
        showToast('Ø´ÙƒØ±Ù‹Ø§ Ù„Ø§Ù†Ø¶Ù…Ø§Ù…Ùƒ Ø¥Ù„Ù‰ Ø³ÙˆØ§Ø¹Ø¯ Ø§Ù„Ø®ÙŠØ±! ØªÙ… Ø­ÙØ¸ ØªØ³Ø¬ÙŠÙ„Ùƒ.', 'success');
        await loadCloudState(true);
      } catch (err) {
        console.error('handleVolunteerSubmit error:', err);
        notifyCloudError(formatCloudError(err));
      }
    });
  }

  // Ø±Ø¨Ø· Ø§Ù„Ø£Ø­Ø¯Ø§Ø«
  function bindEvents() {
    document.body.addEventListener('click', async (e) => {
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

      const editDon = e.target.closest('[data-edit-donation]');
      if (editDon) {
        openDonationForm(editDon.dataset.editDonation);
        return;
      }

      const delDon = e.target.closest('[data-delete-donation]');
      if (delDon) {
        if (!requireAuth() || !ensureCloudClient()) return;
        if (!window.confirm('Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„ØªØ¨Ø±Ø¹ Ù†Ù‡Ø§Ø¦ÙŠÙ‹Ø§ØŸ')) return;
        await withButtonLoading(delDon, async () => {
          try {
            const { error } = await window.supabaseClient
              .from('donations')
              .delete()
              .eq('id', delDon.dataset.deleteDonation);
            if (error) {
              showToast(`ØªØ¹Ø°Ø± Ø­Ø°Ù Ø§Ù„ØªØ¨Ø±Ø¹: ${formatCloudError(error)}`, 'error');
              return;
            }
            showToast('ØªÙ… Ø­Ø°Ù Ø§Ù„ØªØ¨Ø±Ø¹.', 'success');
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
        if (!window.confirm('Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ø·Ù„Ø¨ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø¬ Ù‡Ø°Ø§ Ù†Ù‡Ø§Ø¦ÙŠÙ‹Ø§ØŸ')) return;
        await withButtonLoading(delNeed, async () => {
          try {
            const { error } = await window.supabaseClient
              .from('needs')
              .delete()
              .eq('id', delNeed.dataset.deleteNeed);
            if (error) {
              showToast(`ØªØ¹Ø°Ø± Ø­Ø°Ù Ø§Ù„Ø·Ù„Ø¨: ${formatCloudError(error)}`, 'error');
              return;
            }
            showToast('ØªÙ… Ø­Ø°Ù Ø§Ù„Ø·Ù„Ø¨.', 'success');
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
        if (!window.confirm('Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ØªØ·ÙˆØ¹ØŸ')) return;
        await withButtonLoading(delVol, async () => {
          try {
            const { error } = await window.supabaseClient
              .from('volunteers')
              .delete()
              .eq('id', delVol.dataset.deleteVolunteer);
            if (error) {
              showToast(`ØªØ¹Ø°Ø± Ø­Ø°Ù ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…ØªØ·ÙˆØ¹: ${formatCloudError(error)}`, 'error');
              return;
            }
            showToast('ØªÙ… Ø­Ø°Ù ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…ØªØ·ÙˆØ¹.', 'success');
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
          showToast(task.joinedByMe ? 'ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù†Ø¶Ù…Ø§Ù…Ùƒ Ù„Ù„Ù…Ù‡Ù…Ø© Ø§Ù„ØªØ·ÙˆØ¹ÙŠØ©.' : 'ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ù†Ø¶Ù…Ø§Ù… Ù„Ù„Ù…Ù‡Ù…Ø©.', 'success');
          renderAll();
        }
        return;
      }

      const toggleDon = e.target.closest('[data-admin-toggle-donation]');
      if (toggleDon) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const d = state.donations.find((item) => item.id === toggleDon.dataset.adminToggleDonation);
        if (d) {
          try {
            const { error } = await window.supabaseClient
              .from('donations')
              .update({ hidden: !d.hidden })
              .eq('id', d.id);
            if (error) {
              showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø© Ø§Ù„ØªØ¨Ø±Ø¹: ${error.message}`, 'error');
              return;
            }
            showToast(!d.hidden ? 'ØªÙ… Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø¥Ø¹Ù„Ø§Ù† Ù…Ù† Ø§Ù„ÙˆØ§Ø¬Ù‡Ø© Ø§Ù„Ø¹Ø§Ù…Ø©.' : 'ØªÙ… Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø¥Ø¹Ù„Ø§Ù†.', 'success');
            await loadCloudState();
          } catch (err) {
            console.error('toggle donation error:', err);
            notifyCloudError();
          }
        }
        return;
      }

      const toggleNeed = e.target.closest('[data-admin-toggle-need]');
      if (toggleNeed) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const n = state.needs.find((item) => item.id === toggleNeed.dataset.adminToggleNeed);
        if (n) {
          try {
            const { error } = await window.supabaseClient
              .from('needs')
              .update({ hidden: !n.hidden })
              .eq('id', n.id);
            if (error) {
              showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø© Ø§Ù„Ø·Ù„Ø¨: ${error.message}`, 'error');
              return;
            }
            showToast(!n.hidden ? 'ØªÙ… Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø·Ù„Ø¨.' : 'ØªÙ… Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø·Ù„Ø¨.', 'success');
            await loadCloudState();
          } catch (err) {
            console.error('toggle need error:', err);
            notifyCloudError();
          }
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
        try {
          const { error } = await window.supabaseClient.rpc('review_report', {
            p_report_id: reportId,
            p_status: statusEl.value,
            p_admin_action: actionEl ? actionEl.value.trim() : ''
          });
          if (error) {
            showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¨Ù„Ø§Øº: ${error.message}`, 'error');
            return;
          }
          showToast('ØªÙ… Ø­ÙØ¸ Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø¨Ù„Ø§Øº Ø¨Ù†Ø¬Ø§Ø­.', 'success');
          await loadCloudState();
        } catch (err) {
          console.error('review report error:', err);
          notifyCloudError();
        }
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
        await openDonationConversation(
          openDonChatBtn.dataset.openDonationChat,
          openDonChatBtn.dataset.openClaimId || null
        );
        return;
      }

      const markNotifBtn = e.target.closest('[data-mark-notif-read]');
      if (markNotifBtn) {
        await markNotificationsRead([markNotifBtn.dataset.markNotifRead]);
      }
    });

    // ØªØºÙŠÙŠØ± Ø­Ø§Ù„Ø© Ø§Ù„Ø·Ù„Ø¨ Ø£Ùˆ Ø¯ÙˆØ± Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ù…Ù† Ù„ÙˆØ­Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©
    document.body.addEventListener('change', async (e) => {
      const statusSel = e.target.closest('[data-admin-status]');
      if (statusSel) {
        if (!isAdmin() || !ensureCloudClient()) return;
        const need = state.needs.find((n) => n.id === statusSel.dataset.adminStatus);
        if (need) {
          const newStatus = statusSel.value;
          const payload = { status: newStatus };
          if (newStatus === 'Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ø­Ø§Ø¬Ø©') {
            payload.fulfilled_quantity = need.quantity;
          }
          try {
            const { error } = await window.supabaseClient
              .from('needs')
              .update(payload)
              .eq('id', need.id);
            if (error) {
              showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø­Ø§Ù„Ø©: ${error.message}`, 'error');
              return;
            }
            showToast(`ØªÙ… ØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø© Ø§Ù„Ø·Ù„Ø¨ Ø¥Ù„Ù‰: ${newStatus}`, 'success');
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
          showToast('Ø§Ù„Ø¯ÙˆØ± Ø§Ù„Ù…Ø®ØªØ§Ø± ØºÙŠØ± ØµØ§Ù„Ø­.', 'error');
          renderAdmin();
          return;
        }
        if (authState.user && targetId === authState.user.id && newRole !== 'admin') {
          showToast('Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø¥Ø²Ø§Ù„Ø© ØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„Ù…Ø¯ÙŠØ± Ø¹Ù† Ø­Ø³Ø§Ø¨Ùƒ Ø§Ù„Ø­Ø§Ù„ÙŠ Ù…Ù† Ù‡Ù†Ø§.', 'error');
          renderAdmin();
          return;
        }
        try {
          const { error } = await window.supabaseClient
            .from('profiles')
            .update({ role: newRole })
            .eq('id', targetId);
          if (error) {
            showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø¯ÙˆØ± Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…: ${error.message}`, 'error');
            renderAdmin();
            return;
          }
          showToast(`ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¯ÙˆØ± Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø¥Ù„Ù‰: ${ROLE_LABELS[newRole] || newRole}`, 'success');
          await loadCloudState();
        } catch (err) {
          console.error('admin user role error:', err);
          notifyCloudError();
        }
      }
    });

    // ÙÙ„Ø§ØªØ± Ø§Ù„Ø¨Ø­Ø« ÙˆØ§Ù„ØªØµÙÙŠØ© ÙÙŠ Ù„ÙˆØ­Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©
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

    const closeConvBtn = document.getElementById('close-conversation-btn');
    if (closeConvBtn) {
      closeConvBtn.addEventListener('click', async () => {
        if (!commState.activeConversationId || !ensureCloudClient()) return;
        const { error } = await window.supabaseClient.rpc('close_conversation', {
          p_conversation_id: commState.activeConversationId
        });
        if (error) {
          showToast(`ØªØ¹Ø°Ø± Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©: ${error.message}`, 'error');
          return;
        }
        showToast('ØªÙ… Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©.', 'success');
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

    // Ø£Ø²Ø±Ø§Ø± Ø§Ù„ØªØ±Ø­ÙŠØ¨ ÙˆØ§Ù„ØµÙØ­Ø§Øª
    document.getElementById('hero-donate-btn').addEventListener('click', () => openDonationForm());
    document.getElementById('donations-add-btn').addEventListener('click', () => openDonationForm());
    document.getElementById('open-need-from-home').addEventListener('click', () => openNeedForm());
    document.getElementById('my-requests-add-btn').addEventListener('click', () => openNeedForm());

    document.getElementById('hero-need-btn').addEventListener('click', () => {
      document.getElementById('urgent-needs-section').scrollIntoView({ behavior: 'smooth' });
    });

    // Ø§Ù„Ø¨Ø­Ø« ÙˆØ§Ù„ÙÙ„ØªØ±Ø©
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

    // ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ø¯ÙŠØ±ÙŠØ§Øª Ø¯ÙŠÙ†Ø§Ù…ÙŠÙƒÙŠÙ‹Ø§ ÙÙŠ Ø§Ù„Ù†Ù…Ø§Ø°Ø¬
    document.getElementById('donation-gov').addEventListener('change', (e) => {
      populateDistricts(e.target.value, document.getElementById('donation-district'), false);
    });
    document.getElementById('need-gov').addEventListener('change', (e) => {
      populateDistricts(e.target.value, document.getElementById('need-district'), false);
    });

    // Ø§Ù„Ù†Ù…Ø§Ø°Ø¬
    document.getElementById('donation-form').addEventListener('submit', handleDonationSubmit);
    document.getElementById('need-form').addEventListener('submit', handleNeedSubmit);
    document.getElementById('volunteer-form').addEventListener('submit', handleVolunteerSubmit);

    // Ø²Ø± Ø§Ù„Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø³Ø±ÙŠØ¹Ø© (+)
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

    // Ø¥ØºÙ„Ø§Ù‚ Ù†Ø§ÙØ°Ø© Ø§Ù„ØªÙØ§ØµÙŠÙ„
    const detailModal = document.getElementById('detail-modal');
    document.getElementById('close-detail-modal').addEventListener('click', () => {
      detailModal.hidden = true;
    });
    detailModal.addEventListener('click', (e) => {
      if (e.target === detailModal) detailModal.hidden = true;
    });

    // Ù†Ø§ÙØ°Ø© Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø¨Ù„Ø§ØºØ§Øª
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
      openGeneralReportBtn.addEventListener('click', () => openReportModal('other', '', 'Ø¨Ù„Ø§Øº Ø¹Ø§Ù…'));
    }

    // ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù† Ø§Ù„Ø³Ø­Ø§Ø¨Ø©
    document.getElementById('reset-demo-data-btn').addEventListener('click', async () => {
      await loadCloudState(true);
      showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù† Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø¨Ù†Ø¬Ø§Ø­.', 'success');
    });

    // Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ù†ÙˆØ§ÙØ° Ø§Ù„Ù…Ù†Ø¨Ø«Ù‚Ø© Ø¨Ø²Ø± Escape ÙˆØ¯Ø¹Ù… Ø²Ø± Ø§Ù„Ø±Ø¬ÙˆØ¹ ÙÙŠ Ø§Ù„Ù…ØªØµÙØ­
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      ['quick-add-modal', 'detail-modal', 'report-modal'].forEach((id) => {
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

    const exportBackupBtn = document.getElementById('export-local-backup-btn');
    if (exportBackupBtn) {
      exportBackupBtn.addEventListener('click', exportLocalStorageBackup);
    }

    const previewMigrationBtn = document.getElementById('preview-migration-btn');
    if (previewMigrationBtn) {
      previewMigrationBtn.addEventListener('click', renderMigrationPreview);
    }

    // Ø£Ø­Ø¯Ø§Ø« Ø§Ù„Ù…ØµØ§Ø¯Ù‚Ø© ÙˆØ§Ù„Ù…Ù„Ù Ø§Ù„Ø´Ø®ØµÙŠ (Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø«Ø§Ù†ÙŠØ©)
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

    initPasswordToggles();
    bindImageCompressionInput('donation-image', 'donation-image-status');
    bindImageCompressionInput('need-image', 'need-image-status');

    document.getElementById('auth-login-form').addEventListener('submit', handleLoginSubmit);
    document.getElementById('auth-signup-form').addEventListener('submit', handleSignupSubmit);
    document.getElementById('auth-reset-form').addEventListener('submit', handleResetPasswordSubmit);
    document.getElementById('auth-new-password-form').addEventListener('submit', handleUpdatePasswordSubmit);
    document.getElementById('profile-form').addEventListener('submit', handleProfileSubmit);

    const signupVerifyOtpBtn = document.getElementById('signup-verify-otp-btn');
    if (signupVerifyOtpBtn) {
      signupVerifyOtpBtn.addEventListener('click', handleVerifySignupOtp);
    }
    const resetVerifyOtpBtn = document.getElementById('reset-verify-otp-btn');
    if (resetVerifyOtpBtn) {
      resetVerifyOtpBtn.addEventListener('click', handleVerifyResetOtp);
    }
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    const headerLogoutBtn = document.getElementById('header-logout-btn');
    if (headerLogoutBtn) {
      headerLogoutBtn.addEventListener('click', handleLogout);
    }
  }

  const authMethodState = {
    login: 'email',
    signup: 'email',
    reset: 'email',
    pendingSignupPhone: '',
    pendingSignupProfile: null,
    pendingResetPhone: ''
  };

  function normalizePhoneNumber(rawInput) {
    let raw = String(rawInput || '').trim();
    if (!raw) {
      return { valid: false, formatted: '', error: 'ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„.' };
    }
    raw = raw.replace(/[Ù -Ù©]/g, (d) => String('Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©'.indexOf(d)));
    let cleaned = raw.replace(/[\s\-().]/g, '');
    if (cleaned.startsWith('00')) {
      cleaned = `+${cleaned.slice(2)}`;
    }
    // Ø§Ù„ØµÙŠØºØ© Ø§Ù„ÙŠÙ…Ù†ÙŠØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ©: 9 Ø£Ø±Ù‚Ø§Ù… ØªØ¨Ø¯Ø£ Ø¨Ù€ 7 (Ø£Ùˆ 07...)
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
          error: 'Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ Ø§Ù„ÙŠÙ…Ù†ÙŠ ÙŠØ¬Ø¨ Ø£Ù† ÙŠØªÙƒÙˆÙ† Ù…Ù† 9 Ø£Ø±Ù‚Ø§Ù… ØªØ¨Ø¯Ø£ Ø¨Ù€ 7 (Ù…Ø«Ø§Ù„: 771234567).'
        };
      }
      return { valid: true, formatted: cleaned, error: '' };
    }
    return {
      valid: false,
      formatted: '',
      error: 'Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ ØºÙŠØ± ØµØ­ÙŠØ­. Ø£Ø¯Ø®Ù„ 9 Ø£Ø±Ù‚Ø§Ù… ØªØ¨Ø¯Ø£ Ø¨Ù€ 7 (Ù…Ø«Ø§Ù„: 771234567) Ø£Ùˆ ØµÙŠØºØ© Ø¯ÙˆÙ„ÙŠØ© ØµØ­ÙŠØ­Ø© (+967...).'
    };
  }

  async function checkPhoneAvailable(formattedPhone) {
    if (!window.supabaseClient) return true;
    try {
      const { data, error } = await window.supabaseClient.rpc('check_phone_available', {
        p_phone: formattedPhone
      });
      if (error) {
        // Ø¥Ø°Ø§ Ù„Ù… ØªÙØ·Ø¨Ù‘ÙŽÙ‚ Ø¯Ø§Ù„Ø© Ø§Ù„ØªØ­Ù‚Ù‚ ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø¨Ø¹Ø¯ØŒ Ù†Ø³Ù…Ø­ Ø¨Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø© ÙˆÙ†Ø¹ØªÙ…Ø¯ Ø¹Ù„Ù‰ Ù‚ÙŠØ¯ Ø§Ù„ÙÙ‡Ø±Ø³ Ø§Ù„ÙØ±ÙŠØ¯ Ø¥Ù† ÙˆÙØ¬Ø¯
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
        btn.setAttribute('aria-label', willShow ? 'Ø¥Ø®ÙØ§Ø¡ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±' : 'Ø¥Ø¸Ù‡Ø§Ø± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±');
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
      const otpBox = document.getElementById('reset-otp-box');
      const submitBtn = document.getElementById('reset-submit-btn');
      if (emailGroup) emailGroup.hidden = method !== 'email';
      if (phoneGroup) phoneGroup.hidden = method !== 'phone';
      if (emailInput) emailInput.required = method === 'email';
      if (phoneInput) phoneInput.required = method === 'phone';
      if (otpBox) otpBox.hidden = true;
      if (submitBtn) {
        submitBtn.textContent = method === 'phone' ? 'Ø¥Ø±Ø³Ø§Ù„ Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ (OTP)' : 'Ø¥Ø±Ø³Ø§Ù„ Ø±Ø§Ø¨Ø· Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø©';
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

    const { data, error } = await window.supabaseClient
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Profile load error:', error.message);
      authState.profile = null;
      return;
    }

    if (data) {
      authState.profile = data;
      return;
    }

    // Ø¥Ù†Ø´Ø§Ø¡ Ø³Ø¬Ù„ Ù…Ù„Ù Ø´Ø®ØµÙŠ ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§ Ø¥Ø°Ø§ Ù„Ù… ÙŠÙƒÙ† Ù…ÙˆØ¬ÙˆØ¯Ù‹Ø§ (Ø¨Ø¯ÙˆØ± user ÙÙ‚Ø·)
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
      showToast('Ø§ØªØµØ§Ù„ Supabase ØºÙŠØ± Ù…Ù‡ÙŠØ£.', 'error');
      return;
    }
    const method = authMethodState.login;
    const password = document.getElementById('login-password').value;

    if (!password) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±.', 'error');
      return;
    }

    let credentials;
    if (method === 'phone') {
      const phoneRaw = document.getElementById('login-phone').value;
      const phoneCheck = normalizePhoneNumber(phoneRaw);
      if (!phoneCheck.valid) {
        showToast(phoneCheck.error, 'error');
        return;
      }
      credentials = { phone: phoneCheck.formatted, password };
    } else {
      const email = document.getElementById('login-email').value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø¨Ø±ÙŠØ¯ Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ ØµØ­ÙŠØ­.', 'error');
        return;
      }
      credentials = { email, password };
    }

    const btn = document.getElementById('login-submit-btn');
    btn.disabled = true;
    const { data, error } = await window.supabaseClient.auth.signInWithPassword(credentials);
    btn.disabled = false;

    if (error) {
      showToast(formatCloudError(error, 'ØªØ¹Ø°Ø± ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„.'), 'error');
      return;
    }

    authState.user = data.user;
    await loadUserProfile(data.user);
    e.target.reset();
    showToast('ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¨Ù†Ø¬Ø§Ø­!', 'success');
    renderAll();
  }

  async function handleSignupSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient) {
      showToast('Ø§ØªØµØ§Ù„ Supabase ØºÙŠØ± Ù…Ù‡ÙŠØ£.', 'error');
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
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø§Ù„Ø§Ø³Ù… Ø§Ù„ÙƒØ§Ù…Ù„.', 'error');
      return;
    }

    const phoneCheck = normalizePhoneNumber(phoneRaw);
    if (!phoneCheck.valid) {
      showToast(phoneCheck.error, 'error');
      return;
    }

    if (method === 'email' && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø¨Ø±ÙŠØ¯ Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ ØµØ­ÙŠØ­.', 'error');
      return;
    }

    if (password.length < 6) {
      showToast('ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙŠØ¬Ø¨ Ø£Ù† Ù„Ø§ ØªÙ‚Ù„ Ø¹Ù† 6 Ø£Ø­Ø±Ù.', 'error');
      return;
    }

    if (password !== passwordConfirm) {
      showToast('ÙƒÙ„Ù…ØªØ§ Ø§Ù„Ù…Ø±ÙˆØ± ØºÙŠØ± Ù…ØªØ·Ø§Ø¨Ù‚ØªÙŠÙ†.', 'error');
      return;
    }

    const btn = document.getElementById('signup-submit-btn');
    btn.disabled = true;

    const isAvailable = await checkPhoneAvailable(phoneCheck.formatted);
    if (!isAvailable) {
      btn.disabled = false;
      showToast('Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ Ù‡Ø°Ø§ Ù…Ø³Ø¬Ù„ Ù…Ø³Ø¨Ù‚Ù‹Ø§ ÙÙŠ Ø­Ø³Ø§Ø¨ Ø¢Ø®Ø±. Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø±Ø¨Ø· Ø±Ù‚Ù… Ø¬ÙˆØ§Ù„ Ø¨Ø­Ø³Ø§Ø¨ÙŠÙ†.', 'error');
      return;
    }

    const signupPayload =
      method === 'phone'
        ? {
            phone: phoneCheck.formatted,
            password,
            options: {
              data: {
                full_name: fullName,
                role: safeRole,
                phone: phoneCheck.formatted,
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
                governorate,
                district
              }
            }
          };

    const { data, error } = await window.supabaseClient.auth.signUp(signupPayload);
    btn.disabled = false;

    if (error) {
      showToast(formatCloudError(error, 'ØªØ¹Ø°Ø± Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨.'), 'error');
      return;
    }

    if (data.session && data.user) {
      const { error: profErr } = await window.supabaseClient
        .from('profiles')
        .update({
          full_name: fullName,
          phone: phoneCheck.formatted,
          governorate,
          district
        })
        .eq('id', data.user.id);

      if (profErr) {
        showToast(formatCloudError(profErr, 'ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨ ÙˆÙ„ÙƒÙ† ØªØ¹Ø°Ø± Ø­ÙØ¸ Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„.'), 'error');
      }
      authState.user = data.user;
      await loadUserProfile(data.user);
      e.target.reset();
      showToast('ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨ ÙˆØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¨Ù†Ø¬Ø§Ø­!', 'success');
      renderAll();
    } else if (method === 'phone') {
      authMethodState.pendingSignupPhone = phoneCheck.formatted;
      authMethodState.pendingSignupProfile = {
        full_name: fullName,
        phone: phoneCheck.formatted,
        governorate,
        district
      };
      const otpBox = document.getElementById('signup-otp-box');
      if (otpBox) otpBox.hidden = false;
      showToast('ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨ ÙˆØ¥Ø±Ø³Ø§Ù„ Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ (OTP) Ø¥Ù„Ù‰ Ø¬ÙˆØ§Ù„Ùƒ. Ø£Ø¯Ø®Ù„ Ø§Ù„Ø±Ù…Ø² Ù„ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø­Ø³Ø§Ø¨.', 'success');
    } else {
      e.target.reset();
      switchAuthTab('login');
      showToast('ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨! ÙŠØ±Ø¬Ù‰ ØªØ£ÙƒÙŠØ¯ Ø¨Ø±ÙŠØ¯Ùƒ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ø«Ù… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„.', 'success');
    }
  }

  async function handleVerifySignupOtp() {
    if (!window.supabaseClient) return;
    const phone = authMethodState.pendingSignupPhone;
    const token = document.getElementById('signup-otp-code')?.value.trim();
    if (!phone || !token) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ù…Ø±Ø³Ù„ Ø¥Ù„Ù‰ Ø¬ÙˆØ§Ù„Ùƒ.', 'error');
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
      showToast(formatCloudError(error, 'ØªØ¹Ø°Ø± Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„Ø±Ù…Ø².'), 'error');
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
      showToast('ØªÙ… ØªØ£ÙƒÙŠØ¯ Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ ÙˆØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¨Ù†Ø¬Ø§Ø­!', 'success');
      renderAll();
    }
  }

  async function handleResetPasswordSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient) {
      showToast('Ø§ØªØµØ§Ù„ Supabase ØºÙŠØ± Ù…Ù‡ÙŠØ£.', 'error');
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
      btn.disabled = true;
      const { error } = await window.supabaseClient.auth.signInWithOtp({
        phone: phoneCheck.formatted,
        options: { shouldCreateUser: false }
      });
      btn.disabled = false;

      if (error) {
        showToast(`ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø±Ù…Ø² Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø©: ${formatCloudError(error)}`, 'error');
        return;
      }

      authMethodState.pendingResetPhone = phoneCheck.formatted;
      const otpBox = document.getElementById('reset-otp-box');
      if (otpBox) otpBox.hidden = false;
      showToast('ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ Ø¥Ù„Ù‰ Ø¬ÙˆØ§Ù„Ùƒ. Ø£Ø¯Ø®Ù„ Ø§Ù„Ø±Ù…Ø² Ù„ØªØ¹ÙŠÙŠÙ† ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø¬Ø¯ÙŠØ¯Ø©.', 'success');
      return;
    }

    const email = document.getElementById('reset-email').value.trim();
    if (!email) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ.', 'error');
      return;
    }

    btn.disabled = true;
    const { error } = await window.supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    btn.disabled = false;

    if (error) {
      showToast(`ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø±Ø§Ø¨Ø· Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø©: ${formatCloudError(error)}`, 'error');
      return;
    }

    e.target.reset();
    showToast('ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø±Ø§Ø¨Ø· Ø§Ø³ØªØ¹Ø§Ø¯Ø© ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø¥Ù„Ù‰ Ø¨Ø±ÙŠØ¯Ùƒ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ.', 'success');
  }

  async function handleVerifyResetOtp() {
    if (!window.supabaseClient) return;
    const phone = authMethodState.pendingResetPhone;
    const token = document.getElementById('reset-otp-code')?.value.trim();
    if (!phone || !token) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ù…Ø±Ø³Ù„ Ø¥Ù„Ù‰ Ø¬ÙˆØ§Ù„Ùƒ.', 'error');
      return;
    }

    const btn = document.getElementById('reset-verify-otp-btn');
    if (btn) btn.disabled = true;
    const { data, error } = await window.supabaseClient.auth.verifyOtp({
      phone,
      token,
      type: 'sms'
    });
    if (btn) btn.disabled = false;

    if (error) {
      showToast(formatCloudError(error, 'Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ ØºÙŠØ± ØµØ­ÙŠØ­.'), 'error');
      return;
    }

    authMethodState.pendingResetPhone = '';
    authState.user = data?.user || authState.user;
    authState.recoveryMode = true;
    document.getElementById('auth-reset-form')?.reset();
    const otpBox = document.getElementById('reset-otp-box');
    if (otpBox) otpBox.hidden = true;
    showToast('ØªÙ… Ø§Ù„ØªØ­Ù‚Ù‚ Ø¨Ù†Ø¬Ø§Ø­! Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©.', 'success');
    renderAccount();
  }

  async function handleUpdatePasswordSubmit(e) {
    e.preventDefault();
    if (!window.supabaseClient) return;
    const newPassword = document.getElementById('new-password-input').value;
    const newPasswordConfirm = document.getElementById('new-password-confirm')?.value ?? newPassword;
    if (newPassword.length < 6) {
      showToast('ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙŠØ¬Ø¨ Ø£Ù† Ù„Ø§ ØªÙ‚Ù„ Ø¹Ù† 6 Ø£Ø­Ø±Ù.', 'error');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      showToast('ÙƒÙ„Ù…ØªØ§ Ø§Ù„Ù…Ø±ÙˆØ± ØºÙŠØ± Ù…ØªØ·Ø§Ø¨Ù‚ØªÙŠÙ†.', 'error');
      return;
    }
    const btn = e.target.querySelector('button[type="submit"]');
    await withButtonLoading(btn, async () => {
      const { error } = await window.supabaseClient.auth.updateUser({ password: newPassword });
      if (error) {
        showToast(`ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±: ${formatCloudError(error)}`, 'error');
        return;
      }
      authState.recoveryMode = false;
      e.target.reset();
      showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø¨Ù†Ø¬Ø§Ø­!', 'success');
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
      showToast('Ø§Ù„Ø§Ø³Ù… Ø§Ù„ÙƒØ§Ù…Ù„ Ù…Ø·Ù„ÙˆØ¨.', 'error');
      return;
    }

    const phoneCheck = normalizePhoneNumber(phoneRaw);
    if (!phoneCheck.valid) {
      showToast(phoneCheck.error, 'error');
      return;
    }

    const btn = document.getElementById('profile-save-btn');
    btn.disabled = true;

    const isAvailable = await checkPhoneAvailable(phoneCheck.formatted);
    if (!isAvailable) {
      btn.disabled = false;
      showToast('Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„ Ù‡Ø°Ø§ Ù…Ø³ØªØ®Ø¯Ù… Ø¨Ø§Ù„ÙØ¹Ù„ ÙÙŠ Ø­Ø³Ø§Ø¨ Ø¢Ø®Ø±.', 'error');
      return;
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
      showToast(`ØªØ¹Ø°Ø± Ø­ÙØ¸ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª: ${formatCloudError(error, error.message)}`, 'error');
      return;
    }

    authState.profile = data;
    updateAuthHeaderAndGuards();
    renderAccount();
    showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù„ÙÙƒ Ø§Ù„Ø´Ø®ØµÙŠ Ø¨Ù†Ø¬Ø§Ø­.', 'success');
  }

  function openReportModal(targetType = 'other', targetId = '', targetLabel = '') {
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ø¥Ø±Ø³Ø§Ù„ Ø¨Ù„Ø§Øº.')) return;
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
      ? `Ø§Ù„Ø¥Ø¨Ù„Ø§Øº Ø¹Ù†: ${targetLabel}`
      : 'Ø£Ø¯Ø®Ù„ Ø³Ø¨Ø¨ Ø§Ù„Ø¨Ù„Ø§Øº ÙˆØ³ÙŠØªÙ… Ø¥Ø±Ø³Ø§Ù„Ù‡ Ø¨Ø³Ø±ÙŠØ© Ø¥Ù„Ù‰ ÙØ±ÙŠÙ‚ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.';

    modal.hidden = false;
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    if (!requireAuth('ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ù‹Ø§ Ù„Ø¥Ø±Ø³Ø§Ù„ Ø¨Ù„Ø§Øº.')) return;
    if (!ensureCloudClient()) return;

    const targetType = document.getElementById('report-target-type').value;
    const targetId = document.getElementById('report-target-id').value.trim();
    const reason = document.getElementById('report-reason').value.trim();
    const details = document.getElementById('report-details').value.trim();

    if (!['donation', 'need', 'user', 'volunteer', 'other'].includes(targetType)) {
      showToast('Ù†ÙˆØ¹ Ø§Ù„Ø¨Ù„Ø§Øº ØºÙŠØ± ØµØ§Ù„Ø­.', 'error');
      return;
    }
    if (reason.length < 3) {
      showToast('ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© Ø³Ø¨Ø¨ Ø§Ù„Ø¨Ù„Ø§Øº (3 Ø£Ø­Ø±Ù Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„).', 'error');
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
        showToast(`ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø¨Ù„Ø§Øº: ${error.message}`, 'error');
        return;
      }

      document.getElementById('report-modal').hidden = true;
      e.target.reset();
      showToast('ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø¨Ù„Ø§Øº Ù„Ù„Ø¥Ø¯Ø§Ø±Ø© Ø¨Ù†Ø¬Ø§Ø­.', 'success');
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
    showToast('ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬ Ø¨Ù†Ø¬Ø§Ø­.', 'success');
    navigateTo('home');
  }

  // Ø§Ù„ØªÙ‡ÙŠØ¦Ø© Ø§Ù„Ø£ÙˆÙ„ÙŠØ©
  bindEvents();
  renderAll();
  initAuth();
})();



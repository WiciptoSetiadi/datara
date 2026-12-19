import api, { setAuthTokens, clearAuthTokens, getRefreshToken } from './api';
import {
  CATALOG_2027_PACKAGES,
  CATALOG_2027_JOGLO,
  CATALOG_2027_SNACK_BOX,
} from '../data/catalog2027Data';

export const DEFAULT_MENU_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=600&q=80';

/**
 * Compress a local image File into a lightweight JPEG data URL
 * so it fits comfortably inside MySQL LONGTEXT and Express's 2MB JSON body limit.
 */
export function compressImageFile(file, maxWidth = 720, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Format file gambar tidak didukung.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Resolve menu photo from backend `image_url` (or `image`), with smart fallback by menu name.
 */
export function resolveMenuImage(menu) {
  const explicit = (menu?.image_url || menu?.image || '').trim();
  if (explicit) return explicit;

  const lower = (menu?.name || '').toLowerCase();
  if (lower.includes('sate')) {
    return 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('kambing') || lower.includes('zuppa')) {
    return 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('bakso') || lower.includes('soto')) {
    return 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('dawet') || lower.includes('es ') || lower.includes('dessert')) {
    return 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('siomay') || lower.includes('dimsum')) {
    return 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&q=80';
  }
  return DEFAULT_MENU_FALLBACK_IMAGE;
}

/**
 * Map a backend catalog menu (service.code === 'prasmanan') to the UI buffet tier shape.
 */
function mapPrasmananService(menu) {
  const inclusions = (menu.description || '')
    .split(',')
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean);

  const explicitImage = (menu.image_url || menu.image || '').trim() || null;

  return {
    id: menu.id,
    menu_id: menu.id,
    name: menu.name,
    type: 'buffet',
    price_per_portion: Number(menu.price_per_portion),
    description: menu.description || '',
    image_url: explicitImage,
    image: explicitImage,
    min_portions: 100,
    menu_inclusions: inclusions,
    badge: menu.service_price?.label?.split('(')[0]?.trim() || 'Prasmanan',
  };
}

/**
 * Map a backend catalog menu (service.code === 'joglo') to the UI Joglo menu shape.
 */
function mapJogloMenu(menu) {
  const explicitImage = (menu.image_url || menu.image || '').trim() || null;

  return {
    id: menu.id,
    menu_id: menu.id,
    name: menu.name,
    category: menu.category?.name || 'Gubukan Spesial',
    price_per_portion: Number(menu.price_per_portion),
    description: menu.description || '',
    image_url: explicitImage,
    image: resolveMenuImage(menu),
  };
}

/**
 * Map a backend bundle package to the UI bundle shape.
 */
function mapBundle(bundle) {
  const cap = Number(bundle.capacity_invitations || 200);
  const estPortions = Math.round(cap * 1.6);
  const itemLabels = (bundle.items || [])
    .map((item) => {
      const label = item.item_name || item.menu?.name || (item.menu_id ? `Menu #${item.menu_id}` : '');
      if (!label) return '';
      if (item.quantity_info) return `${label} (${item.quantity_info})`;
      if (item.portions) return `${label} (${item.portions} porsi)`;
      return label;
    })
    .filter(Boolean);

  return {
    id: bundle.id,
    bundle_id: bundle.id,
    code: bundle.code,
    name: bundle.name,
    price: Number(bundle.price),
    max_invitations: cap,
    capacity_invitations: cap,
    description: bundle.description || '',
    is_customizable: Boolean(bundle.is_customizable),
    inclusions:
      itemLabels.length > 0
        ? itemLabels
        : [
            `Hidangan Prasmanan Utama Lengkap (estimasi ${estPortions} porsi tamu)`,
            'Pondokan Gubokan Spesial Pendamping Resepsi',
            'Peralatan Buffet Rolltop, Pemanas & Dekorasi Meja Standar',
            'Tim Pramusaji Berseragam & Kru Operasional Lokasi',
          ],
  };
}

/**
 * Map a backend catalog package (GET /api/catalog/packages) to Katalog 2027 UI shape.
 */
function mapBackendPackage2027(pkg) {
  return {
    id: pkg.id,
    code: pkg.code,
    group_name: pkg.group_name,
    name: pkg.name,
    price: Number(pkg.price),
    unit: pkg.unit || 'per pax',
    min_order: Number(pkg.min_order || 1),
    capacity: pkg.capacity ? Number(pkg.capacity) : null,
    capacity_unit: pkg.capacity_unit || null,
    description: pkg.description || '',
    image: null,
  };
}

function mapBackendSnackBox(menu) {
  return {
    id: `sb-${menu.id}`,
    menu_id: menu.id,
    code: menu.code || null,
    name: menu.name,
    price: Number(menu.price_per_portion),
    min_order: Number(menu.min_order || 20),
    unit: menu.unit || 'per pcs',
    description: menu.description || '',
    image_url: (menu.image_url || menu.image || '').trim() || null,
    image: resolveMenuImage(menu),
  };
}

/**
 * Fetch catalog menus, bundles, and Katalog 2027 packages from backend.
 */
export async function fetchCatalogData() {
  const [menusRes, bundlesRes, packagesRes] = await Promise.all([
    api.get('/catalog/menus', { params: { limit: 100 } }),
    api.get('/catalog/bundles', { params: { limit: 100 } }),
    api.get('/catalog/packages', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } })),
  ]);

  const rawMenus = menusRes.data?.data || [];
  const rawBundles = bundlesRes.data?.data || [];
  const rawPackages = packagesRes.data?.data || [];

  const services = rawMenus
    .filter((m) => m.service?.code === 'prasmanan')
    .map(mapPrasmananService);

  const jogloMenus = rawMenus
    .filter((m) => m.service?.code === 'joglo')
    .map(mapJogloMenu);

  const snackBox2027 = rawMenus
    .filter((m) => m.service?.code === 'snack_box')
    .map(mapBackendSnackBox);

  const bundles = rawBundles.map(mapBundle);

  const packages2027 = rawPackages.map(mapBackendPackage2027);
  const pkgIdToCode = new Map(rawPackages.map((p) => [p.id, p.code]));
  const components2027 = rawPackages.flatMap((pkg) =>
    (pkg.components || []).map((comp) => ({
      id: comp.id,
      package_code: pkg.code,
      sort_order: Number(comp.sort_order || 0),
      component_type: comp.component_type,
      label: comp.label,
      selection_count: comp.selection_count ? Number(comp.selection_count) : null,
      options: Array.isArray(comp.options_json) ? comp.options_json : undefined,
      joglo_price_rp: comp.joglo_price_rp ? Number(comp.joglo_price_rp) : null,
      qty_pax: comp.qty_pax ? Number(comp.qty_pax) : null,
      ref_package_code: comp.ref_package_id ? pkgIdToCode.get(comp.ref_package_id) || null : null,
      categories: (comp.categories || []).map((c) => c.name).filter(Boolean),
    }))
  );

  return { services, jogloMenus, bundles, packages2027, components2027, snackBox2027 };
}

/**
 * Fetch date availability map from backend.
 * Returns { [YYYY-MM-DD]: { date, confirmedCount, isAvailable, remainingSlots, status } }
 */
export async function fetchAvailabilityMap() {
  const res = await api.get('/bookings/availability');
  const bookedDates = res.data?.data?.booked_dates || [];
  const maxCap = res.data?.data?.max_capacity_per_date || 3;

  const map = {};
  bookedDates.forEach((entry) => {
    const dateKey = entry.event_date || entry.date;
    if (!dateKey) return;
    const confirmedCount = Number(entry.confirmed_count || 0);
    const remainingSlots =
      entry.remaining_slots !== undefined
        ? Number(entry.remaining_slots)
        : Math.max(0, maxCap - confirmedCount);
    const isAvailable =
      entry.is_available !== undefined ? Boolean(entry.is_available) : remainingSlots > 0;

    map[dateKey] = {
      date: dateKey,
      confirmedCount,
      isAvailable,
      remainingSlots,
      status: !isAvailable ? 'full' : remainingSlots <= 1 ? 'limited' : 'available',
    };
  });

  return map;
}

/**
 * Map a backend recommendation entry to the UI RecommendationCard shape.
 */
function mapRecommendationItem(item, idx, eventSummary) {
  const isBundle = item.recommendation_type === 'bundle';
  const portions = eventSummary?.estimated_attendees || 0;

  const components = (item.price_breakdown || []).map((pb) => ({
    name: pb.item_name,
    type: isBundle ? 'Paket Bundling' : `Slot ${pb.slot_index}`,
    portions: pb.portions,
    price_per_portion: isBundle ? 0 : pb.unit_price,
    subtotal: pb.subtotal,
  }));

  const selectedItemsForBooking = (item.selected_menus || []).map((sm) => ({
    menu_id: sm.menu_id,
    slot_index: sm.slot_index,
  }));

  const primaryTitle = isBundle
    ? item.rule_name
    : item.selected_menus?.[0]?.menu_name || item.rule_name;

  return {
    id: `${item.rule_code || 'rec'}-${item.bundle_id || idx}-${item.total_price}`,
    config_type: isBundle ? 'bundle' : item.rule_code || 'custom',
    configuration_type: isBundle ? 'bundle' : 'custom',
    title: primaryTitle,
    subtitle: isBundle ? 'Paket Bundling All-In' : `Konfigurasi ${item.rule_name}`,
    total_cost: Number(item.total_price),
    portions,
    is_bundle: isBundle,
    bundle_id: item.bundle_id || null,
    items: selectedItemsForBooking,
    components,
    difference_from_budget: Math.max(0, Number(item.budget_difference || 0)),
    explanation: Array.isArray(item.explanation) ? item.explanation.join(' ') : item.explanation || '',
  };
}

/**
 * Request recommendations from backend engine.
 */
export async function fetchRecommendations({
  eventType,
  invitations,
  budget,
  preferences,
  menuPreferences = [],
  preferredMenuName = '',
}) {
  const normalizedEventType = eventType === 'non-wedding' ? 'non_wedding' : eventType;
  const cleanMenuPrefs = (menuPreferences || [])
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0);

  const payload = {
    event_type: normalizedEventType,
    invitation_quantity: Number(invitations),
    budget: Number(budget),
    service_preferences: preferences,
  };
  if (cleanMenuPrefs.length > 0) {
    payload.menu_preferences = cleanMenuPrefs;
  }

  const res = await api.post('/recommendations', payload);

  const data = res.data;
  const eventSummary = data.event_summary;
  const withinRaw = data.recommendations?.within_budget || [];
  const aboveRaw = data.recommendations?.above_budget || [];

  const hasPreferredMenu = (rawItem) =>
    cleanMenuPrefs.length > 0 &&
    (rawItem.selected_menus || []).some((sm) => cleanMenuPrefs.includes(Number(sm.menu_id)));

  // Prioritize items containing user's preferred menu first, then closest to budget
  const withinSorted = [...withinRaw]
    .sort((a, b) => {
      const prefDiff = Number(hasPreferredMenu(b)) - Number(hasPreferredMenu(a));
      if (prefDiff !== 0) return prefDiff;
      return Number(b.total_price) - Number(a.total_price);
    })
    .slice(0, 16)
    .map((item, idx) => mapRecommendationItem(item, idx, eventSummary));

  const aboveSorted = [...aboveRaw]
    .sort((a, b) => {
      const prefDiff = Number(hasPreferredMenu(b)) - Number(hasPreferredMenu(a));
      if (prefDiff !== 0) return prefDiff;
      return Number(a.total_price) - Number(b.total_price);
    })
    .slice(0, 16)
    .map((item, idx) => mapRecommendationItem(item, idx, eventSummary));

  return {
    success: true,
    event_summary: eventSummary,
    preferred_menu_id: cleanMenuPrefs[0] || null,
    preferred_menu_name: preferredMenuName || '',
    recommendations: {
      within_budget: withinSorted,
      above_budget: aboveSorted,
    },
    counts: data.counts,
    message: data.message,
  };
}

/**
 * Auth API (Customer & Admin)
 */
let cachedMeUser = null;
let cachedMeAt = 0;
let inflightMePromise = null;

function clearCurrentUserCache() {
  cachedMeUser = null;
  cachedMeAt = 0;
  inflightMePromise = null;
}

export async function loginWithEmail(email, password) {
  clearCurrentUserCache();
  const res = await api.post('/auth/login', { email, password });
  const payload = res.data?.data;
  if (payload?.access_token) {
    setAuthTokens({
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    });
  }
  if (payload?.user) {
    cachedMeUser = payload.user;
    cachedMeAt = Date.now();
  }
  return payload;
}

export async function registerCustomerAccount({ name, email, password, phone }) {
  clearCurrentUserCache();
  const res = await api.post('/auth/register', { name, email, password, phone });
  const payload = res.data?.data;
  if (payload?.access_token) {
    setAuthTokens({
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    });
  }
  if (payload?.user) {
    cachedMeUser = payload.user;
    cachedMeAt = Date.now();
  }
  return payload;
}

export async function fetchCurrentUser() {
  if (cachedMeUser && Date.now() - cachedMeAt < 60000) {
    return cachedMeUser;
  }
  if (inflightMePromise) {
    return inflightMePromise;
  }
  inflightMePromise = api
    .get('/auth/me')
    .then((res) => {
      const user = res.data?.data?.user || res.data?.data;
      cachedMeUser = user;
      cachedMeAt = Date.now();
      return user;
    })
    .finally(() => {
      inflightMePromise = null;
    });
  return inflightMePromise;
}

export async function logoutAccount() {
  clearCurrentUserCache();
  const refreshToken = getRefreshToken();
  try {
    if (refreshToken) {
      await api.post('/auth/logout', { refresh_token: refreshToken });
    }
  } finally {
    clearAuthTokens();
  }
}

/**
 * Map backend booking record into the UI booking shape used across MyBookingsPage & BookingDetailPage.
 */
export function mapBackendBooking(b) {
  const sortedPayments = [...(b.payments || [])]
    .map((p) => ({
      id: p.id,
      amount: Number(p.amount || 0),
      payment_type: p.payment_type || 'dp',
      verification_status: p.verification_status || 'pending',
      rejection_reason: p.rejection_reason || null,
      proof_url: p.proof_url || '',
      created_at: p.created_at || p.createdAt || p.payment_date || null,
    }))
    .sort((p1, p2) => {
      const t1 = p1.created_at ? new Date(p1.created_at).getTime() : 0;
      const t2 = p2.created_at ? new Date(p2.created_at).getTime() : 0;
      if (t2 !== t1) return t2 - t1;
      return Number(p2.id || 0) - Number(p1.id || 0);
    });

  const latestPayment = sortedPayments[0];
  const totalCost = Number(b.total_amount || b.total_cost || 0);
  const verifiedSum =
    b.paid_amount !== undefined && b.paid_amount !== null
      ? Number(b.paid_amount)
      : sortedPayments
          .filter((p) => p.verification_status === 'verified')
          .reduce((sum, p) => sum + p.amount, 0);

  const pendingSum = sortedPayments
    .filter((p) => p.verification_status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const remainingAmount =
    b.remaining_amount !== undefined && b.remaining_amount !== null
      ? Number(b.remaining_amount)
      : Math.max(0, totalCost - verifiedSum);

  const displayPaidOrSubmitted =
    verifiedSum + pendingSum > 0
      ? verifiedSum + pendingSum
      : Number(latestPayment?.amount || b.dp_amount || 0);

  const resolvedPaymentStatus =
    sortedPayments.some((p) => p.verification_status === 'pending')
      ? 'pending'
      : latestPayment?.verification_status === 'rejected' && verifiedSum === 0
        ? 'rejected'
        : verifiedSum > 0
          ? 'verified'
          : b.payment_status || 'pending';

  return {
    id: b.booking_code || String(b.id),
    backend_id: b.id,
    booking_code: b.booking_code,
    customer_name: b.user?.name || b.customer_name || 'Customer',
    customer_phone: b.user?.phone || b.customer_phone || '-',
    customer_email: b.user?.email || b.customer_email || '',
    event_type: b.event_type?.code || b.event_type || 'wedding',
    event_date: b.event_date,
    event_time: b.event_time || 'Siang (11:00 - 14:00 WIB)',
    venue_address: b.location || b.venue_address || '-',
    invitation_quantity: b.invitation_quantity,
    estimated_attendees: b.estimated_attendees,
    budget: Number(b.budget || 0),
    configuration_type: b.configuration_type,
    selected_service_name:
      b.bundle?.name ||
      b.items?.[0]?.menu?.name ||
      b.items?.[0]?.menu_name_snapshot ||
      'Konfigurasi Catering',
    selected_menus: (b.items || []).map((i) => i.menu_name_snapshot || i.menu?.name).filter(Boolean),
    total_cost: totalCost,
    dp_amount: displayPaidOrSubmitted,
    paid_amount: verifiedSum,
    pending_payment_amount: pendingSum,
    remaining_amount: remainingAmount,
    payment_status: resolvedPaymentStatus,
    latest_rejection_reason:
      latestPayment?.verification_status === 'rejected'
        ? latestPayment.rejection_reason || 'Bukti pembayaran ditolak oleh admin, silakan unggah ulang bukti yang jelas.'
        : null,
    payments: sortedPayments,
    booking_status: b.status || b.booking_status || 'pending',
    proof_url: latestPayment?.proof_url || b.proof_url || '',
    notes: b.notes || '',
    created_at: b.createdAt || b.created_at,
  };
}

export async function createBackendBooking(bookingPayload) {
  const res = await api.post('/bookings', bookingPayload);
  return res.data?.data;
}

export async function submitBookingPayment(bookingBackendId, paymentPayload) {
  const res = await api.post(`/bookings/${bookingBackendId}/payments`, paymentPayload);
  return res.data?.data;
}

export async function fetchMyBackendBookings() {
  const res = await api.get('/my-bookings', { params: { limit: 50 } });
  const raw = res.data?.data || [];
  return raw.map(mapBackendBooking);
}

export async function fetchBackendBookingById(id) {
  const res = await api.get(`/bookings/${id}`);
  return mapBackendBooking(res.data?.data);
}

function buildFallbackAiRecommendations(clickedItems = [], topK = 4) {
  const popularAll = [
    ...CATALOG_2027_PACKAGES.slice(0, 4).map((p, idx) => ({
      nama_item: p.name,
      kategori: p.group_name,
      kelompok: p.group_name,
      harga_rp: p.price,
      min_order: p.min_order,
      skor: Number((0.95 - idx * 0.08).toFixed(4)),
    })),
    ...CATALOG_2027_JOGLO.slice(0, 4).map((j, idx) => ({
      nama_item: j.name,
      kategori: 'Menu Joglo',
      kelompok: 'Menu Joglo',
      harga_rp: j.price,
      min_order: j.min_order || 100,
      skor: Number((0.88 - idx * 0.06).toFixed(4)),
    })),
    ...CATALOG_2027_SNACK_BOX.slice(0, 2).map((s, idx) => ({
      nama_item: s.name,
      kategori: 'Snack Box',
      kelompok: 'Snack Box',
      harga_rp: s.price,
      min_order: s.min_order || 20,
      skor: Number((0.78 - idx * 0.05).toFixed(4)),
    })),
  ];

  const clickedSet = new Set((clickedItems || []).map((c) => String(c).trim().toLowerCase()));
  const lastClicked = clickedItems.length > 0 ? String(clickedItems[clickedItems.length - 1]) : '';
  const lastLower = lastClicked.toLowerCase();

  if (!lastClicked) {
    return {
      source: 'fallback',
      mode: 'cold_start',
      clicked_items: [],
      session_recommendations: popularAll.slice(0, topK),
      similar_items: [],
      frequently_ordered_together: [],
    };
  }

  const lastPkg = CATALOG_2027_PACKAGES.find((p) => p.name.toLowerCase() === lastLower);
  const similarPackages = lastPkg
    ? CATALOG_2027_PACKAGES.filter((p) => p.group_name === lastPkg.group_name && p.name !== lastPkg.name)
    : CATALOG_2027_PACKAGES.filter((p) => !clickedSet.has(p.name.toLowerCase()));

  const similarItems = similarPackages.slice(0, topK).map((p, idx) => ({
    nama_item: p.name,
    kategori: p.group_name,
    kelompok: p.group_name,
    harga_rp: p.price,
    min_order: p.min_order,
    skor: Number((0.91 - idx * 0.07).toFixed(4)),
  }));

  const companionItems = [
    ...CATALOG_2027_JOGLO.slice(0, 3).map((j, idx) => ({
      nama_item: j.name,
      kategori: 'Menu Joglo',
      kelompok: 'Menu Joglo',
      harga_rp: j.price,
      min_order: j.min_order || 100,
      skor: Number((0.89 - idx * 0.05).toFixed(4)),
    })),
    ...CATALOG_2027_SNACK_BOX.slice(0, 1).map((s) => ({
      nama_item: s.name,
      kategori: 'Snack Box',
      kelompok: 'Snack Box',
      harga_rp: s.price,
      min_order: s.min_order || 20,
      skor: 0.74,
    })),
  ].filter((item) => !clickedSet.has(item.nama_item.toLowerCase()));

  return {
    source: 'fallback',
    mode: 'session_hybrid',
    clicked_items: clickedItems,
    session_recommendations: popularAll
      .filter((item) => !clickedSet.has(item.nama_item.toLowerCase()))
      .slice(0, topK),
    similar_items: similarItems,
    frequently_ordered_together: companionItems.slice(0, 4),
  };
}

const AI_ENABLED = String(import.meta.env.VITE_ENABLE_AI ?? 'true').toLowerCase() !== 'false';

/**
 * Fetch 3-shelf AI click-item recommendations from /api/ai/recommendations,
 * with graceful fallback if the Python Flask AI service is disabled or offline.
 */
export async function fetchAiClickRecommendations({ clickedItems = [], topK = 4 } = {}) {
  if (!AI_ENABLED) {
    return buildFallbackAiRecommendations(clickedItems, topK);
  }

  try {
    const res = await api.post('/ai/recommendations', {
      clicked_items: clickedItems,
      top_k: topK,
    });
    const data = res.data || {};
    return {
      source: 'ai',
      mode: data.mode || (clickedItems.length > 0 ? 'session_hybrid' : 'cold_start'),
      clicked_items: data.clicked_items || clickedItems,
      session_recommendations: data.session_recommendations || [],
      similar_items: data.similar_items || [],
      frequently_ordered_together: data.frequently_ordered_together || [],
    };
  } catch {
    return buildFallbackAiRecommendations(clickedItems, topK);
  }
}

/**
 * Public order tracking without login (GET /api/bookings/track?booking_code=...&phone=...)
 */
export async function trackPublicBooking({ code, phone }) {
  const cleanedCode = String(code || '').trim().replace(/^#/, '');
  const cleanedPhone = String(phone || '').trim();
  const isNumericId = /^\d+$/.test(cleanedCode);

  const params = isNumericId
    ? { booking_id: Number(cleanedCode), phone: cleanedPhone }
    : { booking_code: cleanedCode, phone: cleanedPhone };

  const res = await api.get('/bookings/track', { params });
  return mapBackendBooking(res.data?.data);
}

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  INITIAL_SERVICES,
  INITIAL_JOGLO_MENUS,
  INITIAL_BUNDLES,
  INITIAL_BOOKINGS,
  INITIAL_FAQS,
  INITIAL_TESTIMONIALS,
} from '../data/mockData';
import { generateCatalog2027Recommendations } from '../services/recommendationEngine';
import { getAccessToken, clearAuthTokens, getApiErrorMessage } from '../services/api';
import {
  CATALOG_2027_PACKAGES,
  CATALOG_2027_SNACK_BOX,
} from '../data/catalog2027Data';
import { syncCatalog2027FromBackend } from '../services/catalog2027Helper';
import {
  fetchCatalogData,
  fetchAvailabilityMap,
  loginWithEmail,
  registerCustomerAccount,
  fetchCurrentUser,
  logoutAccount,
  createBackendBooking,
  submitBookingPayment,
  fetchMyBackendBookings,
  fetchBackendBookingById,
  mapBackendBooking,
} from '../services/cateringApi';
import {
  fetchAdminDashboard,
  fetchAdminBookings,
  updateAdminBookingStatus,
  verifyAdminPayment,
  fetchAdminServices,
  createAdminService,
  updateAdminService,
  deleteAdminService,
  fetchAdminMenus,
  createAdminMenu,
  updateAdminMenu,
  deleteAdminMenu,
  fetchAdminBundles,
  createAdminBundle,
  updateAdminBundle,
  deleteAdminBundle,
  fetchAdminRules,
  createAdminRule,
  updateAdminRule,
  deleteAdminRule,
} from '../services/adminApi';
import FeedbackModal from '../components/common/FeedbackModal';
import ConfirmModal from '../components/common/ConfirmModal';

function decodeJwtPayload(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(base64));
  } catch {
    return null;
  }
}

function formatLocalYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalDateBounds() {
  const now = new Date();
  const todayStr = formatLocalYMD(now);
  const maxDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 365);
  const maxDateStr = formatLocalYMD(maxDate);
  return { todayStr, maxDateStr };
}

const CateringContext = createContext();

export function CateringProvider({ children }) {
  // 1. Public Catalog State (hydrated from backend API, with local fallback)
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [jogloMenus, setJogloMenus] = useState(INITIAL_JOGLO_MENUS);
  const [bundles, setBundles] = useState(INITIAL_BUNDLES);
  const [packages2027, setPackages2027] = useState(CATALOG_2027_PACKAGES);
  const [snackBox2027, setSnackBox2027] = useState(CATALOG_2027_SNACK_BOX);
  const [availabilityMap, setAvailabilityMap] = useState({});
  const [aiClickedItems, setAiClickedItems] = useState(() => {
    try {
      const saved = sessionStorage.getItem('rc_ai_clicked_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);

  // 2. Customer Bookings State
  const [bookings, setBookings] = useState(() => {
    const saved = localStorage.getItem('rc_bookings');
    return saved ? JSON.parse(saved) : INITIAL_BOOKINGS;
  });

  // 3. Active Recommendation & Draft (session-scoped; purge legacy permanent localStorage keys)
  const [recommendationResult, setRecommendationResult] = useState(() => {
    try {
      localStorage.removeItem('rc_active_recommendation');
      const saved = sessionStorage.getItem('rc_session_active_recommendation');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [selectedConfig, setSelectedConfig] = useState(() => {
    try {
      localStorage.removeItem('rc_selected_config');
      const saved = sessionStorage.getItem('rc_session_selected_config');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Saved date when user explores Calendar before choosing a package
  const [preferredDate, setPreferredDateState] = useState(() => {
    try {
      return sessionStorage.getItem('rc_preferred_event_date') || '';
    } catch {
      return '';
    }
  });

  // Catalog 2027 customizer draft (package + quantity + selected menus + optional addons)
  const [catalogDraft, setCatalogDraftState] = useState(() => {
    try {
      const saved = sessionStorage.getItem('rc_catalog_draft');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const setCatalogDraft = useCallback((updater) => {
    setCatalogDraftState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        if (next) {
          sessionStorage.setItem('rc_catalog_draft', JSON.stringify(next));
        } else {
          sessionStorage.removeItem('rc_catalog_draft');
        }
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const setPreferredDate = useCallback((dateVal) => {
    const next = dateVal || '';
    setPreferredDateState(next);
    try {
      if (next) {
        sessionStorage.setItem('rc_preferred_event_date', next);
      } else {
        sessionStorage.removeItem('rc_preferred_event_date');
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }, []);

  // 4. Auth State (Hybrid Customer + Backend Admin)
  const [customerUser, setCustomerUser] = useState(() => {
    const saved = localStorage.getItem('rc_customer_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('rc_admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  // 5. Admin Backend Dataset
  const [adminDashboardStats, setAdminDashboardStats] = useState({
    bookings_by_status: {},
    payments_by_status: {},
    total_verified_revenue: 0,
  });
  const [adminBookings, setAdminBookings] = useState([]);
  const [adminServices, setAdminServices] = useState([]);
  const [adminMenus, setAdminMenus] = useState([]);
  const [adminBundles, setAdminBundles] = useState([]);
  const [adminRules, setAdminRules] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);

  // 6. Global Feedback Modal State (Checkmark for success, Cross for error)
  const [feedbackModal, setFeedbackModal] = useState({
    open: false,
    type: 'success',
    title: '',
    message: '',
    confirmLabel: '',
    onCloseCallback: null,
  });

  const showFeedback = useCallback(({ type = 'success', title = '', message = '', confirmLabel = '', onClose = null }) => {
    setFeedbackModal({
      open: true,
      type,
      title,
      message,
      confirmLabel,
      onCloseCallback: onClose,
    });
  }, []);

  // Confirmation modal (replaces window.confirm / window.prompt)
  const [confirmState, setConfirmState] = useState({ open: false });
  const confirmResolver = useRef(null);

  const confirmAction = useCallback((options = {}) => {
    return new Promise((resolve) => {
      confirmResolver.current = resolve;
      setConfirmState({ open: true, ...options });
    });
  }, []);

  const resolveConfirm = useCallback((result) => {
    setConfirmState({ open: false });
    if (confirmResolver.current) {
      confirmResolver.current(result);
      confirmResolver.current = null;
    }
  }, []);

  const handleCloseFeedback = useCallback(() => {
    setFeedbackModal((prev) => {
      const cb = prev.onCloseCallback;
      if (typeof cb === 'function') {
        setTimeout(() => cb(), 0);
      }
      return { ...prev, open: false, onCloseCallback: null };
    });
  }, []);

  // Load public catalog & availability from backend
  const refreshCatalogAndAvailability = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [catalog, availMap] = await Promise.all([
        fetchCatalogData(),
        fetchAvailabilityMap(),
      ]);

      if (catalog.services.length > 0) setServices(catalog.services);
      if (catalog.jogloMenus.length > 0) setJogloMenus(catalog.jogloMenus);
      if (catalog.bundles.length > 0) setBundles(catalog.bundles);
      if (catalog.packages2027?.length > 0) {
        setPackages2027(catalog.packages2027);
        syncCatalog2027FromBackend({
          packages: catalog.packages2027,
          components: catalog.components2027,
          jogloMenus: catalog.jogloMenus,
        });
      }
      if (catalog.snackBox2027?.length > 0) {
        setSnackBox2027(catalog.snackBox2027);
      }
      setAvailabilityMap(availMap);
      setBackendConnected(true);
    } catch {
      setBackendConnected(false);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshMyBookings = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      const myList = await fetchMyBackendBookings();
      setBookings(myList);
    } catch {
      // Keep existing bookings state if fetch fails
    }
  }, []);

  // Load all Admin data from /api/admin/*
  const refreshAdminData = useCallback(async () => {
    if (!getAccessToken()) return;
    setAdminLoading(true);
    try {
      const [dashboard, bookingsRes, svcs, mns, bndls, rls] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminBookings({ limit: 100 }),
        fetchAdminServices(),
        fetchAdminMenus(),
        fetchAdminBundles(),
        fetchAdminRules(),
      ]);

      setAdminDashboardStats(dashboard);
      setAdminBookings(bookingsRes.bookings);
      setAdminServices(svcs);
      setAdminMenus(mns);
      setAdminBundles(bndls);
      setAdminRules(rls);
      setBackendConnected(true);
    } catch (err) {
      if (err?.response?.status !== 401) {
        showFeedback({
          type: 'error',
          title: 'Gagal Memuat Data Admin',
          message: getApiErrorMessage(err, 'Data dari server tidak dapat dimuat. Pastikan backend berjalan lalu klik Muat Ulang.'),
        });
      }
    } finally {
      setAdminLoading(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    refreshCatalogAndAvailability();
  }, [refreshCatalogAndAvailability]);

  // Restore authenticated user session without burning /api/auth rate-limit slots unnecessarily
  useEffect(() => {
    const restoreSession = async () => {
      const token = getAccessToken();
      if (!token) {
        setAdminUser(null);
        localStorage.removeItem('rc_admin_user');
        return;
      }

      // Fast path: if JWT is still unexpired and user profile is cached locally, skip /api/auth/me!
      const decoded = decodeJwtPayload(token);
      const isTokenFresh = decoded?.exp && decoded.exp * 1000 > Date.now() + 30000;
      if (isTokenFresh) {
        const cachedAdmin = localStorage.getItem('rc_admin_user');
        const cachedCustomer = localStorage.getItem('rc_customer_user');
        if (decoded.role === 'admin' && cachedAdmin) {
          await refreshAdminData();
          return;
        }
        if (decoded.role !== 'admin' && cachedCustomer) {
          await refreshMyBookings();
          return;
        }
      }

      try {
        const user = await fetchCurrentUser();
        if (user?.role === 'admin') {
          setAdminUser(user);
          setCustomerUser(null);
          localStorage.setItem('rc_admin_user', JSON.stringify(user));
          localStorage.removeItem('rc_customer_user');
          await refreshAdminData();
        } else if (user) {
          setCustomerUser(user);
          setAdminUser(null);
          localStorage.setItem('rc_customer_user', JSON.stringify(user));
          localStorage.removeItem('rc_admin_user');
          await refreshMyBookings();
        }
      } catch (err) {
        const status = err?.response?.status;
        // Only wipe session tokens when explicitly unauthorized (401/403), NOT on 429 rate-limit or network hiccup
        if (status === 401 || status === 403) {
          clearAuthTokens();
          setAdminUser(null);
          setCustomerUser(null);
          localStorage.removeItem('rc_admin_user');
          localStorage.removeItem('rc_customer_user');
        }
      }
    };
    restoreSession();
  }, [refreshMyBookings, refreshAdminData]);

  useEffect(() => {
    localStorage.setItem('rc_bookings', JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    try {
      if (recommendationResult) {
        sessionStorage.setItem('rc_session_active_recommendation', JSON.stringify(recommendationResult));
      } else {
        sessionStorage.removeItem('rc_session_active_recommendation');
      }
    } catch {
      // Ignore storage errors
    }
  }, [recommendationResult]);

  useEffect(() => {
    try {
      if (selectedConfig) {
        sessionStorage.setItem('rc_session_selected_config', JSON.stringify(selectedConfig));
      } else {
        sessionStorage.removeItem('rc_session_selected_config');
      }
    } catch {
      // Ignore storage errors
    }
  }, [selectedConfig]);

  // Capacity & date validity check per date (Max 3 confirmed per date, not in the past, <= 365 days)
  const checkDateAvailability = (dateString) => {
    if (!dateString) {
      return {
        confirmedCount: 0,
        isAvailable: true,
        isPast: false,
        isOutOfRange: false,
        remainingSlots: 3,
        status: 'available',
      };
    }

    const { todayStr, maxDateStr } = getLocalDateBounds();
    const isPast = dateString < todayStr;
    const isOutOfRange = dateString > maxDateStr;

    let base;
    if (availabilityMap[dateString]) {
      base = availabilityMap[dateString];
    } else if (backendConnected) {
      base = {
        date: dateString,
        confirmedCount: 0,
        isAvailable: true,
        remainingSlots: 3,
        status: 'available',
      };
    } else {
      const confirmed = bookings.filter(
        (b) => b.event_date === dateString && b.booking_status === 'confirmed'
      );
      const confirmedCount = confirmed.length;
      const isAvailable = confirmedCount < 3;
      const remainingSlots = Math.max(0, 3 - confirmedCount);

      base = {
        date: dateString,
        confirmedCount,
        isAvailable,
        remainingSlots,
        status: !isAvailable ? 'full' : remainingSlots <= 1 ? 'limited' : 'available',
      };
    }

    if (isPast) {
      return {
        ...base,
        isPast: true,
        isOutOfRange: false,
        isAvailable: false,
        status: 'past',
      };
    }

    if (isOutOfRange) {
      return {
        ...base,
        isPast: false,
        isOutOfRange: true,
        isAvailable: false,
        status: 'out_of_range',
      };
    }

    return {
      ...base,
      isPast: false,
      isOutOfRange: false,
    };
  };

  const trackAiClick = useCallback((itemName) => {
    const cleaned = String(itemName || '').trim();
    if (!cleaned) return;
    setAiClickedItems((prev) => {
      const next = [...prev.filter((x) => x.toLowerCase() !== cleaned.toLowerCase()), cleaned].slice(-8);
      try {
        sessionStorage.setItem('rc_ai_clicked_items', JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const clearAiClicks = useCallback(() => {
    setAiClickedItems([]);
    try {
      sessionStorage.removeItem('rc_ai_clicked_items');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Run Recommendation Calculation aligned 100% with Katalog 2027
  const runRecommendation = async (inputParams) => {
    const result = generateCatalog2027Recommendations(inputParams, packages2027, jogloMenus);
    setRecommendationResult(result);
    return result;
  };

  // Customer Hybrid Auth Actions
  const loginCustomer = async (email, password) => {
    try {
      const payload = await loginWithEmail(email, password);
      const user = payload.user;
      setCustomerUser(user);
      setAdminUser(null);
      localStorage.setItem('rc_customer_user', JSON.stringify(user));
      localStorage.removeItem('rc_admin_user');
      await refreshMyBookings();
      return { success: true, user };
    } catch (err) {
      return { success: false, message: getApiErrorMessage(err, 'Email atau kata sandi salah.') };
    }
  };

  const registerCustomer = async ({ name, email, password, phone }) => {
    try {
      const payload = await registerCustomerAccount({ name, email, password, phone });
      const user = payload.user;
      setCustomerUser(user);
      setAdminUser(null);
      localStorage.setItem('rc_customer_user', JSON.stringify(user));
      localStorage.removeItem('rc_admin_user');
      setBookings([]);
      return { success: true, user };
    } catch (err) {
      return { success: false, message: getApiErrorMessage(err, 'Pendaftaran akun gagal.') };
    }
  };

  const logoutCustomer = async () => {
    await logoutAccount();
    setCustomerUser(null);
    setBookings([]);
    localStorage.removeItem('rc_customer_user');
    localStorage.removeItem('rc_bookings');
    showFeedback({
      type: 'success',
      title: 'Berhasil Keluar Akun',
      message: 'Anda telah keluar dari akun. Sampai jumpa kembali!',
    });
  };

  // Create New Booking + Upload DP Payment (Backend API when authenticated)
  const submitBooking = async (bookingData) => {
    if (backendConnected && getAccessToken()) {
      const rawType = bookingData.event_type || 'wedding';
      const backendPayload = {
        event_type: rawType === 'non-wedding' ? 'non_wedding' : rawType,
        event_date: bookingData.event_date,
        event_time: bookingData.event_time || 'Siang (11:00 - 14:00 WIB)',
        location: bookingData.venue_address,
        invitation_quantity: Number(bookingData.invitation_quantity),
        budget: Number(bookingData.budget || bookingData.total_cost),
        configuration_type: bookingData.configuration_type === 'bundle' ? 'bundle' : 'custom',
        bundle_id: bookingData.bundle_id || undefined,
        package_code: bookingData.package_code || undefined,
        package_quantity: bookingData.package_quantity || undefined,
        addons: Array.isArray(bookingData.addons) && bookingData.addons.length > 0 ? bookingData.addons : undefined,
        items: bookingData.configuration_type === 'bundle' || bookingData.package_code || (bookingData.addons && bookingData.addons.length > 0) ? undefined : bookingData.items,
        client_total_amount: Number(bookingData.total_cost),
        notes: bookingData.notes || undefined,
      };

      const created = await createBackendBooking(backendPayload);

      if (Number(bookingData.dp_amount) > 0) {
        const isFullPayment = Number(bookingData.dp_amount) >= Number(bookingData.total_cost);
        await submitBookingPayment(created.id, {
          amount: Number(bookingData.dp_amount),
          payment_type: isFullPayment ? 'full' : 'dp',
          proof_url: bookingData.proof_url,
        });
      }

      let mapped;
      try {
        mapped = await fetchBackendBookingById(created.id);
      } catch {
        mapped = mapBackendBooking({
          ...created,
          payments: [
            {
              amount: bookingData.dp_amount,
              payment_type: 'dp',
              verification_status: 'pending',
              proof_url: bookingData.proof_url,
            },
          ],
        });
      }

      setBookings((prev) => [mapped, ...prev.filter((b) => b.backend_id !== mapped.backend_id)]);
      setSelectedConfig(null);
      setCatalogDraft(null);
      setPreferredDate('');
      refreshCatalogAndAvailability();
      return mapped;
    }

    const now = new Date();
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const id = `RC-${yearMonth}-${String(bookings.length + 1).padStart(3, '0')}`;

    const newBooking = {
      id,
      ...bookingData,
      payment_status: 'pending',
      booking_status: 'pending',
      created_at: now.toISOString(),
    };

    const updated = [newBooking, ...bookings];
    setBookings(updated);
    setSelectedConfig(null);
    setCatalogDraft(null);
    setPreferredDate('');
    return newBooking;
  };

  // Load freshest single booking detail (including payment verification / rejection reasons)
  const loadSingleBookingDetail = useCallback(
    async (idOrCode) => {
      if (!idOrCode || !getAccessToken()) return null;
      try {
        let targetBackendId = /^\d+$/.test(String(idOrCode)) ? Number(idOrCode) : null;

        if (!targetBackendId) {
          const myList = await fetchMyBackendBookings();
          setBookings(myList);
          const found = myList.find(
            (b) => String(b.id) === String(idOrCode) || String(b.backend_id) === String(idOrCode)
          );
          targetBackendId = found?.backend_id || null;
        }

        if (!targetBackendId) return null;

        const fresh = await fetchBackendBookingById(targetBackendId);
        setBookings((prev) => {
          const exists = prev.some((b) => String(b.id) === String(fresh.id));
          if (!exists) return [fresh, ...prev];
          return prev.map((b) => (String(b.id) === String(fresh.id) ? fresh : b));
        });
        return fresh;
      } catch {
        return null;
      }
    },
    []
  );

  // Customer follow-up payment submission (re-upload rejected DP or upload H-7 settlement)
  const submitFollowUpPayment = async (bookingBackendId, { amount, paymentType = 'dp', proofUrl }) => {
    await submitBookingPayment(bookingBackendId, {
      amount: Number(amount),
      payment_type: paymentType,
      proof_url: proofUrl,
    });
    const fresh = await fetchBackendBookingById(bookingBackendId);
    setBookings((prev) =>
      prev.map((b) => (b.backend_id === bookingBackendId || String(b.id) === String(fresh.id) ? fresh : b))
    );
    return fresh;
  };

  // --- Admin Auth Methods (strictly authenticated against backend /api/auth/login) ---
  const loginAdmin = async (email, password) => {
    try {
      const payload = await loginWithEmail(email, password);
      if (payload?.user?.role !== 'admin') {
        await logoutAccount();
        return { success: false, message: 'Akses ditolak: akun ini bukan akun Admin.' };
      }
      setAdminUser(payload.user);
      setCustomerUser(null);
      localStorage.setItem('rc_admin_user', JSON.stringify(payload.user));
      localStorage.removeItem('rc_customer_user');
      await refreshAdminData();
      return { success: true, user: payload.user };
    } catch (err) {
      return {
        success: false,
        message: getApiErrorMessage(err, 'Kombinasi email atau kata sandi admin tidak tepat.'),
      };
    }
  };

  const logoutAdmin = async () => {
    await logoutAccount();
    setAdminUser(null);
    setAdminBookings([]);
    localStorage.removeItem('rc_admin_user');
    showFeedback({
      type: 'success',
      title: 'Berhasil Keluar',
      message: 'Anda telah keluar dari akun admin.',
    });
  };

  // --- Admin Backend Actions ---
  const adminChangeBookingStatus = async (bookingBackendId, newStatus) => {
    await updateAdminBookingStatus(bookingBackendId, newStatus);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminHandlePaymentVerification = async (paymentId, verification_status, rejection_reason = null) => {
    await verifyAdminPayment(paymentId, { verification_status, rejection_reason });
    await refreshAdminData();
  };

  const adminConfirmBookingWithPayments = async (booking) => {
    // 1. Lock date quota & confirm booking first (throws 409 DATE_FULLY_BOOKED if date already has 3 confirmed)
    await updateAdminBookingStatus(booking.backend_id, 'confirmed');
    // 2. Verify any pending payments attached to this booking
    const pendingPayments = (booking.payments || []).filter(
      (p) => p.verification_status === 'pending'
    );
    for (const p of pendingPayments) {
      await verifyAdminPayment(p.id, { verification_status: 'verified' });
    }
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddService = async (payload) => {
    await createAdminService(payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminEditService = async (id, payload) => {
    await updateAdminService(id, payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminRemoveService = async (id) => {
    await deleteAdminService(id);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddMenu = async (payload) => {
    await createAdminMenu(payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminEditMenu = async (id, payload) => {
    await updateAdminMenu(id, payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminRemoveMenu = async (id) => {
    await deleteAdminMenu(id);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddBundle = async (payload) => {
    await createAdminBundle(payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminEditBundle = async (id, payload) => {
    await updateAdminBundle(id, payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminRemoveBundle = async (id) => {
    await deleteAdminBundle(id);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddRule = async (payload) => {
    await createAdminRule(payload);
    await refreshAdminData();
  };

  const adminEditRule = async (id, payload) => {
    await updateAdminRule(id, payload);
    await refreshAdminData();
  };

  const adminRemoveRule = async (id) => {
    await deleteAdminRule(id);
    await refreshAdminData();
  };

  return (
    <CateringContext.Provider
      value={{
        services,
        jogloMenus,
        bundles,
        packages2027,
        snackBox2027,
        aiClickedItems,
        trackAiClick,
        clearAiClicks,
        bookings,
        recommendationResult,
        selectedConfig,
        preferredDate,
        catalogDraft,
        customerUser,
        adminUser,
        catalogLoading,
        backendConnected,
        faqs: INITIAL_FAQS,
        testimonials: INITIAL_TESTIMONIALS,
        setSelectedConfig,
        setPreferredDate,
        setCatalogDraft,
        checkDateAvailability,
        runRecommendation,
        submitBooking,
        loadSingleBookingDetail,
        submitFollowUpPayment,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        refreshMyBookings,
        refreshCatalogAndAvailability,
        // Admin Auth & Data
        loginAdmin,
        logoutAdmin,
        adminLoading,
        adminDashboardStats,
        adminBookings,
        adminServices,
        adminMenus,
        adminBundles,
        adminRules,
        refreshAdminData,
        adminChangeBookingStatus,
        adminHandlePaymentVerification,
        adminConfirmBookingWithPayments,
        adminAddService,
        adminEditService,
        adminRemoveService,
        adminAddMenu,
        adminEditMenu,
        adminRemoveMenu,
        adminAddBundle,
        adminEditBundle,
        adminRemoveBundle,
        adminAddRule,
        adminEditRule,
        adminRemoveRule,
        showFeedback,
        confirmAction,
      }}
    >
      {children}
      <FeedbackModal
        open={feedbackModal.open}
        type={feedbackModal.type}
        title={feedbackModal.title}
        message={feedbackModal.message}
        confirmLabel={feedbackModal.confirmLabel}
        onClose={handleCloseFeedback}
      />
      <ConfirmModal
        open={Boolean(confirmState.open)}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        cancelLabel={confirmState.cancelLabel}
        tone={confirmState.tone}
        inputLabel={confirmState.inputLabel}
        inputDefault={confirmState.inputDefault}
        inputRequired={confirmState.inputRequired}
        onResolve={resolveConfirm}
      />
    </CateringContext.Provider>
  );
}

export function useCatering() {
  const context = useContext(CateringContext);
  if (!context) {
    throw new Error('useCatering must be used within a CateringProvider');
  }
  return context;
}

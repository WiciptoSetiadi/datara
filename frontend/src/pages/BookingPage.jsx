import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Upload,
  CreditCard,
  Calendar,
  Info,
  UserCheck,
  LogIn,
  UserPlus,
  LogOut,
  Eye,
  EyeOff,
  X,
  Lock,
  MapPin,
  Phone,
  Mail,
  Clock,
  Sparkles,
  Package,
} from 'lucide-react';
import { useCatering, getLocalDateBounds } from '../context/CateringContext';
import { getApiErrorMessage } from '../services/api';
import { compressImageFile } from '../services/cateringApi';
import BookingStepper from '../components/common/BookingStepper';
import NumericInput from '../components/common/NumericInput';
import { getBrochureBonus } from '../services/catalog2027Helper';

export default function BookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dateFromQuery = searchParams.get('date');

  const {
    selectedConfig,
    preferredDate,
    setPreferredDate,
    checkDateAvailability,
    submitBooking,
    customerUser,
    backendConnected,
    loginCustomer,
    registerCustomer,
    logoutCustomer,
    showFeedback,
  } = useCatering();

  const { todayStr, maxDateStr } = getLocalDateBounds();

  const EVENT_TIME_OPTIONS = [
    'Pagi (09:00 - 12:00 WIB)',
    'Siang (11:00 - 14:00 WIB)',
    'Sore (15:00 - 18:00 WIB)',
    'Malam (18:30 - 21:30 WIB)',
  ];

  // Offline-only guest identity states (used only when backend is disconnected)
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');

  // Event & payment states
  const [editedDate, setEditedDate] = useState(null);
  const eventDate = editedDate !== null ? editedDate : dateFromQuery || preferredDate || '';
  const [eventTime, setEventTime] = useState('Siang (11:00 - 14:00 WIB)');
  const [venueAddress, setVenueAddress] = useState('');
  const config = selectedConfig;
  const totalCost = config?.total_cost || 0;
  const minDpRequired =
    totalCost > 0 && totalCost < 1000000
      ? Math.min(totalCost, Math.max(50000, Math.ceil(totalCost * 0.5)))
      : 1000000;

  const [dpAmount, setDpAmount] = useState(() =>
    totalCost > 0 && totalCost < 1000000 ? minDpRequired : 1000000
  );
  const [dpEdited, setDpEdited] = useState(false);
  const [paymentProofName, setPaymentProofName] = useState('');
  const [paymentProofDataUrl, setPaymentProofDataUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Account authentication states (Step 1 when connected to backend)
  const [authMode, setAuthMode] = useState('register'); // 'register' | 'login'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [showAuthPassword, setShowAuthPassword] = useState(false);

  const effectiveDpValue = dpEdited
    ? dpAmount
    : totalCost > 0 && totalCost < 1000000
      ? minDpRequired
      : dpAmount;
  const dpNumber = Number(effectiveDpValue) || 0;
  const remainingPayment = Math.max(0, totalCost - dpNumber);
  const brochureBonus = getBrochureBonus(totalCost, Boolean(config?.is_bundle));

  // Date availability validation
  const availability = checkDateAvailability(eventDate);

  // Require login/register first when connected to backend
  const requiresAuthFirst = backendConnected && !customerUser;

  // Guard: Prevent accidental checkout with a guessed/hardcoded package when user hasn't chosen any package yet
  if (!config) {
    const handlePickPackageFirst = (targetPath) => {
      if (dateFromQuery) {
        setPreferredDate(dateFromQuery);
      }
      navigate(targetPath);
    };

    return (
      <div className="py-16 bg-surface-container-low min-h-screen">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <div className="bg-white border border-slate-border rounded-2xl shadow-sm p-8 sm:p-10 space-y-5">
            <div className="w-14 h-14 mx-auto rounded-full bg-surface-container text-primary flex items-center justify-center">
              <Package className="w-7 h-7 text-gold-dark" />
            </div>
            <div className="space-y-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                Paket Katering Belum Dipilih
              </h1>
              <p className="text-xs sm:text-sm text-slate-muted leading-relaxed max-w-lg mx-auto">
                Untuk menghindari kesalahan perhitungan porsi dan total tagihan, silakan pilih konfigurasi paket katering sesuai jumlah undangan Anda terlebih dahulu sebelum mengisi form pembayaran DP.
                {(dateFromQuery || preferredDate) && (
                  <>
                    {' '}Tanggal rencana Anda (<strong className="text-primary font-sans tabular-nums">{dateFromQuery || preferredDate}</strong>) tetap kami simpan otomatis.
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handlePickPackageFirst('/recommendation')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-6 py-3 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-gold-accent" />
                <span>Simulasi &amp; Rekomendasi Budget</span>
              </button>
              <button
                type="button"
                onClick={() => handlePickPackageFirst('/wedding-package')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-surface-container hover:bg-surface-container-high border border-slate-border text-primary text-sm font-semibold px-6 py-3 rounded-lg transition-colors cursor-pointer"
              >
                <span>Lihat Wedding Package</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleHybridAuth = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (authMode === 'register') {
      if (!authName.trim() || authName.trim().length < 2) {
        const msg = 'Silakan isi nama lengkap minimal 2 karakter untuk mendaftar akun.';
        setAuthError(msg);
        showFeedback({ type: 'error', title: 'Nama Belum Lengkap', message: msg });
        return;
      }
      if (!authPhone.trim() || authPhone.trim().length < 9) {
        const msg = 'Silakan masukkan nomor WhatsApp aktif yang valid (minimal 9 digit).';
        setAuthError(msg);
        showFeedback({ type: 'error', title: 'Nomor WhatsApp Tidak Valid', message: msg });
        return;
      }
    }

    if (!authEmail.trim() || !/^\S+@\S+\.\S+$/.test(authEmail.trim())) {
      const msg = 'Silakan masukkan alamat email yang valid (contoh: nama@email.com).';
      setAuthError(msg);
      showFeedback({ type: 'error', title: 'Format Email Tidak Valid', message: msg });
      return;
    }

    if (!authPassword || authPassword.length < 6) {
      const msg = 'Kata sandi minimal harus terdiri dari 6 karakter.';
      setAuthError(msg);
      showFeedback({ type: 'error', title: 'Kata Sandi Terlalu Pendek', message: msg });
      return;
    }

    setAuthLoading(true);
    try {
      const res =
        authMode === 'login'
          ? await loginCustomer(authEmail.trim(), authPassword)
          : await registerCustomer({
              name: authName.trim(),
              email: authEmail.trim(),
              password: authPassword,
              phone: authPhone.trim(),
            });
      if (!res.success) {
        setAuthError(res.message);
        showFeedback({
          type: 'error',
          title: authMode === 'login' ? 'Gagal Masuk Akun' : 'Pendaftaran Akun Gagal',
          message: res.message,
        });
      } else {
        setError('');
        showFeedback({
          type: 'success',
          title: authMode === 'login' ? 'Berhasil Masuk Akun' : 'Akun Berhasil Didaftarkan',
          message: `Selamat datang, ${res.user?.name || 'Pelanggan'}! Identitas akun Anda sudah terhubung. Silakan lengkapi lokasi acara dan bukti DP di bawah.`,
        });
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      const msg = 'Silakan unggah bukti transfer berupa file gambar (JPG, PNG, atau WEBP).';
      setError(msg);
      showFeedback({ type: 'error', title: 'Format File Tidak Didukung', message: msg });
      return;
    }
    try {
      const compressed = await compressImageFile(file, 800, 0.8);
      setPaymentProofName(file.name);
      setPaymentProofDataUrl(compressed);
      setError('');
    } catch (err) {
      const msg = err.message || 'Gagal memproses gambar bukti transfer.';
      setError(msg);
      showFeedback({ type: 'error', title: 'Gagal Memproses Gambar', message: msg });
    }
  };

  const failValidation = (title, msg) => {
    setError(msg);
    showFeedback({ type: 'error', title, message: msg });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (backendConnected && !customerUser) {
      failValidation(
        'Akun Pemesan Belum Terhubung',
        'Silakan daftar akun singkat atau masuk akun terlebih dahulu agar pesanan Anda tercatat resmi.'
      );
      return;
    }

    // Only validate manual guest fields in offline fallback mode
    if (!backendConnected) {
      if (!guestName.trim() || guestName.trim().length < 2) {
        failValidation('Nama Pemesan Belum Lengkap', 'Silakan isi nama lengkap pemesan atau nama pengantin.');
        return;
      }
      if (!guestPhone.trim() || guestPhone.trim().length < 9) {
        failValidation('Nomor WhatsApp Tidak Valid', 'Silakan masukkan nomor telepon / WhatsApp aktif yang valid (minimal 9 digit).');
        return;
      }
      if (guestEmail.trim() && !/^\S+@\S+\.\S+$/.test(guestEmail.trim())) {
        failValidation(
          'Format Email Tidak Valid',
          'Alamat email notifikasi tidak valid. Kosongkan kolom email atau isi dengan format seperti nama@contoh.com.'
        );
        return;
      }
    }

    if (!eventDate) {
      failValidation('Tanggal Acara Belum Dipilih', 'Silakan pilih tanggal rencana acara resepsi Anda terlebih dahulu.');
      return;
    }

    if (availability.isPast) {
      failValidation(
        'Tanggal Acara Sudah Terlewat',
        'Tidak dapat melakukan pemesanan untuk tanggal yang sudah lewat. Silakan pilih tanggal mulai hari ini.'
      );
      return;
    }

    if (availability.isOutOfRange) {
      failValidation(
        'Tanggal Melebihi Batas Jadwal',
        'Pemesanan jadwal katering hanya dibuka maksimal hingga 1 tahun (365 hari) ke depan.'
      );
      return;
    }

    if (!availability.isAvailable) {
      failValidation(
        'Kuota Tanggal Penuh (3/3)',
        'Mohon maaf, kuota booking pada tanggal tersebut sudah penuh (3/3 kuota terkonfirmasi). Silakan pilih tanggal lain pada kalender.'
      );
      return;
    }

    if (!venueAddress.trim() || venueAddress.trim().length < 5) {
      failValidation(
        'Alamat Lokasi Belum Lengkap',
        'Mohon cantumkan nama gedung atau alamat lengkap lokasi acara minimal 5 karakter.'
      );
      return;
    }

    if (!dpNumber || dpNumber < minDpRequired) {
      failValidation(
        'Nominal DP Kurang dari Batas Minimal',
        totalCost < 1000000
          ? `Untuk pesanan di bawah Rp1.000.000, minimal DP adalah 50% (Rp${minDpRequired.toLocaleString('id-ID')}) atau bayar lunas.`
          : 'Down Payment (DP) untuk pengajuan kunci tanggal minimal adalah Rp1.000.000.'
      );
      return;
    }

    if (dpNumber > totalCost) {
      failValidation(
        'Nominal DP Melebihi Total Tagihan',
        `Nominal DP tidak boleh melebihi total biaya keseluruhan (Rp${totalCost.toLocaleString('id-ID')}).`
      );
      return;
    }

    if (!paymentProofDataUrl) {
      failValidation(
        'Bukti Transfer DP Belum Diunggah',
        'Silakan unggah foto bukti transfer DP terlebih dahulu agar admin dapat memverifikasi pembayaran Anda.'
      );
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const resolvedName = backendConnected ? customerUser?.name || '' : guestName.trim();
      const resolvedPhone = backendConnected ? customerUser?.phone || '' : guestPhone.trim();
      const resolvedEmail = backendConnected ? customerUser?.email || '' : guestEmail.trim();

      const newBooking = await submitBooking({
        customer_name: resolvedName,
        customer_phone: resolvedPhone,
        customer_email: resolvedEmail,
        event_type: config.event_summary?.event_type || 'wedding',
        event_date: eventDate,
        event_time: eventTime,
        venue_address: venueAddress.trim(),
        invitation_quantity: config.event_summary?.invitation_quantity || 200,
        estimated_attendees: config.portions || 320,
        budget: config.event_summary?.budget || totalCost,
        configuration_type: config.configuration_type || (config.is_bundle ? 'bundle' : 'custom'),
        bundle_id: config.bundle_id || undefined,
        package_code: config.package_code || undefined,
        package_quantity: config.package_quantity || undefined,
        addons: config.addons || undefined,
        items: config.items || [{ menu_id: 2, slot_index: 1 }],
        selected_service_name: config.title,
        selected_menus: config.components?.map((c) => c.name) || [config.title],
        total_cost: totalCost,
        dp_amount: dpNumber,
        proof_url: paymentProofDataUrl,
        notes,
      });

      navigate(`/booking/${newBooking.id}`);
      showFeedback({
        type: 'success',
        title: 'Pengajuan Booking Berhasil!',
        message: `Pesanan Anda dengan kode #${newBooking.id} berhasil tercatat dan kini menunggu verifikasi DP oleh tim Admin Reza Catering.`,
        confirmLabel: 'Lihat Bukti Reservasi',
      });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Gagal mengirim pengajuan booking.');
      setError(msg);
      showFeedback({
        type: 'error',
        title: 'Pengajuan Booking Gagal',
        message: msg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 sm:py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <BookingStepper currentStep={5} />

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
            Pengajuan Booking &amp; Kunci Kuota Tanggal
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted max-w-xl mx-auto">
            Lengkapi identitas akun pemesan, lokasi resepsi, dan bukti pembayaran {totalCost < 1000000 ? `DP minimal Rp${minDpRequired.toLocaleString('id-ID')} (50%) atau lunas` : 'DP (minimal Rp1.000.000)'}. Status pemesanan akan <em>Menunggu Konfirmasi Admin</em> hingga bukti pembayaran diverifikasi.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: PROGRESSIVE CHECKOUT (Col 7) */}
          <div className="lg:col-span-7 space-y-6">
            {requiresAuthFirst ? (
              <>
                {/* STEP 1: ACCOUNT AUTHENTICATION CARD */}
                <div className="bg-white border-2 border-gold-dark/40 rounded-xl shadow-sm overflow-hidden">
                  <div className="p-6 sm:p-8 pb-4 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">
                      Langkah 1 dari 2 — Identitas Akun Pemesan
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">
                      {authMode === 'register'
                        ? 'Daftar Akun Pemesan'
                        : 'Masuk ke Akun Pemesan'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-muted">
                      Data nama, WhatsApp, dan email dari akun Anda otomatis dipakai sebagai identitas resmi pemesan dan pelacakan kode booking, sehingga Anda cukup mengisinya satu kali.
                    </p>
                  </div>

                  {/* Auth Mode Tabs */}
                  <div className="grid grid-cols-2 border-y border-slate-border bg-surface-container-low">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setAuthError('');
                      }}
                      className={`py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        authMode === 'register'
                          ? 'bg-white text-primary border-b-2 border-gold-accent'
                          : 'text-slate-muted hover:text-primary'
                      }`}
                    >
                      <UserPlus className="w-4 h-4 text-gold-dark shrink-0" />
                      <span>Daftar Akun Baru</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setAuthError('');
                      }}
                      className={`py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        authMode === 'login'
                          ? 'bg-white text-primary border-b-2 border-gold-accent'
                          : 'text-slate-muted hover:text-primary'
                      }`}
                    >
                      <LogIn className="w-4 h-4 text-gold-dark shrink-0" />
                      <span>Sudah Punya Akun</span>
                    </button>
                  </div>

                  <form noValidate onSubmit={handleHybridAuth} className="p-6 sm:p-8 space-y-4">
                    {authError && (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {authMode === 'register' && (
                        <>
                          <div className="sm:col-span-2 space-y-1">
                            <label className="text-xs font-bold text-primary uppercase">
                              Nama Lengkap Pemesan *
                            </label>
                            <input
                              type="text"
                              required
                              value={authName}
                              onChange={(e) => setAuthName(e.target.value)}
                              placeholder="Contoh: Budi Santoso"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-bold text-primary uppercase">
                              Nomor WhatsApp Aktif *
                            </label>
                            <input
                              type="tel"
                              required
                              value={authPhone}
                              onChange={(e) => setAuthPhone(e.target.value)}
                              placeholder="081234567890"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary font-sans tabular-nums"
                            />
                          </div>
                        </>
                      )}

                      <div className={authMode === 'login' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}>
                        <label className="text-xs font-bold text-primary uppercase">
                          Alamat Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          placeholder="nama@email.com"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-primary uppercase">
                            Kata Sandi *
                          </label>
                          {authMode === 'login' && (
                            <button
                              type="button"
                              onClick={() =>
                                showFeedback({
                                  type: 'success',
                                  title: 'Bantuan Lupa Kata Sandi',
                                  confirmLabel: 'Mengerti',
                                  message:
                                    'Jika Anda lupa kata sandi akun lama, silakan hubungi Admin Reza Catering di WhatsApp 0821-2580-081 dengan menyebutkan email terdaftar untuk dibantu reset kata sandi.',
                                })
                              }
                              className="text-[11px] font-semibold text-gold-dark hover:underline cursor-pointer"
                            >
                              Lupa Kata Sandi?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            type={showAuthPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAuthPassword((prev) => !prev)}
                            aria-label={showAuthPassword ? 'Sembunyikan password' : 'Lihat password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-primary transition-colors cursor-pointer"
                          >
                            {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3.5 px-5 rounded-lg bg-primary hover:bg-navy-dark text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span>
                        {authLoading
                          ? 'Memverifikasi Akun...'
                          : authMode === 'login'
                            ? 'Masuk & Lanjut Isi Detail Acara'
                            : 'Daftar Akun & Lanjut Isi Detail Acara'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                {/* STEP 2 LOCKED PREVIEW INDICATOR */}
                <div className="bg-white/75 border border-dashed border-slate-300 rounded-xl p-5 flex items-start gap-3.5 text-slate-muted">
                  <div className="p-2.5 rounded-lg bg-surface-container text-primary shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="font-serif text-base font-bold text-primary">
                      Langkah 2 dari 2 — Detail Lokasi Acara &amp; Bukti Transfer DP
                    </p>
                    <p className="leading-relaxed">
                      Formulir tanggal acara{eventDate ? ` (${eventDate})` : ''}, alamat gedung resepsi, dan unggah bukti pembayaran DP akan langsung terbuka setelah akun Anda terhubung di atas.
                    </p>
                  </div>
                </div>
              </>
            ) : (
              /* STEP 2: EVENT DETAILS & DP PAYMENT FORM */
              <form
                noValidate
                onSubmit={handleSubmit}
                className="bg-white border border-slate-border rounded-xl shadow-sm p-6 sm:p-8 space-y-6"
              >
                {error && (
                  <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-sm">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Perhatian</p>
                      <p>{error}</p>
                    </div>
                  </div>
                )}

                {/* READ-ONLY ACCOUNT IDENTITY SUMMARY (WHEN CONNECTED TO BACKEND) */}
                {backendConnected && customerUser ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/70 pb-3">
                      <div className="flex items-center gap-2 text-emerald-950">
                        <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                        <span className="font-serif text-base font-bold">
                          Identitas Pemesan Terdaftar
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={logoutCustomer}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-rose-700 transition-colors cursor-pointer self-start sm:self-auto"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Ganti Akun</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-slate-muted block">Nama Pemesan</span>
                        <strong className="text-primary text-sm">{customerUser.name}</strong>
                      </div>
                      <div>
                        <span className="text-slate-muted inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          <span>No. WhatsApp</span>
                        </span>
                        <strong className="text-primary text-sm block font-sans tabular-nums">
                          {customerUser.phone || '-'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-muted inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          <span>Email Akun</span>
                        </span>
                        <strong className="text-primary text-sm block truncate">
                          {customerUser.email}
                        </strong>
                      </div>
                    </div>

                    <p className="text-[11px] text-emerald-900/80">
                      * Nomor WhatsApp akun di atas digunakan untuk konfirmasi admin dan pelacakan status pesanan. Jika memesan untuk mempelai/PIC lain, cantumkan pada kolom catatan di bawah.
                    </p>
                  </div>
                ) : (
                  /* OFFLINE FALLBACK GUEST INPUTS */
                  <div className="space-y-4">
                    <h3 className="font-serif text-xl font-bold text-primary border-b border-slate-border pb-3 flex items-center gap-2">
                      <UserCheck className="w-5 h-5 text-gold-dark" />
                      <span>Data Pemesan</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-xs font-bold text-primary uppercase">
                          Nama Lengkap Pemesan / Pengantin *
                        </label>
                        <input
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Contoh: Budi Santoso & Clarissa"
                          className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-primary uppercase">
                          Nomor WhatsApp Aktif *
                        </label>
                        <input
                          type="tel"
                          required
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="081234567890"
                          className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none font-sans tabular-nums"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-primary uppercase">
                          Email Notifikasi
                        </label>
                        <input
                          type="email"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="budi@gmail.com"
                          className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* EVENT SCHEDULE & VENUE SECTION */}
                <div className="space-y-4">
                  <h3 className="font-serif text-xl font-bold text-primary border-b border-slate-border pb-3 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-gold-dark" />
                    <span>Jadwal &amp; Lokasi Resepsi</span>
                  </h3>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-primary uppercase">
                          Tanggal Acara Resepsi *
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="date"
                            required
                            min={todayStr}
                            max={maxDateStr}
                            value={eventDate}
                            onChange={(e) => setEditedDate(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none font-semibold text-primary font-sans tabular-nums"
                          />
                          <Link
                            to="/calendar"
                            state={{ fromFlow: true }}
                            className="shrink-0 px-3 py-2 bg-surface-container hover:bg-surface-container-high rounded text-xs font-medium text-primary flex items-center gap-1"
                          >
                            <Calendar className="w-4 h-4" />
                            <span>Kalender</span>
                          </Link>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-primary uppercase">
                          Waktu / Sesi Acara *
                        </label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={eventTime}
                            onChange={(e) => setEventTime(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 rounded border border-slate-border text-sm font-semibold text-primary focus:border-primary outline-none bg-white cursor-pointer"
                          >
                            {EVENT_TIME_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {eventDate && (
                      <p
                        className={`text-xs -mt-2 ${
                          availability.isAvailable ? 'text-emerald-700' : 'text-rose-600 font-bold'
                        }`}
                      >
                        {availability.isPast
                          ? 'Tanggal sudah terlewat — tidak dapat dipesan'
                          : availability.isOutOfRange
                            ? 'Tanggal melebihi batas jadwal 1 tahun ke depan'
                            : `Status kuota tanggal: ${availability.confirmedCount} / 3 Terisi (${
                                availability.isAvailable ? 'Tersedia' : 'PENUH - TIDAK DAPAT DIPESAN'
                              })`}
                      </p>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-primary uppercase">
                        Alamat Gedung / Lokasi Resepsi *
                      </label>
                      <textarea
                        rows="2"
                        required
                        value={venueAddress}
                        onChange={(e) => setVenueAddress(e.target.value)}
                        placeholder="Contoh: Gedung Barunawati Lt. 2, Jl. Perak Barat No. 173, Surabaya"
                        className="w-full px-3.5 py-2 rounded border border-slate-border text-sm focus:border-primary outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* PAYMENT & DP SECTION */}
                <div className="pt-4 border-t border-slate-border space-y-4">
                  <h3 className="font-serif text-xl font-bold text-primary flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-gold-dark" />
                    <span>Skema Down Payment (DP) Resmi</span>
                  </h3>

                  <div className="p-4 rounded-lg bg-surface-container text-xs text-slate-muted space-y-2 border border-gold-dark/30">
                    <p className="font-semibold text-primary">Rekening Resmi Reza Catering (Kunci Tanggal):</p>
                    <div className="p-3 bg-white rounded border border-slate-border font-mono text-sm space-y-1">
                      <div className="flex justify-between">
                        <span>Bank BCA:</span>
                        <strong className="text-primary font-bold">018-999-2345</strong>
                      </div>
                      <div className="flex justify-between text-xs text-slate-muted font-sans">
                        <span>Atas Nama:</span>
                        <span>CV REZA BOGA PERKASA</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {totalCost < 1000000
                        ? `* Pesanan di bawah Rp1.000.000: minimal DP 50% (Rp${minDpRequired.toLocaleString('id-ID')}) atau langsung bayar penuh.`
                        : '* Minimum DP adalah Rp1.000.000. Sisa pelunasan dapat diselesaikan H-7 sebelum hari acara.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-primary uppercase">
                        Nominal DP yang Ditransfer *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-bold text-primary">Rp</span>
                        <NumericInput
                          thousands
                          maxLength={14}
                          required
                          value={effectiveDpValue}
                          onChange={(val) => {
                            setDpEdited(true);
                            setDpAmount(val);
                          }}
                          className="w-full pl-9 pr-3 py-2 rounded border border-slate-border text-sm font-bold text-primary focus:border-primary outline-none font-sans tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-primary uppercase">
                        Upload Foto Bukti Transfer DP *
                      </label>
                      <label className="border border-dashed border-slate-border hover:border-primary rounded p-2 flex items-center justify-center gap-2 cursor-pointer bg-surface-container-low text-xs text-slate-muted hover:text-primary transition-colors">
                        <Upload className="w-4 h-4 text-gold-dark shrink-0" />
                        <span className="truncate">{paymentProofName || 'Pilih Foto Bukti Transfer'}</span>
                        <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                      </label>
                      {paymentProofDataUrl && (
                        <div className="flex items-center gap-2.5 pt-1">
                          <img
                            src={paymentProofDataUrl}
                            alt="Preview Bukti Transfer"
                            className="w-14 h-14 object-cover rounded border border-slate-border bg-white shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-semibold text-emerald-700 truncate">
                              Foto bukti siap dikirim
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentProofName('');
                                setPaymentProofDataUrl('');
                              }}
                              className="inline-flex items-center gap-1 text-[11px] text-rose-700 hover:underline cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                              <span>Hapus foto</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-primary uppercase">
                      Catatan Tambahan untuk Tim Operasional
                    </label>
                    <textarea
                      rows="2"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Misal: Nama mempelai Budi & Clarissa, kontak PIC keluarga di lokasi, atau penataan prasmanan indoor..."
                      className="w-full px-3 py-2 rounded border border-slate-border text-xs focus:border-primary outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 px-6 rounded-lg font-semibold text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer bg-primary hover:bg-navy-dark text-white disabled:opacity-60"
                >
                  <ShieldCheck className="w-5 h-5 text-gold-accent" />
                  <span>{isSubmitting ? 'Mengirim Pengajuan Booking...' : 'Kirim Pengajuan Booking Resmi'}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            )}
          </div>

          {/* RIGHT COLUMN: STICKY BOOKING SUMMARY (Col 5) */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
            <div className="bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-border pb-3">
                <h3 className="font-serif text-xl font-bold text-primary">
                  Ringkasan Pemesanan
                </h3>
                <Link
                  to="/recommendation"
                  className="text-xs font-semibold text-primary hover:text-gold-dark underline"
                >
                  Ubah Paket
                </Link>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-muted block">Paket / Konfigurasi:</span>
                  <span className="font-serif text-base font-bold text-primary">
                    {config.title}
                  </span>
                </div>

                <div className="p-3 bg-surface-container rounded space-y-2">
                  {eventDate && (
                    <div className="flex justify-between">
                      <span className="text-slate-muted">Tanggal Acara:</span>
                      <span className="font-bold text-primary font-sans tabular-nums">{eventDate}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Sesi Acara:</span>
                    <span className="font-bold text-primary font-sans">{eventTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Jenis Resepsi:</span>
                    <span className="font-bold text-primary uppercase">
                      {config.event_summary?.event_type === 'wedding' ? 'Pernikahan' : 'Non-Pernikahan'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Jumlah Undangan:</span>
                    <span className="font-bold text-primary font-sans tabular-nums">
                      {config.event_summary?.invitation_quantity || 200} Undangan
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Porsi Terhitung:</span>
                    <span className="font-bold text-emerald-800 font-sans tabular-nums">
                      {config.portions} Porsi Tamu
                    </span>
                  </div>
                </div>

                {/* Subtotal & DP Breakdown */}
                <div className="pt-2 border-t border-slate-border space-y-2 font-sans tabular-nums">
                  <div className="flex justify-between text-slate-muted text-xs">
                    <span>Total Tagihan:</span>
                    <span className="font-bold text-primary text-sm">
                      Rp{totalCost.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-800 text-xs">
                    <span>Rencana DP:</span>
                    <span className="font-bold">
                      - Rp{dpNumber.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between text-primary text-sm pt-2 border-t border-dashed border-slate-200">
                    <span className="font-bold font-sans">Sisa Pelunasan (H-7):</span>
                    <span className="font-extrabold text-base">
                      Rp{remainingPayment.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>

              {brochureBonus && (
                <div className="p-3 rounded-lg bg-amber-50 border border-gold-dark/40 text-xs text-primary">
                  <p className="font-bold">Bonus Transaksi {brochureBonus.tier}:</p>
                  <p className="text-on-surface-variant mt-0.5">
                    Gratis <strong>{brochureBonus.reward}</strong>
                  </p>
                </div>
              )}

              <div className="p-3 rounded bg-amber-50 border border-gold-dark/20 text-xs text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                <span>
                  Admin akan memverifikasi bukti bayar dan menghubungi Anda via WhatsApp untuk konfirmasi kunci kuota tanggal.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Search,
  Calendar,
  ArrowRight,
  Sparkles,
  MapPin,
  FileSearch,
  AlertCircle,
  X,
  LogIn,
  LogOut,
  UserCheck,
  Copy,
  Check,
  Eye,
  EyeOff,
  Phone,
} from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { getApiErrorMessage } from '../services/api';
import { trackPublicBooking } from '../services/cateringApi';
import StatusBadge from '../components/common/StatusBadge';

export default function MyBookingsPage() {
  const { bookings, customerUser, backendConnected, loginCustomer, logoutCustomer, showFeedback } = useCatering();
  const [guestTab, setGuestTab] = useState('track'); // 'track' | 'login'
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingPhone, setTrackingPhone] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingResult, setTrackingResult] = useState(null); // { searched: string, booking: object | null, errorMsg?: string }
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const showGuestPortal = !customerUser;

  const handleCustomerLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPassword) {
      const msg = 'Silakan isi alamat email dan kata sandi akun Anda.';
      setLoginError(msg);
      showFeedback({ type: 'error', title: 'Data Login Belum Lengkap', message: msg });
      return;
    }
    setLoginLoading(true);
    try {
      const res = await loginCustomer(loginEmail.trim(), loginPassword);
      if (!res.success) {
        setLoginError(res.message);
        showFeedback({ type: 'error', title: 'Gagal Masuk Akun', message: res.message });
      } else {
        showFeedback({
          type: 'success',
          title: 'Berhasil Masuk Akun',
          message: `Selamat datang kembali, ${res.user?.name || 'Pelanggan'}! Riwayat pesanan Anda telah dimuat.`,
        });
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleCopyBookingId = async (bookingId) => {
    const text = String(bookingId);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedId(text);
      setTimeout(() => {
        setCopiedId((prev) => (prev === text ? null : prev));
      }, 2000);
    } catch {
      showFeedback({
        type: 'error',
        title: 'Gagal Menyalin',
        message: 'ID reservasi tidak dapat disalin otomatis. Silakan blok dan salin teks ID secara manual.',
      });
    }
  };

  const handleTrackBooking = async (e) => {
    e.preventDefault();
    const cleanedCode = trackingCode.trim().replace(/^#/, '');
    const cleanedPhone = trackingPhone.trim();
    if (!cleanedCode) {
      showFeedback({
        type: 'error',
        title: 'Kode Booking Kosong',
        message: 'Silakan masukkan kode booking atau kode invoice Anda terlebih dahulu.',
      });
      return;
    }

    if (backendConnected) {
      if (!cleanedPhone) {
        const msg = 'Silakan masukkan nomor WhatsApp / telepon yang terdaftar pada pesanan tersebut.';
        setTrackingResult({
          searched: cleanedCode,
          booking: null,
          errorMsg: msg,
        });
        showFeedback({ type: 'error', title: 'Nomor WhatsApp Belum Diisi', message: msg });
        return;
      }

      setTrackingLoading(true);
      try {
        const tracked = await trackPublicBooking({
          code: cleanedCode,
          phone: cleanedPhone,
        });
        try {
          sessionStorage.setItem('rc_last_tracked_booking', JSON.stringify(tracked));
        } catch {
          // Ignore sessionStorage errors
        }
        setTrackingResult({
          searched: cleanedCode,
          booking: tracked,
        });
        showFeedback({
          type: 'success',
          title: 'Pesanan Ditemukan',
          message: `Data pesanan #${tracked.id} atas nama ${tracked.customer_name} berhasil ditemukan.`,
        });
      } catch (err) {
        const status = err?.response?.status;
        const msg =
          status === 404
            ? 'Pesanan tidak ditemukan atau kombinasi kode booking dan nomor WhatsApp tidak cocok.'
            : getApiErrorMessage(err, 'Gagal melacak pesanan. Silakan periksa kembali kode dan nomor telepon Anda.');
        setTrackingResult({
          searched: cleanedCode,
          booking: null,
          errorMsg: msg,
        });
        showFeedback({ type: 'error', title: 'Pesanan Tidak Ditemukan', message: msg });
      } finally {
        setTrackingLoading(false);
      }
      return;
    }

    // Offline fallback lookup
    const normalized = cleanedCode.toLowerCase();
    const match = bookings.find(
      (b) => String(b.id || '').trim().toLowerCase() === normalized
    );
    setTrackingResult({
      searched: cleanedCode,
      booking: match || null,
    });
    if (match) {
      showFeedback({
        type: 'success',
        title: 'Pesanan Ditemukan',
        message: `Data pesanan #${match.id} berhasil ditemukan.`,
      });
    } else {
      showFeedback({
        type: 'error',
        title: 'Pesanan Tidak Ditemukan',
        message: `Kode booking ${cleanedCode} tidak terdaftar pada sistem.`,
      });
    }
  };

  const handleResetTracking = () => {
    setTrackingCode('');
    setTrackingPhone('');
    setTrackingResult(null);
  };

  const filteredBookings = useMemo(() => {
    return [...bookings]
      .sort((a, b) => new Date(b.created_at || b.event_date) - new Date(a.created_at || a.event_date))
      .filter((b) => {
        if (statusFilter !== 'all' && b.booking_status !== statusFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().replace(/^#/, '').toLowerCase();
        return (
          (b.customer_name || '').toLowerCase().includes(q) ||
          String(b.id || '').toLowerCase().includes(q) ||
          (b.selected_service_name || '').toLowerCase().includes(q) ||
          (b.event_date || '').includes(q)
        );
      });
  }, [bookings, statusFilter, searchQuery]);

  const statusTabs = [
    { key: 'all', label: `Semua (${bookings.length})` },
    { key: 'pending', label: `Menunggu (${bookings.filter((b) => b.booking_status === 'pending').length})` },
    { key: 'confirmed', label: `Terkonfirmasi (${bookings.filter((b) => b.booking_status === 'confirmed').length})` },
    { key: 'completed', label: `Selesai (${bookings.filter((b) => b.booking_status === 'completed').length})` },
    { key: 'cancelled', label: `Dibatalkan (${bookings.filter((b) => b.booking_status === 'cancelled').length})` },
  ];

  return (
    <div className="py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
              Pesanan Saya
            </h1>
            <p className="text-sm text-slate-muted max-w-xl">
              Pantau status pengajuan booking, jadwal acara, dan rincian pembayaran DP Anda di sini.
            </p>
          </div>

          <Link
            to="/recommendation"
            className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-5 py-3 rounded-lg shadow-sm transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-gold-accent" />
            <span>Buat Pesanan Baru</span>
          </Link>
        </div>

        {/* CONDITION A: Not Logged In (Backend or Local) -> Compact Tabbed Tracking & Login Card */}
        {showGuestPortal ? (
          <div className="max-w-2xl mx-auto bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
            {/* Tab Header */}
            <div className="grid grid-cols-2 border-b border-slate-border bg-surface-container-low">
              <button
                type="button"
                onClick={() => setGuestTab('track')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  guestTab === 'track'
                    ? 'bg-white text-primary border-b-2 border-gold-accent'
                    : 'text-slate-muted hover:text-primary'
                }`}
              >
                <FileSearch className="w-4 h-4 text-gold-dark shrink-0" />
                <span>Lacak Kode Booking</span>
              </button>
              <button
                type="button"
                onClick={() => setGuestTab('login')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  guestTab === 'login'
                    ? 'bg-white text-primary border-b-2 border-gold-accent'
                    : 'text-slate-muted hover:text-primary'
                }`}
              >
                <LogIn className="w-4 h-4 text-gold-dark shrink-0" />
                <span>Masuk Akun</span>
              </button>
            </div>

            <div className="p-6 sm:p-8">
              {guestTab === 'track' ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-serif text-xl font-bold text-primary">
                      Cek Status Kode Booking / Invoice
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-muted">
                      {backendConnected
                        ? 'Masukkan kode reservasi dan nomor WhatsApp pemesan untuk memeriksa status pesanan tanpa harus masuk akun.'
                        : 'Masukkan kode reservasi (contoh: RC-20261209-DEMO01) untuk memeriksa status pesanan Anda.'}
                    </p>
                  </div>

                  <form noValidate onSubmit={handleTrackBooking} className="space-y-3">
                    <div className={`grid grid-cols-1 ${backendConnected ? 'sm:grid-cols-2' : ''} gap-3`}>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={trackingCode}
                          onChange={(e) => setTrackingCode(e.target.value)}
                          placeholder="Kode booking (mis. RC-20261209-DEMO01)"
                          className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-slate-border text-sm focus:border-primary outline-none font-mono"
                        />
                        {trackingCode && (
                          <button
                            type="button"
                            onClick={handleResetTracking}
                            aria-label="Hapus pencarian kode booking"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-muted hover:text-primary cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {backendConnected && (
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            value={trackingPhone}
                            onChange={(e) => setTrackingPhone(e.target.value)}
                            placeholder="No. WhatsApp pemesan (08xx...)"
                            className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-border text-sm focus:border-primary outline-none font-sans tabular-nums"
                          />
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={trackingLoading}
                      className="w-full inline-flex items-center justify-center gap-2 bg-gold-accent hover:bg-gold-dark text-primary font-semibold text-sm px-6 py-2.5 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span>{trackingLoading ? 'Melacak Pesanan...' : 'Lacak Pesanan'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  {trackingResult && (
                    trackingResult.booking ? (
                      <div className="border border-emerald-200 bg-emerald-50/40 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary bg-white border border-slate-border px-2.5 py-0.5 rounded">
                              #{trackingResult.booking.id}
                            </span>
                            <StatusBadge type={trackingResult.booking.booking_status} />
                            <span className="text-xs text-slate-muted inline-flex items-center gap-1 tabular-nums">
                              <Calendar className="w-3.5 h-3.5 text-gold-dark" />
                              {trackingResult.booking.event_date}
                            </span>
                          </div>
                          <p className="font-serif text-lg font-bold text-primary">
                            {trackingResult.booking.selected_service_name || 'Konfigurasi Catering'}
                          </p>
                          <p className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
                            Pemesan: <strong className="text-primary">{trackingResult.booking.customer_name}</strong> ({trackingResult.booking.customer_phone}) • Total Rp{Number(trackingResult.booking.total_cost || 0).toLocaleString('id-ID')}
                          </p>
                        </div>

                        <Link
                          to={`/booking/${trackingResult.booking.id}`}
                          state={{ trackedBooking: trackingResult.booking }}
                          className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <span>Buka Detail</span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    ) : (
                      <div className="border border-rose-200 bg-rose-50/60 rounded-lg p-4 flex items-start gap-3 text-sm text-rose-800">
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">Pesanan tidak ditemukan</p>
                          <p className="text-xs text-rose-700 mt-0.5">
                            {trackingResult.errorMsg || (
                              <>
                                Pesanan dengan kode <span className="font-mono font-semibold">{trackingResult.searched}</span> tidak ditemukan.
                              </>
                            )}{' '}
                            Jika Anda memiliki akun pemesan, silakan gunakan tab{' '}
                            <button
                              type="button"
                              onClick={() => setGuestTab('login')}
                              className="underline font-semibold hover:text-rose-950 cursor-pointer"
                            >
                              Masuk Akun
                            </button>.
                          </p>
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-serif text-xl font-bold text-primary">
                      Masuk untuk Melihat Seluruh Riwayat Pesanan
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-muted">
                      Gunakan email dan kata sandi yang Anda daftarkan saat pengajuan booking.
                    </p>
                  </div>

                  {!backendConnected && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      Server backend sedang tidak aktif, sehingga login akun sementara tidak tersedia. Anda tetap dapat melacak kode pesanan lokal melalui tab <strong>Lacak Kode Booking</strong>.
                    </div>
                  )}

                  {loginError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                      {loginError}
                    </div>
                  )}

                  <form noValidate onSubmit={handleCustomerLogin} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="Email akun Anda"
                        className="px-3.5 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                      />
                      <div className="relative">
                        <input
                          type={showLoginPassword ? 'text' : 'password'}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Password"
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={showLoginPassword ? 'Sembunyikan password' : 'Lihat password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-primary transition-colors cursor-pointer"
                        >
                          {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="w-full bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {loginLoading ? 'Memuat Pesanan...' : 'Masuk & Tampilkan Riwayat Pesanan'}
                    </button>
                    <div className="text-right">
                      <button
                        type="button"
                        onClick={() =>
                          showFeedback({
                            type: 'success',
                            title: 'Lupa Kata Sandi Akun Pelanggan?',
                            confirmLabel: 'Mengerti',
                            message:
                              'Anda tetap bisa memantau status pesanan tanpa login melalui tab "Lacak Kode Booking" (gunakan Kode Booking + No. WhatsApp terdaftar). Untuk reset kata sandi akun, silakan hubungi Admin via WhatsApp 0821-2580-081 dengan menyertakan email terdaftar.',
                          })
                        }
                        className="text-xs font-semibold text-gold-dark hover:underline cursor-pointer"
                      >
                        Lupa Kata Sandi?
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* CONDITION B: Logged-In Customer (or Offline Fallback Mode) -> Account Banner + Clean List */
          <>
            {backendConnected && customerUser && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5 text-emerald-900">
                  <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                  <span>
                    Menampilkan pesanan untuk akun <strong>{customerUser.name}</strong> ({customerUser.email})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-rose-700 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar Akun</span>
                </button>
              </div>
            )}

            {/* Filter & Search Bar */}
            <div className="bg-white border border-slate-border rounded-xl p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {statusTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-primary text-white'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode booking, nama, tanggal..."
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-border text-sm focus:border-primary outline-none"
                />
              </div>
            </div>

            {/* Bookings List */}
            {filteredBookings.length === 0 ? (
              <div className="bg-white border border-slate-border rounded-xl p-12 text-center space-y-4">
                <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="space-y-1">
                  <h2 className="font-serif text-xl font-bold text-primary">
                    Belum Ada Pesanan Ditemukan
                  </h2>
                  <p className="text-sm text-slate-muted max-w-md mx-auto">
                    Anda belum memiliki pengajuan booking yang sesuai filter, atau silakan mulai simulasi rekomendasi untuk memesan.
                  </p>
                </div>
                <Link
                  to="/recommendation"
                  className="inline-flex items-center gap-2 bg-primary text-white text-sm font-semibold px-6 py-2.5 rounded-lg"
                >
                  <span>Mulai Simulasi Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {filteredBookings.map((booking) => {
                  const dp = Number(booking.dp_amount || 0);
                  const total = Number(booking.total_cost || 0);
                  const remaining =
                    booking.remaining_amount !== undefined
                      ? Number(booking.remaining_amount)
                      : Math.max(0, total - dp);
                  const isPaymentRejected = booking.payment_status === 'rejected';

                  return (
                    <div
                      key={booking.id}
                      className="bg-white border border-slate-border rounded-xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                    >
                      <div className="space-y-2.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-slate-muted bg-surface-container px-2.5 py-1 rounded">
                            <span>#{booking.id}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyBookingId(booking.id)}
                              title="Salin ID Reservasi"
                              aria-label={`Salin ID reservasi ${booking.id}`}
                              className="text-slate-muted hover:text-primary transition-colors cursor-pointer ml-0.5"
                            >
                              {copiedId === String(booking.id) ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </span>
                          {copiedId === String(booking.id) && (
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Tersalin!
                            </span>
                          )}
                          <StatusBadge type={booking.booking_status} />
                          {isPaymentRejected && (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200">
                              Bukti DP Ditolak — Unggah Ulang
                            </span>
                          )}
                          <span className="text-xs text-slate-muted inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-gold-dark" />
                            {booking.event_date}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-serif text-xl font-bold text-primary">
                            {booking.selected_service_name || 'Konfigurasi Catering'}
                          </h3>
                          <p className="text-sm text-on-surface-variant mt-0.5">
                            Pemesan: <strong className="text-primary">{booking.customer_name}</strong> •{' '}
                            {booking.invitation_quantity} Undangan ({booking.estimated_attendees} Porsi)
                          </p>
                        </div>

                        {booking.venue_address && (
                          <p className="text-xs text-slate-muted inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                            <span>{booking.venue_address}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-border shrink-0">
                        <div className="lg:text-right space-y-0.5 tabular-nums">
                          <span className="text-xs text-slate-muted block">Total Tagihan</span>
                          <span className="font-sans text-xl font-extrabold text-primary">
                            Rp{total.toLocaleString('id-ID')}
                          </span>
                          <p className="text-xs text-slate-muted">
                            DP: <strong className="text-emerald-700">Rp{dp.toLocaleString('id-ID')}</strong> • Sisa: Rp{remaining.toLocaleString('id-ID')}
                          </p>
                        </div>

                        <Link
                          to={`/booking/${booking.id}`}
                          className="inline-flex items-center gap-2 bg-surface-container hover:bg-primary hover:text-white text-primary text-sm font-semibold px-4 py-2.5 rounded-lg border border-slate-border transition-colors whitespace-nowrap"
                        >
                          <span>Lihat Detail</span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

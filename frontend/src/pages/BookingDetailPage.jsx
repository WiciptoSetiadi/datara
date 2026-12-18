import React, { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import {
  Clock,
  ShieldCheck,
  XCircle,
  ArrowLeft,
  Printer,
  Phone,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Upload,
  CreditCard,
  X,
  RefreshCw,
} from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { getApiErrorMessage } from '../services/api';
import { compressImageFile } from '../services/cateringApi';
import StatusBadge from '../components/common/StatusBadge';
import NumericInput from '../components/common/NumericInput';

const PAYMENT_TYPE_LABELS = {
  dp: 'Down Payment (DP)',
  installment: 'Cicilan Tambahan',
  full: 'Pelunasan',
};

export default function BookingDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const {
    bookings,
    customerUser,
    backendConnected,
    loadSingleBookingDetail,
    submitFollowUpPayment,
    showFeedback,
  } = useCatering();

  const [copied, setCopied] = useState(false);
  const [loadingFresh, setLoadingFresh] = useState(false);

  // Follow-up payment form states (re-upload DP or upload H-7 settlement)
  const [payType, setPayType] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [proofName, setProofName] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // Fetch freshest booking record (with payment verification & rejection reason) when logged in
  useEffect(() => {
    let active = true;
    if (backendConnected && customerUser && id) {
      setLoadingFresh(true);
      loadSingleBookingDetail(id).finally(() => {
        if (active) setLoadingFresh(false);
      });
    }
    return () => {
      active = false;
    };
  }, [backendConnected, customerUser, id, loadSingleBookingDetail]);

  const savedTracked = (() => {
    try {
      const raw = sessionStorage.getItem('rc_last_tracked_booking');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const booking =
    bookings.find((b) => String(b.id) === String(id) || String(b.backend_id) === String(id)) ||
    (location.state?.trackedBooking && String(location.state.trackedBooking.id) === String(id)
      ? location.state.trackedBooking
      : null) ||
    (savedTracked && String(savedTracked.id) === String(id) ? savedTracked : null);

  const handleCopyId = async () => {
    if (!booking?.id) return;
    const text = String(booking.id);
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
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showFeedback({
        type: 'error',
        title: 'Gagal Menyalin',
        message: 'ID reservasi tidak dapat disalin otomatis. Silakan blok dan salin teks ID secara manual.',
      });
    }
  };

  if (!booking && loadingFresh) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto" />
        <p className="font-serif text-lg font-bold text-primary">Memuat Rincian Reservasi...</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-primary">Data Booking Tidak Ditemukan</h2>
        <p className="text-sm text-slate-muted">
          Kode reservasi <span className="font-mono font-semibold">{id}</span> tidak ditemukan pada sesi ini. Jika Anda melacak tanpa login, silakan masukkan kode booking dan nomor WhatsApp di halaman Pesanan Saya.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 bg-primary text-white text-sm px-6 py-2.5 rounded-lg font-medium"
          >
            <span>Buka Halaman Pesanan Saya</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-surface-container border border-slate-border text-primary text-sm px-5 py-2.5 rounded-lg font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Beranda</span>
          </Link>
        </div>
      </div>
    );
  }

  const isConfirmed = booking.booking_status === 'confirmed';
  const isCompleted = booking.booking_status === 'completed';
  const isCancelled = booking.booking_status === 'cancelled';
  const isPending = !isConfirmed && !isCompleted && !isCancelled;

  const totalCost = Number(booking.total_cost || 0);
  const verifiedPaid =
    booking.paid_amount !== undefined
      ? Number(booking.paid_amount)
      : booking.payment_status === 'verified'
        ? Number(booking.dp_amount || 0)
        : 0;
  const pendingSubmitted =
    booking.pending_payment_amount !== undefined
      ? Number(booking.pending_payment_amount)
      : booking.payment_status === 'pending'
        ? Number(booking.dp_amount || 0)
        : 0;
  const remainingVerified =
    booking.remaining_amount !== undefined
      ? Number(booking.remaining_amount)
      : Math.max(0, totalCost - verifiedPaid);
  const remainingAfterPending = Math.max(0, remainingVerified - pendingSubmitted);

  const paymentsList = Array.isArray(booking.payments) ? booking.payments : [];
  const hasRejectedLatest =
    booking.payment_status === 'rejected' || Boolean(booking.latest_rejection_reason);

  // Allow logged-in owner to re-upload rejected DP or upload H-7 settlement / installment
  const canUploadFollowUp =
    backendConnected &&
    Boolean(customerUser) &&
    Boolean(booking.backend_id) &&
    !isCancelled &&
    !isCompleted &&
    remainingVerified > 0 &&
    (hasRejectedLatest || remainingAfterPending > 0);

  const defaultFollowUpType = verifiedPaid === 0 ? 'dp' : 'full';
  const effectivePayType = payType || defaultFollowUpType;
  const suggestedAmount =
    effectivePayType === 'dp'
      ? Math.min(remainingVerified, Math.max(1000000, Number(booking.dp_amount || 1000000)))
      : remainingAfterPending || remainingVerified;
  const effectiveAmount = payAmount === '' ? suggestedAmount : payAmount;

  const handleProofFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showFeedback({
        type: 'error',
        title: 'Format File Tidak Didukung',
        message: 'Silakan unggah bukti transfer berupa file gambar (JPG, PNG, atau WEBP).',
      });
      return;
    }
    try {
      const compressed = await compressImageFile(file, 800, 0.8);
      setProofName(file.name);
      setProofDataUrl(compressed);
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Memproses Gambar',
        message: err.message || 'Gagal membaca file bukti transfer.',
      });
    }
  };

  const handleFollowUpSubmit = async (e) => {
    e.preventDefault();
    const numericAmt = Number(effectiveAmount) || 0;

    if (effectivePayType === 'dp' && numericAmt < 1000000) {
      showFeedback({
        type: 'error',
        title: 'Nominal DP Kurang dari Batas Minimal',
        message: 'Nominal Down Payment (DP) minimal adalah Rp1.000.000.',
      });
      return;
    }

    if (numericAmt <= 0) {
      showFeedback({
        type: 'error',
        title: 'Nominal Pembayaran Belum Valid',
        message: 'Silakan masukkan nominal pembayaran yang ditransfer.',
      });
      return;
    }

    if (numericAmt > remainingVerified) {
      showFeedback({
        type: 'error',
        title: 'Nominal Melebihi Sisa Tagihan',
        message: `Nominal pembayaran tidak boleh melebihi sisa tagihan terverifikasi (Rp${remainingVerified.toLocaleString('id-ID')}).`,
      });
      return;
    }

    if (!proofDataUrl) {
      showFeedback({
        type: 'error',
        title: 'Bukti Transfer Belum Diunggah',
        message: 'Silakan pilih foto bukti transfer terlebih dahulu sebelum mengirim.',
      });
      return;
    }

    setSubmittingPayment(true);
    try {
      await submitFollowUpPayment(booking.backend_id, {
        amount: numericAmt,
        paymentType: effectivePayType,
        proofUrl: proofDataUrl,
      });
      setProofName('');
      setProofDataUrl('');
      setPayAmount('');
      showFeedback({
        type: 'success',
        title: 'Bukti Pembayaran Terkirim',
        message: 'Bukti transfer Anda berhasil dikirim dan sedang menunggu verifikasi tim Admin Reza Catering.',
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Mengirim Bukti Pembayaran',
        message: getApiErrorMessage(err, 'Tidak dapat mengirim bukti pembayaran. Silakan coba kembali.'),
      });
    } finally {
      setSubmittingPayment(false);
    }
  };

  return (
    <div className="py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Back Link */}
        <div className="flex items-center justify-between print:hidden">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 text-sm text-slate-muted hover:text-primary transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Pesanan Saya</span>
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-border text-xs text-primary hover:bg-surface-container transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Bukti Reservasi</span>
          </button>
        </div>

        {/* REJECTED PAYMENT ALERT BANNER */}
        {hasRejectedLatest && !isCancelled && (
          <div className="p-5 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-950 shadow-sm flex items-start gap-3.5">
            <AlertCircle className="w-6 h-6 text-rose-700 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <h2 className="font-serif text-lg font-bold text-rose-900">
                Bukti Pembayaran Ditolak Admin — Mohon Unggah Ulang
              </h2>
              <p className="text-rose-800">
                <strong>Catatan Admin:</strong> {booking.latest_rejection_reason}
              </p>
              {!customerUser && backendConnected && (
                <p className="text-xs text-rose-700 pt-1">
                  Silakan masuk ke akun pemesan Anda pada halaman{' '}
                  <Link to="/my-bookings" className="underline font-bold">
                    Pesanan Saya
                  </Link>{' '}
                  untuk mengunggah bukti transfer perbaikan.
                </p>
              )}
            </div>
          </div>
        )}

        {/* STATUS BANNER */}
        {isPending && (
          <div className="p-6 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-100 rounded-full text-amber-800">
                <Clock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-lg font-bold">Menunggu Konfirmasi Admin</h2>
                  <StatusBadge type="pending" size="sm" />
                </div>
                <p className="text-xs text-amber-800/90 leading-relaxed">
                  Pengajuan booking Anda dengan kode <strong>{booking.id}</strong> telah diterima. Tanggal acara akan resmi terkunci setelah bukti pembayaran DP diverifikasi dan status berubah menjadi Terkonfirmasi.
                </p>
              </div>
            </div>

            <a
              href={`https://wa.me/628212580081?text=Halo%20Admin%20Reza%20Catering,%20saya%20sudah%20mengajukan%20booking%20dengan%20ID%20${booking.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-2 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold px-4 py-2.5 rounded transition-colors print:hidden"
            >
              <Phone className="w-4 h-4" />
              <span>Konfirmasi via WhatsApp</span>
            </a>
          </div>
        )}

        {isConfirmed && (
          <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-emerald-100 rounded-full text-emerald-800">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-lg font-bold">Resmi Terkonfirmasi (Kunci Tanggal Sukses)</h2>
                  <StatusBadge type="confirmed" size="sm" />
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Selamat! Pembayaran DP Anda telah diverifikasi oleh tim Reza Catering. Slot tanggal acara <strong>{booking.event_date}</strong> telah resmi dikunci untuk Anda.
                </p>
              </div>
            </div>
          </div>
        )}

        {isCompleted && (
          <div className="p-6 rounded-xl bg-sky-50 border border-sky-300 text-sky-950 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-sky-100 rounded-full text-sky-800">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-lg font-bold">Acara Telah Selesai Dilaksanakan</h2>
                  <StatusBadge type="completed" size="sm" />
                </div>
                <p className="text-xs text-sky-800 leading-relaxed">
                  Terima kasih telah mempercayakan momen spesial Anda pada tanggal <strong>{booking.event_date}</strong> kepada Reza Catering. Seluruh rangkaian layanan pesanan ini telah selesai.
                </p>
              </div>
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="p-6 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 shadow-sm flex items-start gap-4">
            <div className="p-3 bg-rose-100 rounded-full text-rose-800">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold">Booking Dibatalkan</h2>
              <p className="text-xs text-rose-800 mt-1">
                Pengajuan reservasi ini telah dibatalkan atau slot kuota tanggal tidak mencukupi. Hubungi customer service untuk informasi pengembalian dana atau penjadwalan ulang.
              </p>
            </div>
          </div>
        )}

        {/* BOOKING DETAILS CARD */}
        <div className="bg-white border border-slate-border rounded-xl shadow-sm p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-border pb-6 gap-4">
            <div>
              <span className="text-xs font-bold text-slate-muted uppercase tracking-wider">
                ID Reservasi Resmi:
              </span>
              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                <h3 className="font-mono text-2xl font-extrabold text-primary">
                  {booking.id}
                </h3>
                <button
                  type="button"
                  onClick={handleCopyId}
                  title="Salin ID Reservasi"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer print:hidden ${
                    copied
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-surface-container hover:bg-surface-container-high border-slate-border text-primary'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-muted" />
                      <span>Salin ID</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            {booking.created_at && (
              <div className="sm:text-right">
                <span className="text-xs text-slate-muted block">Tanggal Pengajuan:</span>
                <span className="text-xs font-semibold text-primary font-sans tabular-nums">
                  {new Date(booking.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Event & Guest Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-4">
              <h4 className="font-serif font-bold text-primary text-base border-b border-slate-100 pb-2">
                Informasi Pemesan
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-muted">Nama:</span>
                  <span className="font-bold text-primary text-right">{booking.customer_name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-muted">No. WhatsApp:</span>
                  <span className="font-bold text-primary font-sans tabular-nums">{booking.customer_phone}</span>
                </div>
                {booking.customer_email && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-muted">Email:</span>
                    <span className="truncate">{booking.customer_email}</span>
                  </div>
                )}
                <div className="flex justify-between items-start gap-3 pt-1">
                  <span className="text-slate-muted shrink-0">Lokasi Venue:</span>
                  <span className="font-semibold text-right max-w-xs">{booking.venue_address}</span>
                </div>
                {booking.notes && (
                  <div className="flex justify-between items-start gap-3 pt-1">
                    <span className="text-slate-muted shrink-0">Catatan:</span>
                    <span className="text-right max-w-xs text-on-surface-variant">{booking.notes}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-serif font-bold text-primary text-base border-b border-slate-100 pb-2">
                Spesifikasi Acara
              </h4>
              <div className="space-y-2 text-xs font-sans tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-muted">Tanggal Acara:</span>
                  <span className="font-bold text-primary">{booking.event_date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">Waktu / Sesi Acara:</span>
                  <span className="font-bold text-primary">{booking.event_time || 'Siang (11:00 - 14:00 WIB)'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">Jenis Acara:</span>
                  <span className="font-bold uppercase text-primary">
                    {booking.event_type === 'wedding' ? 'Pernikahan' : 'Non-Pernikahan'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">Jumlah Undangan:</span>
                  <span className="font-bold text-primary">{booking.invitation_quantity} Undangan</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">Estimasi Porsi Tamu:</span>
                  <span className="font-bold text-emerald-800">{booking.estimated_attendees} Porsi</span>
                </div>
              </div>
            </div>
          </div>

          {/* Configuration & Menus */}
          <div className="space-y-3 pt-4 border-t border-slate-border">
            <h4 className="font-serif font-bold text-primary text-base">
              Layanan &amp; Komposisi Menu
            </h4>
            <div className="p-4 rounded-lg bg-surface-container space-y-3">
              <p className="font-semibold text-primary text-sm">
                {booking.selected_service_name}
              </p>
              {booking.selected_menus?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {booking.selected_menus.map((m, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 bg-white border border-slate-border px-3 py-1 rounded text-xs text-primary"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-gold-dark" />
                      <span>{m}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Financial Summary */}
          <div className="p-6 rounded-lg bg-surface-container-low border border-slate-border space-y-3 font-sans tabular-nums">
            <div className="flex justify-between text-sm">
              <span className="text-slate-muted">Total Tagihan Pemesanan:</span>
              <span className="font-bold text-primary">
                Rp{totalCost.toLocaleString('id-ID')}
              </span>
            </div>

            <div className="flex justify-between text-sm text-emerald-800">
              <span>Pembayaran Terverifikasi:</span>
              <span className="font-bold">
                Rp{verifiedPaid.toLocaleString('id-ID')}
              </span>
            </div>

            {pendingSubmitted > 0 && (
              <div className="flex justify-between text-xs text-amber-800">
                <span>Menunggu Verifikasi Admin:</span>
                <span className="font-bold">
                  Rp{pendingSubmitted.toLocaleString('id-ID')}
                </span>
              </div>
            )}

            <div className="flex justify-between text-base pt-3 border-t border-dashed border-slate-300 text-primary">
              <span className="font-bold">Sisa Tagihan (Pelunasan H-7):</span>
              <span className="font-extrabold text-lg">
                Rp{remainingVerified.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Payment History Records */}
          {paymentsList.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-slate-border">
              <h4 className="font-serif font-bold text-primary text-base">
                Riwayat Bukti Pembayaran ({paymentsList.length})
              </h4>
              <div className="space-y-2.5">
                {paymentsList.map((p, idx) => {
                  const isVer = p.verification_status === 'verified';
                  const isRej = p.verification_status === 'rejected';
                  return (
                    <div
                      key={p.id || idx}
                      className={`p-3.5 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-sans tabular-nums ${
                        isRej
                          ? 'bg-rose-50/60 border-rose-200'
                          : isVer
                            ? 'bg-emerald-50/50 border-emerald-200'
                            : 'bg-surface-container-low border-slate-border'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-primary text-sm">
                          Rp{Number(p.amount || 0).toLocaleString('id-ID')}{' '}
                          <span className="text-[11px] font-semibold text-slate-muted">
                            • {PAYMENT_TYPE_LABELS[p.payment_type] || 'Pembayaran'}
                          </span>
                        </p>
                        {isRej && p.rejection_reason && (
                          <p className="text-rose-800 font-sans">
                            <strong>Alasan Ditolak:</strong> {p.rejection_reason}
                          </p>
                        )}
                      </div>

                      <span
                        className={`self-start sm:self-auto px-2.5 py-1 rounded font-bold text-[11px] ${
                          isVer
                            ? 'bg-emerald-100 text-emerald-800'
                            : isRej
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isVer ? 'Terverifikasi' : isRej ? 'Ditolak Admin' : 'Menunggu Verifikasi'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* FOLLOW-UP PAYMENT UPLOAD CARD (RE-UPLOAD REJECTED DP OR H-7 SETTLEMENT) */}
        {canUploadFollowUp && (
          <form
            noValidate
            onSubmit={handleFollowUpSubmit}
            className="bg-white border-2 border-gold-dark/40 rounded-xl shadow-sm p-6 sm:p-8 space-y-5 print:hidden"
          >
            <div className="space-y-1 border-b border-slate-border pb-3">
              <h3 className="font-serif text-xl font-bold text-primary flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-gold-dark" />
                <span>
                  {hasRejectedLatest
                    ? 'Unggah Ulang Bukti Pembayaran DP'
                    : 'Unggah Bukti Pelunasan H-7 / Cicilan Tambahan'}
                </span>
              </h3>
              <p className="text-xs text-slate-muted">
                Transfer ke rekening resmi <strong>BCA 018-999-2345 a.n CV REZA BOGA PERKASA</strong>, lalu unggah foto bukti transfer di bawah ini.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-primary uppercase">Jenis Pembayaran *</label>
                <select
                  value={effectivePayType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setPayType(nextType);
                    if (nextType === 'full') {
                      setPayAmount(remainingAfterPending || remainingVerified);
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded border border-slate-border font-semibold text-primary outline-none focus:border-primary bg-white cursor-pointer"
                >
                  {verifiedPaid === 0 && (
                    <option value="dp">Down Payment (DP - Min. Rp1 Juta)</option>
                  )}
                  <option value="full">Pelunasan Sisa Tagihan</option>
                  <option value="installment">Cicilan Pembayaran</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-primary uppercase">Nominal Transfer *</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-primary">Rp</span>
                  <NumericInput
                    thousands
                    maxLength={14}
                    value={effectiveAmount}
                    onChange={setPayAmount}
                    className="w-full pl-9 pr-3 py-2.5 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-primary uppercase">Foto Bukti Transfer *</label>
                <label className="border border-dashed border-slate-border hover:border-primary rounded p-2.5 flex items-center justify-center gap-2 cursor-pointer bg-surface-container-low text-slate-muted hover:text-primary transition-colors">
                  <Upload className="w-4 h-4 text-gold-dark shrink-0" />
                  <span className="truncate">{proofName || 'Pilih Foto Bukti'}</span>
                  <input type="file" accept="image/*" onChange={handleProofFileChange} className="hidden" />
                </label>
              </div>
            </div>

            {proofDataUrl && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-low border border-slate-border">
                <img
                  src={proofDataUrl}
                  alt="Preview Bukti Pembayaran"
                  className="w-14 h-14 object-cover rounded border border-slate-border bg-white shrink-0"
                />
                <div className="flex-1 min-w-0 text-xs">
                  <p className="font-semibold text-emerald-700 truncate">{proofName || 'Foto siap dikirim'}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setProofName('');
                      setProofDataUrl('');
                    }}
                    className="inline-flex items-center gap-1 text-rose-700 hover:underline mt-0.5 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Hapus foto</span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingPayment}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-6 py-3 rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4 text-gold-accent" />
              <span>
                {submittingPayment ? 'Mengirim Bukti Pembayaran...' : 'Kirim Bukti Pembayaran'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

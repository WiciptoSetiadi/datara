import React, { useState } from 'react';
import {
  Search,
  XCircle,
  Eye,
  Check,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { getApiErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminBookingsPage() {
  const {
    adminBookings,
    adminChangeBookingStatus,
    adminHandlePaymentVerification,
    adminConfirmBookingWithPayments,
    showFeedback,
    confirmAction,
  } = useCatering();

  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [previewProofUrl, setPreviewProofUrl] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const showNotice = (msg, isError = false, customTitle = '') => {
    if (isError) {
      setErrorMsg(msg);
      setSuccessMsg('');
      showFeedback({
        type: 'error',
        title: customTitle || 'Proses Gagal',
        message: msg,
      });
    } else {
      setSuccessMsg(msg);
      setErrorMsg('');
      setTimeout(() => setSuccessMsg(''), 3500);
      showFeedback({
        type: 'success',
        title: customTitle || 'Perubahan Berhasil Disimpan',
        message: msg,
      });
    }
  };

  const filteredBookings = adminBookings.filter((b) => {
    const matchesStatus = filterStatus === 'all' || b.booking_status === filterStatus;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesStatus;
    const matchesSearch =
      (b.customer_name || '').toLowerCase().includes(q) ||
      String(b.id || '').toLowerCase().includes(q) ||
      (b.customer_phone || '').includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleConfirm = async (booking) => {
    setActionLoadingId(booking.backend_id);
    setErrorMsg('');
    try {
      await adminConfirmBookingWithPayments(booking);
      showNotice(`Booking ${booking.id} berhasil dikonfirmasi & kuota tanggal dikunci.`);
      if (selectedBooking?.backend_id === booking.backend_id) {
        setSelectedBooking(null);
      }
    } catch (err) {
      showNotice(
        getApiErrorMessage(err, 'Gagal mengonfirmasi booking. Pastikan kuota tanggal (maks. 3/hari) masih tersedia.'),
        true
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleStatusChange = async (booking, newStatus) => {
    const labelMap = {
      cancelled: 'membatalkan',
      completed: 'menyelesaikan',
      pending: 'mengembalikan ke status pending',
      confirmed: 'mengonfirmasi',
    };
    const ok = await confirmAction({
      title: `Konfirmasi ${labelMap[newStatus] || 'perubahan status'}`,
      message: `Apakah Anda yakin ingin ${labelMap[newStatus] || 'mengubah status'} booking ${booking.id}?`,
      confirmLabel: 'Ya, Lanjutkan',
      tone: newStatus === 'cancelled' ? 'danger' : 'primary',
    });
    if (!ok) return;

    setActionLoadingId(booking.backend_id);
    setErrorMsg('');
    try {
      await adminChangeBookingStatus(booking.backend_id, newStatus);
      showNotice(`Status booking ${booking.id} diperbarui menjadi ${newStatus}.`);
      if (selectedBooking?.backend_id === booking.backend_id) {
        setSelectedBooking(null);
      }
    } catch (err) {
      showNotice(getApiErrorMessage(err, 'Gagal memperbarui status booking.'), true);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleVerifySinglePayment = async (paymentId, status) => {
    let reason = null;
    if (status === 'rejected') {
      reason = await confirmAction({
        title: 'Tolak Bukti Pembayaran',
        message: 'Tuliskan alasan penolakan agar pelanggan mengetahui apa yang perlu diperbaiki.',
        confirmLabel: 'Tolak Pembayaran',
        inputLabel: 'Alasan penolakan',
        inputDefault: 'Bukti transfer belum sesuai / tidak terbaca',
        inputRequired: true,
      });
      if (!reason) return;
    }

    setActionLoadingId(`pay-${paymentId}`);
    try {
      await adminHandlePaymentVerification(paymentId, status, reason);
      showNotice(
        status === 'verified'
          ? 'Pembayaran berhasil diverifikasi.'
          : 'Pembayaran ditandai sebagai ditolak.'
      );
      setSelectedBooking(null);
    } catch (err) {
      showNotice(getApiErrorMessage(err, 'Gagal memproses verifikasi pembayaran.'), true);
    } finally {
      setActionLoadingId(null);
    }
  };

  const statusTabs = [
    { key: 'all', label: 'Semua Status' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-bold text-primary">
          Manajemen Pemesanan &amp; Verifikasi DP
        </h1>
        <p className="text-xs sm:text-sm text-slate-muted">
          Verifikasi bukti transfer DP dan kelola penguncian kuota tanggal (maksimal 3 acara confirmed per tanggal).
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white p-4 rounded-xl border border-slate-border shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {statusTabs.map((tab) => {
            const count =
              tab.key === 'all'
                ? adminBookings.length
                : adminBookings.filter((b) => b.booking_status === tab.key).length;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterStatus(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterStatus === tab.key
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-surface-container text-slate-muted hover:text-primary'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-muted absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode booking, nama, no. HP..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded border border-slate-border focus:border-primary outline-none"
          />
        </div>
      </div>

      {/* BOOKINGS TABLE */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
              <tr>
                <th className="py-3.5 px-4">Kode Booking</th>
                <th className="py-3.5 px-4">Nama Pemesan</th>
                <th className="py-3.5 px-4">WhatsApp</th>
                <th className="py-3.5 px-4">Tanggal Acara</th>
                <th className="py-3.5 px-4">Paket / Layanan</th>
                <th className="py-3.5 px-4">Total Biaya</th>
                <th className="py-3.5 px-4">DP Masuk</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Aksi Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-slate-muted">
                    Tidak ditemukan data booking yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const isPending = b.booking_status === 'pending';
                  const isConfirmed = b.booking_status === 'confirmed';
                  const isBusy = actionLoadingId === b.backend_id;

                  return (
                    <tr key={b.backend_id || b.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-primary">{b.id}</td>
                      <td className="py-3.5 px-4 font-semibold text-primary">{b.customer_name}</td>
                      <td className="py-3.5 px-4 tabular-nums">{b.customer_phone}</td>
                      <td className="py-3.5 px-4 font-semibold text-primary tabular-nums">{b.event_date}</td>
                      <td className="py-3.5 px-4 max-w-[160px] truncate">{b.selected_service_name}</td>
                      <td className="py-3.5 px-4 font-sans tabular-nums font-bold text-primary">
                        Rp{Number(b.total_cost || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 font-sans tabular-nums font-semibold text-emerald-800">
                        Rp{Number(b.dp_amount || 0).toLocaleString('id-ID')}
                        <span className="block text-[10px] text-slate-muted capitalize">
                          ({b.payment_status})
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge type={b.booking_status} size="sm" />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isPending && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleConfirm(b)}
                                title="Verifikasi DP & Kunci Kuota Tanggal"
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                              >
                                <Check className="w-3 h-3" />
                                <span>Konfirmasi</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(b, 'cancelled')}
                                title="Tolak / Batalkan Booking"
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[10px] font-bold border border-rose-200 transition-colors cursor-pointer disabled:opacity-60"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Tolak</span>
                              </button>
                            </>
                          )}

                          {isConfirmed && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(b, 'completed')}
                              title="Tandai Acara Selesai"
                              className="px-2 py-1 bg-primary hover:bg-navy-dark text-white rounded text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                            >
                              Selesai
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="p-1.5 text-slate-500 hover:text-primary rounded hover:bg-surface-container cursor-pointer"
                            title="Lihat Detail & Bukti Pembayaran"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DETAIL BOOKING & VERIFIKASI PEMBAYARAN */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-xs font-bold text-slate-muted uppercase">Detail Reservasi:</span>
                <h3 className="font-mono text-xl font-bold text-primary">{selectedBooking.id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-surface-container rounded space-y-1">
                <p><strong>Nama Pemesan:</strong> {selectedBooking.customer_name}</p>
                <p><strong>WhatsApp:</strong> {selectedBooking.customer_phone}</p>
                <p><strong>Email:</strong> {selectedBooking.customer_email || '-'}</p>
                <p><strong>Lokasi Acara:</strong> {selectedBooking.venue_address}</p>
              </div>

              <div className="p-3 bg-surface-container rounded space-y-1">
                <p><strong>Tanggal &amp; Jam Acara:</strong> {selectedBooking.event_date} ({selectedBooking.event_time})</p>
                <p><strong>Jumlah Undangan:</strong> {selectedBooking.invitation_quantity} Undangan ({selectedBooking.estimated_attendees} Porsi)</p>
                <p><strong>Konfigurasi:</strong> {selectedBooking.selected_service_name}</p>
                {selectedBooking.selected_menus?.length > 0 && (
                  <p><strong>Rincian Menu:</strong> {selectedBooking.selected_menus.join(', ')}</p>
                )}
              </div>

              <div className="p-3 bg-surface-container rounded space-y-1 font-sans tabular-nums">
                <p><strong>Total Tagihan:</strong> Rp{Number(selectedBooking.total_cost || 0).toLocaleString('id-ID')}</p>
                <p className="text-emerald-800"><strong>Pembayaran Terverifikasi:</strong> Rp{Number(selectedBooking.paid_amount || 0).toLocaleString('id-ID')}</p>
                <p><strong>Sisa Pelunasan:</strong> Rp{Number(selectedBooking.remaining_amount ?? Math.max(0, selectedBooking.total_cost - selectedBooking.dp_amount)).toLocaleString('id-ID')}</p>
              </div>

              {/* Payment Records Verification */}
              <div className="space-y-2 pt-2 border-t border-slate-border">
                <p className="font-bold text-primary uppercase text-[11px]">
                  Riwayat Bukti Pembayaran ({selectedBooking.payments?.length || 0})
                </p>
                {(!selectedBooking.payments || selectedBooking.payments.length === 0) ? (
                  <p className="text-slate-muted italic">Belum ada bukti pembayaran yang diunggah customer.</p>
                ) : (
                  selectedBooking.payments.map((p) => (
                    <div key={p.id} className="p-3 border border-slate-border rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 tabular-nums">
                        <p className="font-bold text-primary">
                          Rp{p.amount.toLocaleString('id-ID')}{' '}
                          <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {p.payment_type}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-muted">
                          Status: <strong className="capitalize text-primary">{p.verification_status}</strong>
                          {p.rejection_reason ? ` — ${p.rejection_reason}` : ''}
                        </p>
                        {p.proof_url && (
                          <div className="pt-1 flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => setPreviewProofUrl(p.proof_url)}
                              className="group inline-flex items-center gap-2 text-[11px] text-primary hover:text-gold-dark cursor-pointer"
                            >
                              <img
                                src={p.proof_url}
                                alt="Bukti Transfer"
                                className="w-10 h-10 object-cover rounded border border-slate-border group-hover:border-primary"
                              />
                              <span className="underline font-semibold inline-flex items-center gap-1">
                                Perbesar Bukti Transfer
                                <ExternalLink className="w-3 h-3" />
                              </span>
                            </button>
                          </div>
                        )}
                      </div>

                      {p.verification_status === 'pending' && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={actionLoadingId === `pay-${p.id}`}
                            onClick={() => handleVerifySinglePayment(p.id, 'verified')}
                            className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                          >
                            Verifikasi DP
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === `pay-${p.id}`}
                            onClick={() => handleVerifySinglePayment(p.id, 'rejected')}
                            className="px-2.5 py-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                          >
                            Tolak
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {selectedBooking.notes && (
                <div className="p-2.5 border border-slate-border rounded bg-slate-50">
                  <p className="font-semibold text-primary">Catatan Klien:</p>
                  <p>{selectedBooking.notes}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {selectedBooking.booking_status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleConfirm(selectedBooking)}
                    className="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Verifikasi &amp; Kunci Tanggal
                  </button>
                )}
                {selectedBooking.booking_status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(selectedBooking, 'cancelled')}
                    className="px-3.5 py-2 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    Batalkan Booking
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2 rounded border border-slate-border text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX PREVIEW BUKTI TRANSFER */}
      {previewProofUrl && (
        <div
          onClick={() => setPreviewProofUrl(null)}
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <span className="text-xs font-bold text-primary uppercase">
                Pratinjau Bukti Pembayaran DP
              </span>
              <button
                type="button"
                onClick={() => setPreviewProofUrl(null)}
                className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-primary cursor-pointer"
              >
                Tutup ✕
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto flex items-center justify-center bg-surface-container-low rounded-lg p-2">
              <img
                src={previewProofUrl}
                alt="Bukti Transfer Penuh"
                className="max-h-[70vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

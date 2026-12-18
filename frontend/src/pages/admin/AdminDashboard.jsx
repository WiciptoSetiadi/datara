import React from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  DollarSign,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminDashboard() {
  const {
    adminDashboardStats,
    adminBookings,
    adminLoading,
    refreshAdminData,
  } = useCatering();

  const statusCounts = adminDashboardStats?.bookings_by_status || {};
  const paymentCounts = adminDashboardStats?.payments_by_status || {};

  const totalBookings =
    Object.values(statusCounts).reduce((sum, n) => sum + Number(n || 0), 0) ||
    adminBookings.length;
  const pendingCount = statusCounts.pending ?? adminBookings.filter((b) => b.booking_status === 'pending').length;
  const confirmedCount = statusCounts.confirmed ?? adminBookings.filter((b) => b.booking_status === 'confirmed').length;
  const pendingPaymentsCount = paymentCounts.pending || 0;
  const totalVerifiedRevenue = Number(adminDashboardStats?.total_verified_revenue || 0);

  const totalExpectedRevenue = adminBookings
    .filter((b) => b.booking_status === 'confirmed' || b.booking_status === 'completed')
    .reduce((sum, b) => sum + Number(b.total_cost || 0), 0);

  return (
    <div className="space-y-8">
      {/* Top Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Dashboard Ikhtisar Operasional
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
            Data real-time dari server backend untuk reservasi, verifikasi pembayaran DP, dan kuota 3 acara/hari.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={refreshAdminData}
            disabled={adminLoading}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-border hover:bg-surface-container text-primary text-xs font-semibold px-3.5 py-2.5 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${adminLoading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors"
          >
            <ClipboardList className="w-4 h-4" />
            <span>Kelola Semua Booking</span>
          </Link>
        </div>
      </div>

      {/* METRIC STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Total Reservasi</span>
            <ClipboardList className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-primary font-sans tabular-nums">
            {totalBookings}
          </div>
          <p className="text-[11px] text-slate-muted">Seluruh booking tercatat di database</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Menunggu Konfirmasi</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-sans tabular-nums">
            {pendingCount}
          </div>
          <p className="text-[11px] text-slate-muted">
            {pendingPaymentsCount} bukti bayar menunggu verifikasi
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Kunci Tanggal Sukses</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-800 font-sans tabular-nums">
            {confirmedCount}
          </div>
          <p className="text-[11px] text-slate-muted">Status confirmed di kalender</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Total Pembayaran Terverifikasi</span>
            <DollarSign className="w-4 h-4 text-gold-dark" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-primary font-sans tabular-nums">
            Rp{totalVerifiedRevenue.toLocaleString('id-ID')}
          </div>
          <p className="text-[11px] text-slate-muted tabular-nums">
            Nilai kontrak confirmed: Rp{totalExpectedRevenue.toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {/* RECENT BOOKINGS TABLE */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-border flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-primary">
              Pengajuan Reservasi Terbaru
            </h3>
            <p className="text-xs text-slate-muted">Daftar booking terbaru dari database backend</p>
          </div>
          <Link
            to="/admin/bookings"
            className="text-xs text-primary font-semibold hover:text-gold-dark flex items-center gap-1"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
              <tr>
                <th className="py-3 px-4">Kode Booking</th>
                <th className="py-3 px-4">Nama Pemesan</th>
                <th className="py-3 px-4">Tanggal Acara</th>
                <th className="py-3 px-4">Paket / Layanan</th>
                <th className="py-3 px-4">Total Biaya</th>
                <th className="py-3 px-4">Pembayaran</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminBookings.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-muted">
                    {adminLoading
                      ? 'Memuat data reservasi dari server...'
                      : 'Belum ada pengajuan booking di database.'}
                  </td>
                </tr>
              ) : (
                adminBookings.slice(0, 6).map((b) => (
                  <tr key={b.backend_id || b.id} className="hover:bg-surface-container-low transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-primary">{b.id}</td>
                    <td className="py-3 px-4 font-semibold text-primary">{b.customer_name}</td>
                    <td className="py-3 px-4 tabular-nums">{b.event_date}</td>
                    <td className="py-3 px-4 truncate max-w-[180px]">{b.selected_service_name}</td>
                    <td className="py-3 px-4 font-sans tabular-nums font-bold text-primary">
                      Rp{Number(b.total_cost || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 font-sans tabular-nums font-semibold text-emerald-800">
                      Rp{Number(b.dp_amount || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge type={b.booking_status} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to="/admin/bookings"
                        className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-[11px]"
                      >
                        Kelola
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

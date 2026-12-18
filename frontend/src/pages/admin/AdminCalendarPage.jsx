import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminCalendarPage() {
  const { adminBookings } = useCatering();
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const formatDateString = (d) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const getDayStats = (dateStr) => {
    const dayAll = adminBookings.filter((b) => b.event_date === dateStr);
    const confirmedCount = dayAll.filter((b) => b.booking_status === 'confirmed').length;
    const pendingCount = dayAll.filter((b) => b.booking_status === 'pending').length;
    const remainingSlots = Math.max(0, 3 - confirmedCount);
    const isAvailable = confirmedCount < 3;
    return { dayAll, confirmedCount, pendingCount, remainingSlots, isAvailable };
  };

  const selectedDayBookings = selectedDateStr
    ? adminBookings.filter((b) => b.event_date === selectedDateStr)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Kalender Kapasitas Operasional (Admin)
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Pantau kuota maksimal 3 booking confirmed per tanggal beserta pengajuan pending langsung dari database.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* CALENDAR (Col 8) */}
        <div className="lg:col-span-8 bg-white border border-slate-border rounded-xl shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-primary">
              {monthNames[month]} <span className="font-sans tabular-nums font-extrabold">{year}</span>
            </h2>
            <div className="flex items-center gap-2">
              <button type="button" onClick={prevMonth} className="p-2 border rounded hover:bg-slate-50 cursor-pointer">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button type="button" onClick={nextMonth} className="p-2 border rounded hover:bg-slate-50 cursor-pointer">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs uppercase text-slate-muted border-b pb-2">
            <span className="text-rose-600">Min</span>
            <span>Sen</span>
            <span>Sel</span>
            <span>Rab</span>
            <span>Kam</span>
            <span>Jum</span>
            <span>Sab</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: firstDayIndex }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-20 bg-slate-50 opacity-40 rounded"></div>
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = formatDateString(dayNum);
              const { confirmedCount, pendingCount, remainingSlots, isAvailable } = getDayStats(dateStr);
              const isSelected = selectedDateStr === dateStr;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDateStr(dateStr)}
                  className={`h-20 p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    !isAvailable
                      ? 'bg-rose-50 border-rose-300'
                      : confirmedCount > 0
                        ? 'bg-amber-50/70 border-amber-300'
                        : pendingCount > 0
                          ? 'bg-sky-50/60 border-sky-200'
                          : 'bg-white hover:bg-slate-50 border-slate-border'
                  } ${isSelected ? 'ring-2 ring-primary font-bold' : ''}`}
                >
                  <div className="flex justify-between items-center tabular-nums">
                    <span className="text-xs font-bold text-primary">{dayNum}</span>
                    <span className="text-[10px] font-bold">
                      {confirmedCount}/3
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    {pendingCount > 0 && (
                      <span className="text-[9px] font-semibold text-sky-700 block leading-none">
                        {pendingCount} Pending
                      </span>
                    )}
                    <span
                      className={`text-[9px] font-semibold block leading-tight ${
                        !isAvailable
                          ? 'text-rose-700'
                          : confirmedCount > 0
                            ? 'text-amber-800'
                            : 'text-emerald-700'
                      }`}
                    >
                      {!isAvailable
                        ? 'PENUH (3/3)'
                        : confirmedCount === 0
                          ? 'Tersedia'
                          : `Sisa ${remainingSlots}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* SIDE DETAIL FOR SELECTED DAY (Col 4) */}
        <div className="lg:col-span-4 bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="font-serif text-lg font-bold text-primary border-b pb-3">
            Jadwal Resepsi pada Tanggal
          </h3>

          {selectedDateStr ? (
            <div className="space-y-4">
              <div className="p-3 rounded bg-surface-container text-xs">
                <span className="text-slate-muted block font-semibold">Tanggal Terpilih:</span>
                <span className="font-sans tabular-nums text-base font-extrabold text-primary">
                  {selectedDateStr}
                </span>
              </div>

              {selectedDayBookings.length > 0 ? (
                <div className="space-y-3">
                  {selectedDayBookings.map((b) => (
                    <div key={b.backend_id || b.id} className="p-3 rounded-lg border border-slate-border space-y-1.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-mono font-bold text-primary">{b.id}</span>
                        <StatusBadge type={b.booking_status} size="sm" />
                      </div>
                      <p className="font-semibold text-primary">
                        {b.customer_name} ({b.customer_phone})
                      </p>
                      <p className="text-slate-muted truncate">{b.selected_service_name}</p>
                      <p className="text-[11px] text-emerald-800 font-sans tabular-nums font-semibold">
                        DP: Rp{Number(b.dp_amount || 0).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                  <Link
                    to="/admin/bookings"
                    className="block text-center w-full py-2 rounded bg-primary text-white text-xs font-semibold hover:bg-navy-dark"
                  >
                    Kelola di Manajemen Booking
                  </Link>
                </div>
              ) : (
                <p className="text-xs text-slate-muted py-6 text-center">
                  Belum ada booking yang terjadwal pada tanggal ini.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-muted py-8 text-center">
              Klik salah satu tanggal pada kalender untuk memeriksa rincian reservasi.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

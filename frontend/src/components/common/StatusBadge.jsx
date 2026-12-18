import React from 'react';

export default function StatusBadge({ type, label, size = 'md' }) {
  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 tracking-wider',
    md: 'text-xs px-2.5 py-1 tracking-wide',
    lg: 'text-sm px-3.5 py-1.5'
  };

  const typeStyles = {
    // Booking lifecycle
    available: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    full: 'bg-rose-50 text-rose-800 border border-rose-200',
    limited: 'bg-amber-50 text-amber-800 border border-amber-200',
    pending: 'bg-amber-50 text-amber-900 border border-amber-300',
    confirmed: 'bg-emerald-50 text-emerald-900 border border-emerald-300',
    completed: 'bg-sky-50 text-sky-900 border border-sky-300',
    cancelled: 'bg-rose-50 text-rose-900 border border-rose-200',
    closed: 'bg-slate-100 text-slate-700 border border-slate-200',

    // Recommendation budget tags
    within_budget: 'bg-emerald-50 text-emerald-900 border border-emerald-300 font-semibold',
    above_budget: 'bg-amber-50 text-amber-900 border border-amber-300 font-semibold',

    // Package highlights
    bestseller: 'bg-gold-soft text-navy-dark border border-gold-dark/40 font-bold',
    luxury: 'bg-navy-dark text-gold-light border border-gold/30 font-serif',
  };

  const defaultLabels = {
    pending: 'Menunggu Verifikasi',
    confirmed: 'Terkonfirmasi',
    completed: 'Acara Selesai',
    cancelled: 'Dibatalkan',
    available: 'Tersedia',
    limited: 'Terbatas',
    full: 'Penuh',
  };

  const resolvedStyle = typeStyles[type] || 'bg-slate-100 text-slate-800 border border-slate-200';
  const displayLabel = label || defaultLabels[type] || type;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-sans font-semibold uppercase rounded-full ${sizeClasses[size]} ${resolvedStyle}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70"></span>
      {displayLabel}
    </span>
  );
}

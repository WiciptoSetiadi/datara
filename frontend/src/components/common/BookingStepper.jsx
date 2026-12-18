import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function BookingStepper({ currentStep = 1, packageCode = '' }) {
  const { selectedConfig } = useCatering();

  // Paket tetap (Wedding Package All-In & Tambahan Mandiri) tidak melalui tahap Susun Menu / Ringkasan
  const isDirectFixedFlow =
    currentStep >= 4 &&
    (Boolean(selectedConfig?.is_bundle) || selectedConfig?.config_type === 'standalone_addon');

  const steps = isDirectFixedFlow
    ? [
        {
          step: 1,
          logicalStep: 1,
          label: selectedConfig?.is_bundle ? 'Wedding Package' : 'Pilih Paket',
          to: selectedConfig?.is_bundle ? '/wedding-package' : '/menu',
        },
        { step: 2, logicalStep: 4, label: 'Pilih Tanggal', to: '/calendar' },
        { step: 3, logicalStep: 5, label: 'Formulir & DP', to: '/booking' },
      ]
    : [
        { step: 1, logicalStep: 1, label: 'Pilih Paket', to: '/menu' },
        {
          step: 2,
          logicalStep: 2,
          label: 'Susun Menu',
          to: packageCode ? `/menu/susun/${packageCode}` : '/menu/tambahan',
        },
        { step: 3, logicalStep: 3, label: 'Ringkasan', to: '/menu/ringkasan' },
        { step: 4, logicalStep: 4, label: 'Pilih Tanggal', to: '/calendar' },
        { step: 5, logicalStep: 5, label: 'Formulir & DP', to: '/booking' },
      ];

  return (
    <nav aria-label="Tahapan Pemesanan" className="w-full max-w-5xl mx-auto">
      <ol
        className={`grid gap-2 bg-white border border-slate-border rounded-xl p-2.5 sm:p-3 shadow-sm ${
          isDirectFixedFlow ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-5'
        }`}
      >
        {steps.map((item) => {
          const isCompleted = item.logicalStep < currentStep;
          const isActive = item.logicalStep === currentStep;
          const isClickable = item.logicalStep <= currentStep;

          const content = (
            <div
              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg transition-all ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : isCompleted
                    ? 'bg-surface-container text-primary hover:bg-surface-container-high'
                    : 'text-slate-muted opacity-70'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-gold text-navy-dark'
                    : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-surface-container-high text-slate-muted'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.step}
              </span>
              <span className="text-xs font-semibold truncate">{item.label}</span>
            </div>
          );

          return (
            <li key={item.step}>
              {isClickable ? (
                <Link to={item.to} state={{ fromFlow: true }} className="block">
                  {content}
                </Link>
              ) : (
                content
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

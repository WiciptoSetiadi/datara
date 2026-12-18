import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PackageComparisonTable } from '../components/common/ComparePackagesModal';

const COMPARE_GROUPS = [
  {
    key: 'Paket Prasmanan',
    label: 'Paket Prasmanan',
    subtitle: 'Bandingkan perbedaan kategori menu antar paket Prasmanan.',
    backTo: '/menu',
    backLabel: 'Kembali ke Katalog Paket',
  },
  {
    key: 'Paket Bundling',
    label: 'Wedding Package',
    subtitle: 'Bandingkan paket pernikahan Intimate, Silver, dan Gold.',
    backTo: '/wedding-package',
    backLabel: 'Kembali ke Wedding Package',
  },
];

export default function ComparePackagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const groupParam = searchParams.get('group') || 'Paket Prasmanan';
  const activeGroup =
    COMPARE_GROUPS.find((g) => g.key === groupParam) || COMPARE_GROUPS[0];

  const handleSelectGroup = (key) => {
    setSearchParams({ group: key });
  };

  return (
    <div className="py-10 sm:py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Link
          to={activeGroup.backTo}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-gold-dark"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{activeGroup.backLabel}</span>
        </Link>

        <div className="space-y-2">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary inline-block pb-2 border-b-2 border-gold-accent">
            Bandingkan {activeGroup.label}
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">{activeGroup.subtitle}</p>
        </div>

        {/* Group Switcher */}
        <div className="flex flex-wrap gap-6 border-b border-slate-border">
          {COMPARE_GROUPS.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => handleSelectGroup(g.key)}
              className={`pb-3 px-1 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                activeGroup.key === g.key
                  ? 'text-primary border-primary'
                  : 'text-slate-muted hover:text-primary border-transparent'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <PackageComparisonTable groupKey={activeGroup.key} />
      </div>
    </div>
  );
}

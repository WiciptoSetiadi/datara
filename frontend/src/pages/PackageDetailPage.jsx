import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { DEFAULT_MENU_FALLBACK_IMAGE } from '../services/cateringApi';
import BookingStepper from '../components/common/BookingStepper';
import {
  formatPackageUnit,
  getPackageCoverImage,
  getResolvedPackageStructure,
  getServiceFacilitiesForPackage,
  BROCHURE_INCLUDES,
  BROCHURE_NOTES,
} from '../services/catalog2027Helper';

export default function PackageDetailPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { setCatalogDraft, setSelectedConfig, preferredDate, services } = useCatering();
  const [accordionOpen, setAccordionOpen] = useState(false);

  const resolved = getResolvedPackageStructure(code);

  if (!resolved) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-primary">Paket Tidak Ditemukan</h2>
        <p className="text-sm text-slate-muted">Kode paket {code} tidak tersedia di katalog.</p>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 bg-primary text-white text-sm px-6 py-2.5 rounded-lg font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Katalog Paket</span>
        </Link>
      </div>
    );
  }

  const { pkg, summaryLines, fixedInclusions, selectableComponents } = resolved;
  const facilities = getServiceFacilitiesForPackage(pkg);

  const handleSelectPackage = () => {
    if (pkg.group_name === 'Paket Bundling') {
      const estimatedPortions =
        pkg.code === 'P14' || pkg.code === 'P15'
          ? 350
          : pkg.code === 'P16' || pkg.code === 'P17'
            ? 500
            : 1000;
      const fallbackMenuId = services?.[0]?.menu_id || services?.[0]?.id || 2;
      setCatalogDraft(null);
      setSelectedConfig({
        id: `catalog2027-${pkg.code}`,
        configuration_type: 'bundle',
        config_type: 'catalog_2027',
        package_code: pkg.code,
        package_quantity: 1,
        addons: [],
        title: pkg.name,
        subtitle: 'Wedding Package All-In (Paket Tetap)',
        total_cost: Number(pkg.price),
        portions: estimatedPortions,
        is_bundle: true,
        items: [{ menu_id: fallbackMenuId, slot_index: 1 }],
        components: summaryLines.map((line) => ({
          name: line.countText ? `${line.label} (${line.countText})` : line.label,
          type: 'Wedding Package All-In',
          portions: estimatedPortions,
          price_per_portion: 0,
          subtotal: 0,
        })),
        event_summary: {
          event_type: 'wedding',
          invitation_quantity: Math.max(100, Math.round(estimatedPortions / 1.6)),
          estimated_attendees: estimatedPortions,
          budget: Number(pkg.price),
        },
      });
      if (preferredDate) {
        navigate(`/booking?date=${preferredDate}`);
      } else {
        navigate('/calendar', { state: { fromFlow: true } });
      }
      return;
    }

    setCatalogDraft({
      packageCode: pkg.code,
      quantity: pkg.min_order || 1,
      selections: {},
      addons: {},
    });
    if (selectableComponents.length === 0) {
      navigate('/menu/tambahan');
      return;
    }
    navigate(`/menu/susun/${pkg.code}`);
  };

  return (
    <div className="bg-surface-container-low min-h-screen flex flex-col justify-between">
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Link
          to="/menu"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-gold-dark"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Paket</span>
        </Link>

        {/* Unified 5-Step Progress */}
        <BookingStepper currentStep={1} packageCode={pkg.code} />

        {/* 2-Column Package Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Food Photo */}
          <div className="lg:col-span-5">
            <div className="w-full aspect-[4/3] rounded-xl overflow-hidden border border-slate-border bg-white shadow-sm">
              <img
                src={getPackageCoverImage(pkg) || DEFAULT_MENU_FALLBACK_IMAGE}
                alt={pkg.name}
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                }}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right: Specs & Category Breakdown */}
          <div className="lg:col-span-7 space-y-6">
            <div className="pb-6 border-b border-slate-border space-y-3">
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary inline-block border-b-2 border-gold-accent pb-1">
                {pkg.name}
              </h1>
              <div className="flex flex-wrap items-baseline gap-3 font-sans tabular-nums">
                <span className="text-2xl sm:text-3xl font-extrabold text-primary">
                  Rp{pkg.price.toLocaleString('id-ID')} {formatPackageUnit(pkg.unit)}
                </span>
                <span className="text-sm text-slate-muted">
                  Min. {pkg.min_order} {pkg.unit.replace(/^per\s+/i, '')}
                  {pkg.capacity ? ` • Kapasitas ${pkg.capacity} ${pkg.capacity_unit || 'orang'}` : ''}
                </span>
              </div>
            </div>

            {summaryLines.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-serif text-lg font-bold text-primary">Isi paket</h2>
                <div className="bg-white border border-slate-border rounded-xl divide-y divide-slate-border">
                  {summaryLines.map((line, idx) => (
                    <div key={idx} className="px-4 py-3 flex items-center justify-between gap-4 text-sm">
                      <span className="text-primary font-medium">{line.label}</span>
                      <span className="text-xs font-semibold text-slate-muted shrink-0">
                        {line.countText}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {fixedInclusions.length > 0 && (
              <section className="space-y-1.5">
                <h2 className="font-serif text-lg font-bold text-primary">Sudah termasuk</h2>
                <p className="text-sm text-slate-muted">{fixedInclusions.join(', ')}.</p>
              </section>
            )}

            {/* Accordion: Layanan termasuk */}
            <div className="border border-slate-border rounded-xl bg-white overflow-hidden">
              <button
                type="button"
                aria-expanded={accordionOpen}
                onClick={() => setAccordionOpen((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <span className="text-sm font-semibold text-primary">Layanan termasuk</span>
                <ChevronDown
                  className={`w-5 h-5 text-slate-muted transition-transform ${
                    accordionOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {accordionOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-slate-border text-sm text-slate-muted space-y-4">
                  <ul className="list-disc pl-5 space-y-1.5">
                    {facilities.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      Fasilitas Gratis Resmi (Includes):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-on-surface">
                      {BROCHURE_INCLUDES.map((inc) => (
                        <div key={inc} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{inc}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-muted">
                    <p className="font-bold text-primary">Catatan Operasional:</p>
                    {BROCHURE_NOTES.map((note, idx) => (
                      <p key={idx}>• {note}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-slate-muted">
              <p>Menu di luar daftar bisa ditanyakan ke admin atau melalui asisten virtual Reza.</p>
              <Link
                to="/menu/bandingkan"
                className="inline-block font-semibold text-primary underline underline-offset-4 hover:text-gold-dark"
              >
                Bandingkan dengan paket lain
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-0 z-30 w-full bg-white border-t border-slate-border shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="font-sans tabular-nums">
            <span className="text-xs text-slate-muted block">Harga paket</span>
            <span className="text-lg font-extrabold text-primary">
              Rp{pkg.price.toLocaleString('id-ID')} {formatPackageUnit(pkg.unit)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSelectPackage}
            className="h-12 px-6 sm:px-8 bg-primary hover:bg-navy-dark text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Pilih Paket Ini</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

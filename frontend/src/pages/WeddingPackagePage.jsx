import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Info, Scale } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { CATALOG_2027_COMPONENTS } from '../data/catalog2027Data';
import {
  BROCHURE_INCLUDES,
  BROCHURE_NOTES,
  getPackageByCode,
} from '../services/catalog2027Helper';

function GoldDiamondIcon({ className = 'w-3 h-3 shrink-0', color = '#d4a234' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill={color}
      className={className}
      aria-hidden="true"
    >
      <path d="M8 1L15 8L8 15L1 8Z" />
    </svg>
  );
}

const WEDDING_TIERS = [
  {
    key: 'intimate',
    tierLabel: 'INTIMATE',
    subtitle: 'Cocok untuk resepsi hangat & intim (~350 porsi)',
    priceLabel: 'Rp18.000.000',
    codeA: 'P14',
    codeB: 'P15',
    borderClass: 'border-2 border-[#b45309]/55 hover:border-[#b45309]',
    topBarClass: 'bg-gradient-to-r from-[#7c2d12] via-[#b45309] to-[#d97706] text-white',
    toggleActiveClass: 'bg-[#9a3412] text-white',
    ctaClass: 'bg-[#9a3412] hover:bg-[#7c2d12] text-white',
    ringHighlight: '',
  },
  {
    key: 'silver',
    tierLabel: 'SILVER',
    subtitle: 'Paling seimbang untuk resepsi gedung (~500 porsi)',
    priceLabel: 'Rp25.000.000',
    codeA: 'P16',
    codeB: 'P17',
    borderClass: 'border-2 border-slate-400 hover:border-slate-600',
    topBarClass: 'bg-gradient-to-r from-slate-700 via-slate-500 to-slate-400 text-white',
    toggleActiveClass: 'bg-slate-700 text-white',
    ctaClass: 'bg-primary hover:bg-navy-dark text-white',
    ringHighlight: 'shadow-md',
  },
  {
    key: 'gold',
    tierLabel: 'GOLD',
    subtitle: 'Resepsi megah kapasitas besar (~1.000 porsi)',
    priceLabel: 'Rp42.000.000',
    codeA: 'P18',
    codeB: 'P19',
    borderClass: 'border-2 border-gold-dark hover:border-gold',
    topBarClass: 'bg-gradient-to-r from-primary via-[#9a7317] to-gold text-white',
    toggleActiveClass: 'bg-primary text-gold-light',
    ctaClass: 'bg-gold hover:bg-gold-dark text-navy-dark',
    ringHighlight: 'ring-2 ring-gold/25 shadow-lg',
  },
];

function getRawBundleItems(packageCode) {
  return CATALOG_2027_COMPONENTS.filter((c) => c.package_code === packageCode)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((c) => {
      const qtyText = c.qty_pax ? `${c.qty_pax} pax` : '';
      return {
        id: c.id,
        label: c.label,
        qtyText,
        isBuffet: c.component_type === 'PAKET',
      };
    });
}

export default function WeddingPackagePage() {
  const navigate = useNavigate();
  const { setSelectedConfig, setCatalogDraft, preferredDate, services } = useCatering();

  // Track active variant ('A' | 'B') independently per tier
  const [variants, setVariants] = useState({
    intimate: 'A',
    silver: 'A',
    gold: 'A',
  });

  const handleChooseTier = (pkgCode) => {
    const pkg = getPackageByCode(pkgCode);
    if (!pkg) return;

    const rawItems = getRawBundleItems(pkg.code);
    const estimatedPortions =
      pkg.code === 'P14' || pkg.code === 'P15'
        ? 350
        : pkg.code === 'P16' || pkg.code === 'P17'
          ? 500
          : 1000;
    const fallbackMenuId = services?.[0]?.menu_id || services?.[0]?.id || 2;

    // Sesuai brosur: *Tidak berlaku kombinasi pada paket bundling -> langsung ke penjadwalan/checkout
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
      components: rawItems.map((item) => ({
        name: item.qtyText ? `${item.label} (${item.qtyText})` : item.label,
        type: item.isBuffet ? 'Prasmanan Utama' : 'Gubokan / Pelengkap',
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
  };

  return (
    <div className="py-10 sm:py-14 bg-surface-container-low min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-block">
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
              Wedding Package All-In
            </h1>
            <div className="h-[2px] w-full bg-gold-accent mt-2"></div>
          </div>
          <p className="text-sm sm:text-base text-slate-muted leading-relaxed">
            Bandingkan tiga tingkatan paket pernikahan resmi Reza Catering (<strong className="text-primary">Intimate, Silver, dan Gold</strong>). Paket bersifat <strong className="text-primary">All-In Tetap</strong> (tidak berlaku kombinasi/susun menu), sehingga setelah memilih Paket A atau B Anda langsung diarahkan ke pilih tanggal atau formulir pengajuan DP.
          </p>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm">
            <Link
              to="/menu/bandingkan?group=Paket+Bundling"
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-gold-dark underline-offset-4 hover:underline"
            >
              <Scale className="w-4 h-4 text-gold-dark" />
              <span>Bandingkan Tabel Wedding Package</span>
            </Link>
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-gold-dark underline-offset-4 hover:underline"
            >
              <Sparkles className="w-4 h-4 text-gold-dark" />
              <span>Cari Paket Sesuai Anggaran</span>
            </Link>
          </div>
        </div>

        {/* 3-Column Subscription-Style Tier Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
          {WEDDING_TIERS.map((tier) => {
            const activeVar = variants[tier.key] || 'A';
            const activeCode = activeVar === 'A' ? tier.codeA : tier.codeB;
            const items = getRawBundleItems(activeCode);

            return (
              <article
                key={tier.key}
                className={`bg-white rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl ${tier.borderClass} ${tier.ringHighlight}`}
              >
                <div>
                  {/* Tier Header Strip (Bronze / Silver / Gold matching brochure) */}
                  <div className={`px-6 py-4 ${tier.topBarClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-serif text-2xl font-bold tracking-wide">
                        {tier.tierLabel}
                      </h2>
                      <span className="text-xs font-semibold opacity-95">
                        Paket {activeVar}
                      </span>
                    </div>
                    <p className="text-xs opacity-90 mt-0.5">{tier.subtitle}</p>
                  </div>

                  <div className="p-6 space-y-5">
                    {/* Price */}
                    <div className="space-y-1 font-sans tabular-nums">
                      <span className="text-xs text-slate-muted block">Harga Paket Tetap</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-primary">
                          {tier.priceLabel}
                        </span>
                        <span className="text-xs text-slate-muted">/ paket</span>
                      </div>
                    </div>

                    {/* Paket A vs Paket B Segmented Switch */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-container border border-slate-border gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setVariants((prev) => ({ ...prev, [tier.key]: 'A' }))
                          }
                          className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            activeVar === 'A'
                              ? tier.toggleActiveClass
                              : 'text-slate-muted hover:text-primary'
                          }`}
                        >
                          Paket A (Ekonomis 1)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setVariants((prev) => ({ ...prev, [tier.key]: 'B' }))
                          }
                          className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            activeVar === 'B'
                              ? tier.toggleActiveClass
                              : 'text-slate-muted hover:text-primary'
                          }`}
                        >
                          Paket B (Ekonomis 2)
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-muted leading-snug">
                        {activeVar === 'A'
                          ? 'Memakai Prasmanan Ekonomis 1 (5 kategori menu, tanpa lauk Aneka Ikan).'
                          : 'Memakai Prasmanan Ekonomis 2 (6 kategori menu, tambahan 1 lauk Aneka Ikan).'}
                      </p>
                    </div>

                    {/* Full Live Breakdown for Selected Variant */}
                    <div className="space-y-2.5 pt-3 border-t border-slate-border">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        Rincian Isi Paket {activeVar}:
                      </p>
                      <ul className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {items.map((item) => (
                          <li
                            key={item.id}
                            className="py-2 flex items-center justify-between gap-2"
                          >
                            <span className="inline-flex items-center gap-2.5 text-on-surface">
                              <GoldDiamondIcon className="w-3 h-3 shrink-0" />
                              <span className={item.isBuffet ? 'font-bold text-primary' : 'font-medium'}>
                                {item.label}
                              </span>
                            </span>
                            {item.qtyText && (
                              <span className="font-sans tabular-nums text-xs font-bold text-primary bg-surface-container px-2 py-0.5 rounded shrink-0">
                                {item.qtyText}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="p-6 pt-4 border-t border-slate-border bg-surface-container-low space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleChooseTier(activeCode)}
                    className={`w-full py-3.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer ${tier.ctaClass}`}
                  >
                    <span>
                      {preferredDate
                        ? `Pilih Paket ${activeVar} & Lanjut Formulir DP`
                        : `Pilih Paket ${activeVar} & Pilih Tanggal`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <Link
                    to={`/menu/paket/${activeCode}`}
                    className="block w-full text-center py-2 text-xs font-semibold text-primary hover:text-gold-dark underline-offset-4 hover:underline"
                  >
                    Lihat Detail Lengkap Paket {tier.tierLabel} {activeVar}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Brochure Includes & Bundle Policy Card — High-Contrast Navy & Gold Message Banner */}
        <div className="bg-gradient-to-br from-primary via-navy-light to-primary text-white border-2 border-gold-accent/70 rounded-2xl p-6 sm:p-8 shadow-lg grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-light block">
                Jaminan Layanan Resmi Reza Catering
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-white">
                Sudah Termasuk Fasilitas Lengkap (Includes)
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-100">
              {BROCHURE_INCLUDES.map((inc) => (
                <div key={inc} className="flex items-center gap-2.5">
                  <GoldDiamondIcon color="#eec063" className="w-3 h-3 shrink-0" />
                  <span className="font-medium">{inc}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-xl bg-white/10 border border-gold-accent/40 space-y-2 text-xs text-slate-200 leading-relaxed">
            <div className="flex items-center gap-2 text-gold-light font-bold">
              <Info className="w-4 h-4 text-gold-accent shrink-0" />
              <span>Ketentuan Resmi Wedding Package</span>
            </div>
            <p>• Tidak berlaku kombinasi pada paket bundling.</p>
            <p>• Program bonus transaksi Rp30 Juta / Rp50 Juta tidak termasuk ke dalam paket bundling.</p>
            {BROCHURE_NOTES.map((note, i) => (
              <p key={i}>• {note}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

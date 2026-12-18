import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Sparkles, Scale, Plus, Minus } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { DEFAULT_MENU_FALLBACK_IMAGE } from '../services/cateringApi';
import AiRecommendationShelves from '../components/common/AiRecommendationShelves';
import {
  PACKAGE_GROUP_TABS,
  formatPackageUnit,
  getPackageCoverImage,
  getResolvedPackageStructure,
} from '../services/catalog2027Helper';

function GoldDiamondIcon({ className = 'w-2.5 h-2.5 shrink-0' }) {
  return (
    <svg viewBox="0 0 16 16" fill="#d4a234" className={className} aria-hidden="true">
      <path d="M8 1L15 8L8 15L1 8Z" />
    </svg>
  );
}

export default function MenuPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || 'Paket Prasmanan';
  const activeTab = PACKAGE_GROUP_TABS.some((t) => t.key === tabParam)
    ? tabParam
    : 'Paket Prasmanan';
  const [addonSubTab, setAddonSubTab] = useState('tumpeng'); // 'tumpeng' | 'snack'
  const [standaloneItems, setStandaloneItems] = useState({});

  const {
    catalogDraft,
    setCatalogDraft,
    preferredDate,
    setSelectedConfig,
    services,
    packages2027,
    snackBox2027,
    trackAiClick,
    showFeedback,
  } = useCatering();

  const handleTabChange = (tabKey) => {
    setSearchParams(tabKey === 'Paket Prasmanan' ? {} : { tab: tabKey });
  };

  const handleChoosePackage = (pkg) => {
    trackAiClick(pkg.name);
    const resolved = getResolvedPackageStructure(pkg.code);
    const defaultQty = pkg.min_order || 1;
    const initialSelections = {};

    setCatalogDraft({
      packageCode: pkg.code,
      quantity: defaultQty,
      selections: initialSelections,
      addons: catalogDraft?.addons || {},
    });

    if (!resolved || resolved.selectableComponents.length === 0) {
      navigate('/menu/tambahan');
      return;
    }
    navigate(`/menu/susun/${pkg.code}`);
  };

  const handleToggleAddonStandalone = (addonKey, item, step, minOrder) => {
    trackAiClick(item.name);
    setStandaloneItems((prev) => {
      const currentQty = Number(prev[addonKey]?.qty || 0);
      const nextQty = currentQty === 0 ? minOrder : currentQty + step;
      return {
        ...prev,
        [addonKey]: {
          key: addonKey,
          name: item.name,
          price: item.price,
          unit: item.unit,
          min_order: minOrder,
          step,
          qty: nextQty,
        },
      };
    });
  };

  const handleDecreaseAddonStandalone = (addonKey, step, minOrder) => {
    setStandaloneItems((prev) => {
      if (!prev[addonKey]) return prev;
      const currentQty = Number(prev[addonKey].qty || 0);
      const nextQty = currentQty - step < minOrder ? 0 : currentQty - step;
      const next = { ...prev };
      if (nextQty <= 0) {
        delete next[addonKey];
      } else {
        next[addonKey] = { ...next[addonKey], qty: nextQty };
      }
      return next;
    });
  };

  const visiblePackages = packages2027.filter((p) => p.group_name === activeTab);
  const tumpengPackages = packages2027.filter((p) => p.group_name === 'Nasi Tumpeng');

  const standaloneList = Object.values(standaloneItems).filter((i) => Number(i.qty) > 0);
  const standaloneTotal = standaloneList.reduce(
    (sum, i) => sum + Number(i.price || 0) * Number(i.qty || 0),
    0
  );

  const handleCheckoutStandalone = () => {
    if (standaloneList.length === 0) {
      showFeedback({
        type: 'error',
        title: 'Belum Ada Item Dipilih',
        message: 'Silakan pilih minimal 1 Nasi Tumpeng atau Kue & Snack Box terlebih dahulu.',
      });
      return;
    }

    const totalPortions = standaloneList.reduce((sum, i) => sum + Number(i.qty || 0), 0);
    const fallbackMenuId = services?.[0]?.menu_id || services?.[0]?.id || 2;
    const summaryTitle =
      standaloneList.length === 1
        ? `${standaloneList[0].name} (${standaloneList[0].qty} ${standaloneList[0].unit?.replace(/^per\s+/i, '') || 'pcs'})`
        : `Pesanan Tambahan Mandiri (${standaloneList.length} Item)`;

    setSelectedConfig({
      id: `standalone-${Date.now()}`,
      configuration_type: 'custom',
      config_type: 'standalone_addon',
      addons: standaloneList.map((a) => ({
        package_code: typeof a.code === 'string' && a.code.startsWith('P') ? a.code : undefined,
        menu_id: Number.isInteger(Number(a.menu_id || a.id)) && Number(a.menu_id || a.id) > 0 ? Number(a.menu_id || a.id) : undefined,
        name: a.name,
        qty: Number(a.qty),
      })),
      title: summaryTitle,
      subtitle: 'Pesanan Mandiri (Nasi Tumpeng / Snack Box)',
      total_cost: standaloneTotal,
      portions: Math.max(10, totalPortions),
      is_bundle: false,
      items: [{ menu_id: fallbackMenuId, slot_index: 1 }],
      components: standaloneList.map((a) => ({
        name: `${a.name} (${a.qty} ${a.unit?.replace(/^per\s+/i, '') || 'pcs'})`,
        type: 'Pesanan Mandiri',
        portions: a.qty,
        price_per_portion: a.price,
        subtotal: a.price * a.qty,
      })),
      event_summary: {
        event_type: 'non_wedding',
        invitation_quantity: Math.max(100, totalPortions),
        estimated_attendees: Math.max(10, totalPortions),
        budget: standaloneTotal,
      },
    });

    if (preferredDate) {
      navigate(`/booking?date=${preferredDate}`);
    } else {
      navigate('/calendar', { state: { fromFlow: true } });
    }
  };

  return (
    <div className="py-10 sm:py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <section className="space-y-3">
          <div className="inline-block">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary tracking-tight">
              Paket Catering
            </h1>
            <div className="h-[2px] w-full bg-gold-accent mt-2"></div>
          </div>
          <p className="text-sm sm:text-base text-slate-muted">
            Pilih paket, lalu susun menu sesuai kebutuhan acara Anda.
          </p>
        </section>

        {/* Category Tabs + Helper Links */}
        <section className="space-y-4">
          <div
            role="tablist"
            aria-label="Kategori Paket"
            className="flex flex-wrap items-center gap-4 sm:gap-7 border-b border-slate-border"
          >
            {PACKAGE_GROUP_TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTabChange(tab.key)}
                  className={`min-h-[46px] px-1 text-sm sm:text-base border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'font-semibold text-primary border-primary'
                      : 'text-slate-muted hover:text-primary border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {activeTab === 'Paket Prasmanan' && (
              <Link
                to="/menu/bandingkan?group=Paket+Prasmanan"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-gold-dark underline-offset-4 hover:underline"
              >
                <Scale className="w-4 h-4 text-gold-dark" />
                <span>Bandingkan Paket Prasmanan</span>
              </Link>
            )}
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-gold-dark underline-offset-4 hover:underline"
            >
              <Sparkles className="w-4 h-4 text-gold-dark" />
              <span>Cari paket sesuai anggaran</span>
            </Link>
          </div>
        </section>

        {/* 3 Rak AI Rekomendasi Click-Item (3 Tab Interaktif) */}
        <AiRecommendationShelves
          actionLabel="Lihat / Pilih"
          onSelectItem={(item) => {
            const nameLower = String(item.nama_item || '').toLowerCase();
            const matchedPkg = packages2027.find((p) => p.name.toLowerCase() === nameLower);
            if (matchedPkg) {
              if (matchedPkg.group_name === 'Paket Bundling') {
                navigate('/wedding-package');
              } else if (matchedPkg.group_name === 'Nasi Tumpeng') {
                setAddonSubTab('tumpeng');
                setSearchParams({ tab: 'Tambahan' });
              } else {
                handleChoosePackage(matchedPkg);
              }
              return;
            }
            const matchedSnack = snackBox2027.find((s) => s.name.toLowerCase() === nameLower);
            if (matchedSnack) {
              setAddonSubTab('snack');
              setSearchParams({ tab: 'Tambahan' });
              return;
            }
            setSearchParams({ tab: 'Tambahan' });
          }}
        />

        {/* PACKAGE CARDS GRID OR TAMBAHAN VIEW */}
        {activeTab !== 'Tambahan' ? (
          <section aria-label={`Daftar ${activeTab}`} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visiblePackages.map((pkg) => {
                const resolved = getResolvedPackageStructure(pkg.code);
                const allCardItems = [
                  ...(resolved?.summaryLines || []).map((l) => l.label),
                  ...(resolved?.fixedInclusions || []),
                ];

                return (
                  <article
                    key={pkg.code}
                    className="bg-white border border-slate-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                  >
                    <div className="aspect-[4/3] w-full bg-surface-container overflow-hidden border-b border-slate-border">
                      <img
                        src={getPackageCoverImage(pkg) || DEFAULT_MENU_FALLBACK_IMAGE}
                        alt={pkg.name}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <h2 className="font-serif text-xl font-bold text-primary">
                          {pkg.name}
                        </h2>

                        <div className="mt-2 flex items-baseline gap-1.5 font-sans tabular-nums">
                          <span className="text-2xl font-extrabold text-primary">
                            Rp{pkg.price.toLocaleString('id-ID')}
                          </span>
                          <span className="text-xs sm:text-sm text-slate-muted">
                            {formatPackageUnit(pkg.unit)}
                          </span>
                        </div>

                        <p className="text-xs text-slate-muted mt-1 font-sans tabular-nums">
                          Min. {pkg.min_order} {pkg.unit.replace(/^per\s+/i, '')}
                          {pkg.capacity ? ` • Kapasitas ${pkg.capacity} ${pkg.capacity_unit || 'orang'}` : ''}
                        </p>

                        {allCardItems.length > 0 && (
                          <ul className="mt-4 pt-3 border-t border-slate-border grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm text-on-surface">
                            {allCardItems.map((label, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <GoldDiamondIcon className="w-2.5 h-2.5 shrink-0 mt-1.5" />
                                <span className="leading-snug">{label}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <Link
                          to={`/menu/paket/${pkg.code}`}
                          className="flex-1 inline-flex items-center justify-center min-h-[46px] px-4 rounded-lg border border-primary text-primary bg-white hover:bg-surface-container text-sm font-semibold transition-colors"
                        >
                          Lihat Detail
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleChoosePackage(pkg)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 rounded-lg bg-primary hover:bg-navy-dark text-white text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <span>Pilih Paket</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="text-xs sm:text-sm text-slate-muted">
              Harga sesuai brosur resmi Reza Catering 2027. Total akhir dikonfirmasi admin.
            </p>
          </section>
        ) : (
          /* TAB TAMBAHAN MANDIRI (TANPA PAKET): NASI TUMPENG, KUE & SNACK BOX */
          <section className="space-y-6">
            <div className="bg-white border border-slate-border rounded-xl p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-border pb-3">
                <div className="flex flex-wrap gap-6">
                  {[
                    { key: 'tumpeng', label: `Nasi Tumpeng (${tumpengPackages.length})` },
                    { key: 'snack', label: `Kue & Snack Box (${snackBox2027.length})` },
                  ].map((sub) => (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => setAddonSubTab(sub.key)}
                      className={`pb-2 text-sm sm:text-base border-b-2 -mb-[13px] transition-colors cursor-pointer ${
                        addonSubTab === sub.key
                          ? 'text-primary font-semibold border-primary'
                          : 'text-slate-muted hover:text-primary border-transparent'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs text-slate-muted">
                  Dapat dipesan langsung tanpa paket utama • Menu Joglo tersedia di dalam pilihan paket
                </span>
              </div>

              {addonSubTab === 'tumpeng' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {tumpengPackages.map((pkg, idx) => {
                    const addonKey = `tumpeng-${pkg.code}`;
                    const qty = Number(standaloneItems[addonKey]?.qty || 0);
                    const tierStyles = [
                      {
                        card: 'border-2 border-[#b45309]/50 bg-gradient-to-b from-amber-50/70 to-white',
                        header: 'bg-gradient-to-r from-[#7c2d12] to-[#b45309] text-white',
                        badge: 'Intimate Gathering',
                      },
                      {
                        card: 'border-2 border-primary/70 bg-gradient-to-b from-slate-50 to-white',
                        header: 'bg-gradient-to-r from-primary to-navy-light text-white',
                        badge: 'Paling Populer',
                      },
                      {
                        card: 'border-2 border-gold-dark bg-gradient-to-b from-[#fdf8eb] to-white',
                        header: 'bg-gradient-to-r from-primary via-[#9a7317] to-gold text-white',
                        badge: 'Kapasitas Besar',
                      },
                    ][idx % 3];

                    return (
                      <div
                        key={pkg.code}
                        className={`rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${tierStyles.card}`}
                      >
                        <div>
                          <div className={`px-5 py-3.5 ${tierStyles.header}`}>
                            <span className="text-[10px] font-bold uppercase tracking-wider opacity-90 block">
                              {tierStyles.badge}
                            </span>
                            <h3 className="font-serif text-xl font-bold">{pkg.name}</h3>
                          </div>

                          <div className="p-5 space-y-3">
                            <p className="font-sans tabular-nums text-2xl font-extrabold text-primary">
                              Rp{pkg.price.toLocaleString('id-ID')}
                            </p>
                            <p className="text-xs text-slate-muted">
                              Untuk <strong>{pkg.capacity} {pkg.capacity_unit || 'orang'}</strong> • {formatPackageUnit(pkg.unit)}
                            </p>
                            <ul className="pt-2 border-t border-slate-border space-y-1.5 text-xs text-on-surface">
                              <li className="flex items-start gap-2">
                                <GoldDiamondIcon className="w-2.5 h-2.5 shrink-0 mt-1" />
                                <span>Tumpeng nasi kuning hias lengkap lauk Nusantara</span>
                              </li>
                              <li className="flex items-start gap-2">
                                <GoldDiamondIcon className="w-2.5 h-2.5 shrink-0 mt-1" />
                                <span>Dapat dipesan satuan tanpa paket prasmanan</span>
                              </li>
                            </ul>
                          </div>
                        </div>

                        <div className="px-5 py-4 border-t border-slate-border bg-white/80 flex items-center justify-between">
                          <Link
                            to={`/menu/paket/${pkg.code}`}
                            className="text-xs font-semibold text-primary hover:text-gold-dark underline"
                          >
                            Lihat Detail
                          </Link>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={`Kurangi ${pkg.name}`}
                              disabled={qty === 0}
                              onClick={() => handleDecreaseAddonStandalone(addonKey, 1, 1)}
                              className="w-9 h-9 rounded-lg border border-slate-border bg-white flex items-center justify-center text-primary disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-7 text-center font-sans tabular-nums text-sm font-bold text-primary">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah ${pkg.name}`}
                              onClick={() =>
                                handleToggleAddonStandalone(
                                  addonKey,
                                  { name: pkg.name, price: pkg.price, unit: pkg.unit },
                                  1,
                                  1
                                )
                              }
                              className="w-9 h-9 rounded-lg border border-slate-border bg-white flex items-center justify-center text-primary hover:bg-surface-container cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {addonSubTab === 'snack' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {snackBox2027.map((item) => {
                    const addonKey = `snack-${item.id}`;
                    const qty = Number(standaloneItems[addonKey]?.qty || 0);
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between p-3.5 rounded-xl border ${
                          qty > 0 ? 'bg-surface-container border-primary' : 'bg-white border-slate-border'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-sm font-semibold text-primary leading-snug">{item.name}</p>
                          <p className="text-xs text-slate-muted font-sans tabular-nums">
                            Rp{item.price.toLocaleString('id-ID')} {formatPackageUnit(item.unit)} • Min. {item.min_order}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={qty === 0}
                            onClick={() => handleDecreaseAddonStandalone(addonKey, 50, item.min_order)}
                            className="w-8 h-8 rounded-lg border border-slate-border flex items-center justify-center text-primary disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-9 text-center font-sans tabular-nums text-xs font-bold text-primary">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleAddonStandalone(addonKey, item, 50, item.min_order)}
                            className="w-8 h-8 rounded-lg border border-slate-border flex items-center justify-center text-primary cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Standalone Checkout Bar */}
              {standaloneList.length > 0 && (
                <div className="p-4 rounded-xl bg-primary text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 border-gold-accent/70">
                  <div className="font-sans tabular-nums">
                    <span className="text-xs text-gold-light block">
                      {standaloneList.length} item dipilih (Pesanan Mandiri Tanpa Paket Utama)
                    </span>
                    <span className="text-xl font-extrabold">
                      Estimasi Total: Rp{standaloneTotal.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckoutStandalone}
                    className="inline-flex items-center justify-center gap-2 bg-gold hover:bg-gold-dark text-navy-dark font-semibold text-sm px-6 py-3 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <span>Lanjut Pesan Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

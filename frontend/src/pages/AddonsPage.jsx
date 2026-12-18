import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ArrowRight } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import BookingStepper from '../components/common/BookingStepper';
import NumericInput from '../components/common/NumericInput';
import AiRecommendationShelves from '../components/common/AiRecommendationShelves';
import {
  CATALOG_2027_PACKAGES,
  CATALOG_2027_JOGLO,
  CATALOG_2027_SNACK_BOX,
  formatPackageUnit,
  getPackageByCode,
  getResolvedPackageStructure,
} from '../services/catalog2027Helper';

export default function AddonsPage() {
  const navigate = useNavigate();
  const { catalogDraft, setCatalogDraft, showFeedback } = useCatering();

  const [subTab, setSubTab] = useState('joglo'); // 'joglo' | 'tumpeng' | 'snack'
  const [jogloPriceFilter, setJogloPriceFilter] = useState('all');

  const pkg = getPackageByCode(catalogDraft?.packageCode || 'P01');
  const resolved = pkg ? getResolvedPackageStructure(pkg.code) : null;
  const hasSelectableMenus = (resolved?.selectableComponents?.length || 0) > 0;
  const addons = catalogDraft?.addons || {};
  const tumpengPackages = CATALOG_2027_PACKAGES.filter((p) => p.group_name === 'Nasi Tumpeng');

  const jogloPriceChips = [
    { key: 'all', label: 'Semua' },
    { key: '6000', label: 'Rp6.000' },
    { key: '9000', label: 'Rp9.000' },
    { key: '12000', label: 'Rp12.000' },
    { key: '15000', label: 'Rp15.000' },
    { key: '18000', label: 'Rp18.000' },
    { key: '2500000', label: 'Rp2.500.000' },
  ];

  const filteredJoglos =
    jogloPriceFilter === 'all'
      ? CATALOG_2027_JOGLO
      : CATALOG_2027_JOGLO.filter((j) => String(j.price) === jogloPriceFilter);

  const adjustAddon = (addonKey, item, delta, minOrder) => {
    setCatalogDraft((prev) => {
      const base = prev || {
        packageCode: pkg?.code || 'P01',
        quantity: pkg?.min_order || 150,
        selections: {},
        addons: {},
      };
      const currentQty = Number(base.addons?.[addonKey]?.qty || 0);
      let nextQty = currentQty;
      if (delta > 0) {
        nextQty = currentQty === 0 ? minOrder : currentQty + delta;
      } else {
        nextQty = currentQty + delta < minOrder ? 0 : currentQty + delta;
      }

      const nextAddons = { ...base.addons };
      if (nextQty <= 0) {
        delete nextAddons[addonKey];
      } else {
        nextAddons[addonKey] = {
          key: addonKey,
          name: item.name,
          price: item.price,
          unit: item.unit,
          min_order: minOrder,
          step: Math.abs(delta),
          qty: nextQty,
        };
      }
      return { ...base, addons: nextAddons };
    });
  };

  const packageQuantity = catalogDraft?.quantity ?? pkg?.min_order ?? 1;
  const basePackageTotal = pkg ? Number(pkg.price) * (Number(packageQuantity) || 0) : 0;
  const addonsTotal = Object.values(addons).reduce(
    (sum, a) => sum + Number(a.price || 0) * Number(a.qty || 0),
    0
  );
  const grandTotal = basePackageTotal + addonsTotal;

  const handlePackageQuantityChange = (val) => {
    setCatalogDraft((prev) => {
      const base = prev || {
        packageCode: pkg?.code || 'P01',
        quantity: pkg?.min_order || 1,
        selections: {},
        addons: {},
      };
      return { ...base, quantity: val };
    });
  };

  const handleProceedToSummary = () => {
    if (pkg && (Number(packageQuantity) || 0) < pkg.min_order) {
      showFeedback({
        type: 'error',
        title: 'Jumlah Pesanan Kurang dari Minimal',
        message: `Minimal pemesanan untuk ${pkg.name} adalah ${pkg.min_order} ${pkg.unit.replace(/^per\s+/i, '')}.`,
      });
      return;
    }
    navigate('/menu/ringkasan');
  };

  return (
    <div className="bg-surface-container-low min-h-screen flex flex-col justify-between">
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Unified 5-Step Progress & Sub-tabs */}
        <div className="space-y-4">
          <BookingStepper currentStep={2} packageCode={pkg?.code || ''} />

          <div className="border-b border-slate-border flex items-center gap-8 text-sm sm:text-base">
            {hasSelectableMenus && (
              <Link
                to={pkg ? `/menu/susun/${pkg.code}` : '/menu'}
                className="pb-3 text-slate-muted hover:text-primary transition-colors"
              >
                Menu
              </Link>
            )}
            <span className="pb-3 font-semibold text-primary border-b-2 border-primary -mb-px">
              Tambahan
            </span>
            <Link
              to="/menu/ringkasan"
              className="pb-3 text-slate-muted hover:text-primary transition-colors"
            >
              Ringkasan
            </Link>
          </div>
        </div>

        {/* Quantity Adjuster Card for Fixed-Menu Packages (e.g. Menu Tradisional / Nasi Tumpeng) */}
        {pkg && !hasSelectableMenus && (
          <div className="bg-white border border-slate-border rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gold-dark">
                Paket Terpilih (Menu Sudah Termasuk Lengkap)
              </p>
              <p className="font-serif text-lg font-bold text-primary mt-0.5">{pkg.name}</p>
              <p className="text-xs text-slate-muted font-sans tabular-nums">
                Rp{pkg.price.toLocaleString('id-ID')} {formatPackageUnit(pkg.unit)} • Min. {pkg.min_order}{' '}
                {pkg.unit.replace(/^per\s+/i, '')}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <label className="text-xs font-bold text-primary uppercase whitespace-nowrap">
                Jumlah ({pkg.unit.replace(/^per\s+/i, '')}):
              </label>
              <NumericInput
                maxLength={5}
                value={packageQuantity}
                onChange={handlePackageQuantityChange}
                className="w-28 px-3 py-2 rounded-lg border border-slate-border bg-surface-container-low font-sans tabular-nums font-bold text-sm text-primary outline-none focus:border-primary"
              />
            </div>
          </div>
        )}

        {/* Header */}
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-bold text-primary inline-block border-b-2 border-gold-accent pb-1">
            Tambahan (Opsional)
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">
            Tambahkan menu joglo, nasi tumpeng, atau kue &amp; snack box. Jumlah bisa diatur sesuai kebutuhan.
          </p>
        </div>

        {/* AI Cross-Selling Shelf */}
        <AiRecommendationShelves
          seedItems={pkg ? [pkg.name] : []}
          companionOnly
          actionLabel="Tambah"
          onSelectItem={(item) => {
            const needle = String(item.nama_item || '').toLowerCase();
            const jogloMatch = CATALOG_2027_JOGLO.find((j) => j.name.toLowerCase() === needle);
            if (jogloMatch) {
              const minOrd = jogloMatch.min_order || 100;
              adjustAddon(`joglo-${jogloMatch.id}`, jogloMatch, 50, minOrd);
              setSubTab('joglo');
              return;
            }
            const tumpengMatch = tumpengPackages.find((t) => t.name.toLowerCase() === needle);
            if (tumpengMatch) {
              adjustAddon(`pkg-${tumpengMatch.code}`, tumpengMatch, 1, tumpengMatch.min_order || 1);
              setSubTab('tumpeng');
              return;
            }
            const snackMatch = CATALOG_2027_SNACK_BOX.find((s) => s.name.toLowerCase() === needle);
            if (snackMatch) {
              adjustAddon(`snack-${snackMatch.id}`, snackMatch, 50, snackMatch.min_order);
              setSubTab('snack');
            }
          }}
        />

        {/* Sub-tabs: Menu Joglo | Nasi Tumpeng | Kue & Snack Box */}
        <div className="bg-white border border-slate-border rounded-xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap gap-2.5 pb-4 border-b border-slate-border">
            {[
              { key: 'joglo', label: 'Menu Joglo' },
              { key: 'tumpeng', label: 'Nasi Tumpeng' },
              { key: 'snack', label: 'Kue & Snack Box' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  subTab === t.key
                    ? 'bg-primary text-white border border-gold-dark shadow-sm'
                    : 'bg-surface-container-low text-primary border border-slate-border hover:bg-primary hover:text-white hover:border-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === 'joglo' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                {jogloPriceChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setJogloPriceFilter(chip.key)}
                    className={`h-11 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer font-sans tabular-nums ${
                      jogloPriceFilter === chip.key
                        ? 'bg-primary text-white border-2 border-gold-dark shadow-sm'
                        : 'bg-white border border-slate-border text-primary hover:bg-primary hover:text-white hover:border-primary'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredJoglos.map((item) => {
                  const addonKey = `joglo-${item.id}`;
                  const qty = Number(addons[addonKey]?.qty || 0);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${
                        qty > 0 ? 'bg-surface-container border-primary' : 'bg-white border-slate-border'
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <p className="text-sm sm:text-base font-semibold text-primary truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-muted font-sans tabular-nums">
                          Rp{item.price.toLocaleString('id-ID')} {formatPackageUnit(item.unit)} • Min. {item.min_order}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Kurangi ${item.name}`}
                          disabled={qty === 0}
                          onClick={() => adjustAddon(addonKey, item, -50, item.min_order)}
                          className="w-11 h-11 rounded-lg border border-slate-border bg-white flex items-center justify-center text-primary hover:bg-surface-container disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-12 text-center font-sans tabular-nums text-base font-bold text-primary">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${item.name}`}
                          onClick={() => adjustAddon(addonKey, item, 50, item.min_order)}
                          className="w-11 h-11 rounded-lg bg-primary text-white hover:bg-navy-dark flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {subTab === 'tumpeng' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {tumpengPackages.map((tp) => {
                const addonKey = `tumpeng-${tp.code}`;
                const qty = Number(addons[addonKey]?.qty || 0);
                return (
                  <div
                    key={tp.code}
                    className={`p-5 rounded-xl border flex flex-col justify-between space-y-4 ${
                      qty > 0 ? 'bg-surface-container border-primary' : 'bg-white border-slate-border'
                    }`}
                  >
                    <div>
                      <p className="font-serif text-lg font-bold text-primary">{tp.name}</p>
                      <p className="font-sans tabular-nums text-lg font-extrabold text-primary mt-1">
                        Rp{tp.price.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-slate-muted">
                        Kapasitas {tp.capacity} {tp.capacity_unit || 'orang'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-border">
                      <span className="text-xs text-slate-muted">Jumlah tumpeng</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={qty === 0}
                          onClick={() =>
                            adjustAddon(addonKey, { name: tp.name, price: tp.price, unit: tp.unit }, -1, 1)
                          }
                          className="w-10 h-10 rounded-lg border border-slate-border bg-white flex items-center justify-center text-primary disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center font-sans tabular-nums font-bold text-primary">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            adjustAddon(addonKey, { name: tp.name, price: tp.price, unit: tp.unit }, 1, 1)
                          }
                          className="w-10 h-10 rounded-lg border border-slate-border bg-white flex items-center justify-center text-primary cursor-pointer"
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

          {subTab === 'snack' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {CATALOG_2027_SNACK_BOX.map((item) => {
                const addonKey = `snack-${item.id}`;
                const qty = Number(addons[addonKey]?.qty || 0);
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-4 rounded-xl border ${
                      qty > 0 ? 'bg-surface-container border-primary' : 'bg-white border-slate-border'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-semibold text-primary truncate">{item.name}</p>
                      <p className="text-xs text-slate-muted font-sans tabular-nums">
                        Rp{item.price.toLocaleString('id-ID')} {formatPackageUnit(item.unit)} • Min. {item.min_order}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={qty === 0}
                        onClick={() => adjustAddon(addonKey, item, -50, item.min_order)}
                        className="w-9 h-9 rounded-lg border border-slate-border bg-white flex items-center justify-center text-primary disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-sans tabular-nums text-xs font-bold text-primary">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustAddon(addonKey, item, 50, item.min_order)}
                        className="w-9 h-9 rounded-lg border border-slate-border bg-white flex items-center justify-center text-primary cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Summary Bar */}
      <div className="sticky bottom-0 z-30 w-full bg-white border-t border-slate-border shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="font-sans tabular-nums">
            <span className="text-xs text-slate-muted block">Estimasi total sementara</span>
            <span className="text-lg font-extrabold text-primary">
              Rp{grandTotal.toLocaleString('id-ID')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleProceedToSummary}
            className="h-12 px-6 sm:px-8 bg-primary hover:bg-navy-dark text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Lanjut ke Ringkasan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

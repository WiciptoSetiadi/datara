import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, ArrowLeft, Gift, CheckCircle2 } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import BookingStepper from '../components/common/BookingStepper';
import {
  formatPackageUnit,
  getResolvedPackageStructure,
  getBrochureBonus,
  BROCHURE_INCLUDES,
  BROCHURE_NOTES,
} from '../services/catalog2027Helper';

export default function OrderSummaryPage() {
  const navigate = useNavigate();
  const { catalogDraft, preferredDate, setSelectedConfig, services } = useCatering();

  const packageCode = catalogDraft?.packageCode;
  const resolved = packageCode ? getResolvedPackageStructure(packageCode) : null;

  if (!resolved || !catalogDraft) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-primary">Ringkasan Pesanan Kosong</h2>
        <p className="text-sm text-slate-muted">
          Silakan pilih paket katering terlebih dahulu untuk melihat ringkasan pesanan Anda.
        </p>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 bg-primary text-white text-sm px-6 py-2.5 rounded-lg font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Pilih Paket Catering</span>
        </Link>
      </div>
    );
  }

  const { pkg, selectableComponents, fixedInclusions } = resolved;
  const quantity = Number(catalogDraft.quantity || pkg.min_order || 1);
  const selections = catalogDraft.selections || {};
  const addonsList = Object.values(catalogDraft.addons || {}).filter((a) => Number(a.qty) > 0);

  const packageSubtotal = Number(pkg.price) * quantity;
  const addonsSubtotal = addonsList.reduce(
    (sum, a) => sum + Number(a.price || 0) * Number(a.qty || 0),
    0
  );
  const grandTotal = packageSubtotal + addonsSubtotal;
  const isBundlePackage = pkg.group_name === 'Paket Bundling';
  const brochureBonus = getBrochureBonus(grandTotal, isBundlePackage);

  const estimatedPortions =
    pkg.group_name === 'Paket Bundling'
      ? Math.max(300, quantity * 300)
      : pkg.capacity
        ? pkg.capacity * quantity
        : quantity;

  const handleProceedToBooking = () => {
    const componentsForConfig = [
      {
        name: pkg.name,
        type: pkg.group_name,
        portions: estimatedPortions,
        price_per_portion: pkg.price,
        subtotal: packageSubtotal,
      },
      ...selectableComponents.flatMap((comp) =>
        (selections[comp.id] || []).map((picked) => ({
          name: `${comp.label}: ${picked.name}`,
          type: 'Menu Pilihan',
          portions: estimatedPortions,
          price_per_portion: 0,
          subtotal: 0,
        }))
      ),
      ...addonsList.map((a) => ({
        name: `${a.name} (${a.qty} ${a.unit?.replace(/^per\s+/i, '') || 'pcs'})`,
        type: 'Tambahan',
        portions: a.qty,
        price_per_portion: a.price,
        subtotal: a.price * a.qty,
      })),
    ];

    const fallbackMenuId = services?.[0]?.menu_id || services?.[0]?.id || 2;

    setSelectedConfig({
      id: `catalog2027-${pkg.code}`,
      configuration_type: pkg.group_name === 'Paket Bundling' ? 'bundle' : 'custom',
      config_type: 'catalog_2027',
      package_code: pkg.code,
      package_quantity: quantity,
      addons: addonsList.map((a) => ({
        package_code: typeof a.code === 'string' && a.code.startsWith('P') ? a.code : undefined,
        menu_id: Number.isInteger(Number(a.menu_id || a.id)) && Number(a.menu_id || a.id) > 0 ? Number(a.menu_id || a.id) : undefined,
        name: a.name,
        qty: Number(a.qty),
      })),
      title: `${pkg.name}${addonsList.length > 0 ? ` + ${addonsList.length} Tambahan` : ''}`,
      subtitle: pkg.group_name,
      total_cost: grandTotal,
      portions: estimatedPortions,
      is_bundle: pkg.group_name === 'Paket Bundling',
      items: [{ menu_id: fallbackMenuId, slot_index: 1 }],
      components: componentsForConfig,
      event_summary: {
        event_type: pkg.group_name === 'Paket Bundling' ? 'wedding' : 'non_wedding',
        invitation_quantity: Math.max(100, pkg.min_order >= 100 ? quantity : 100),
        estimated_attendees: estimatedPortions,
        budget: grandTotal,
      },
    });

    if (preferredDate) {
      navigate(`/booking?date=${preferredDate}`);
    } else {
      navigate('/calendar', { state: { fromFlow: true } });
    }
  };

  return (
    <div className="bg-surface-container-low min-h-screen flex flex-col justify-between">
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Unified 5-Step Progress & Sub-tabs */}
        <div className="space-y-4">
          <BookingStepper currentStep={3} packageCode={pkg.code} />

          <div className="flex items-center gap-8 border-b border-slate-border text-sm sm:text-base">
            {selectableComponents.length > 0 && (
              <Link
                to={`/menu/susun/${pkg.code}`}
                className="pb-3 text-slate-muted hover:text-primary transition-colors"
              >
                Menu
              </Link>
            )}
            <Link
              to="/menu/tambahan"
              className="pb-3 text-slate-muted hover:text-primary transition-colors"
            >
              Tambahan
            </Link>
            <span className="pb-3 font-semibold text-primary border-b-2 border-primary -mb-px">
              Ringkasan
            </span>
          </div>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary border-b-2 border-gold-accent inline-block pb-2">
          Ringkasan Pesanan
        </h1>

        {/* Preferred Date & Pax Strip */}
        <div className="bg-surface-container border border-slate-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-primary font-sans tabular-nums">
            <Calendar className="w-4 h-4 text-gold-dark" />
            <span>
              {preferredDate
                ? `${preferredDate} — ${quantity} ${pkg.unit.replace(/^per\s+/i, '')}`
                : `Tanggal acara dipilih di langkah berikutnya — ${quantity} ${pkg.unit.replace(/^per\s+/i, '')}`}
            </span>
          </span>
        </div>

        {/* Paket Section */}
        <section className="space-y-3">
          <h2 className="font-serif text-lg font-bold text-primary">Paket</h2>
          <div className="bg-white border border-slate-border rounded-xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-base font-bold text-primary">{pkg.name}</p>
              <p className="text-xs sm:text-sm text-slate-muted font-sans tabular-nums">
                Rp{pkg.price.toLocaleString('id-ID')} {formatPackageUnit(pkg.unit)} × {quantity}
              </p>
            </div>
            <div className="text-right flex items-center gap-4">
              <p className="font-sans tabular-nums text-base sm:text-lg font-bold text-primary">
                Rp{packageSubtotal.toLocaleString('id-ID')}
              </p>
              <Link
                to="/menu"
                className="text-xs sm:text-sm font-semibold text-primary hover:text-gold-dark underline"
              >
                Ubah
              </Link>
            </div>
          </div>
        </section>

        {/* Menu Pilihan / Menu Termasuk Section */}
        <section className="space-y-3">
          <h2 className="font-serif text-lg font-bold text-primary">
            {selectableComponents.length > 0 ? 'Menu pilihan' : 'Menu sudah termasuk'}
          </h2>
          <div className="bg-white border border-slate-border rounded-xl p-4 sm:p-5 space-y-3 text-sm">
            {selectableComponents.map((comp) => {
              const picked = selections[comp.id] || [];
              return (
                <div key={comp.id} className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <span className="text-slate-muted font-medium">{comp.label}</span>
                  <span className="sm:col-span-2 text-primary font-semibold">
                    {picked.length > 0
                      ? picked.map((p) => p.name).join(', ')
                      : 'Belum dipilih'}
                  </span>
                </div>
              );
            })}

            {fixedInclusions.length > 0 && (
              <div
                className={
                  selectableComponents.length > 0
                    ? 'pt-3 border-t border-slate-border text-xs sm:text-sm text-slate-muted'
                    : 'text-xs sm:text-sm text-primary font-medium'
                }
              >
                {selectableComponents.length > 0 && <strong>Sudah termasuk: </strong>}
                {fixedInclusions.join(', ')}
              </div>
            )}
          </div>
        </section>

        {/* Tambahan Section */}
        {addonsList.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-lg font-bold text-primary">Tambahan</h2>
            <div className="bg-white border border-slate-border rounded-xl divide-y divide-slate-border">
              {addonsList.map((addon) => (
                <div key={addon.key} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm sm:text-base font-semibold text-primary">{addon.name}</p>
                    <p className="text-xs text-slate-muted font-sans tabular-nums">
                      Rp{Number(addon.price).toLocaleString('id-ID')} {formatPackageUnit(addon.unit)} × {addon.qty}
                    </p>
                  </div>
                  <p className="font-sans tabular-nums text-sm sm:text-base font-bold text-primary">
                    Rp{(Number(addon.price) * Number(addon.qty)).toLocaleString('id-ID')}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Automatic Brochure Bonus Banner (30jt / 50jt Non-Bundling) */}
        {brochureBonus && (
          <div className="p-4 rounded-xl bg-amber-50 border-2 border-gold-dark/50 flex items-start gap-3 text-xs sm:text-sm text-primary">
            <Gift className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Selamat! Pesanan Anda memenuhi Bonus Transaksi {brochureBonus.tier}
              </p>
              <p className="text-on-surface-variant mt-0.5">
                Gratis tambahan: <strong>{brochureBonus.reward}</strong> (berlaku untuk pemesanan non-bundling).
              </p>
            </div>
          </div>
        )}

        {/* Total & Policy Notes */}
        <div className="border-t border-slate-border pt-4 flex items-center justify-between font-sans tabular-nums">
          <span className="font-serif text-lg font-bold text-primary">Estimasi total</span>
          <span className="text-2xl font-extrabold text-primary">
            Rp{grandTotal.toLocaleString('id-ID')}
          </span>
        </div>

        {/* Free Includes & Operational Notes from Official Brochure */}
        <div className="bg-white border border-slate-border rounded-xl p-4 sm:p-5 space-y-4 text-xs sm:text-sm">
          <div className="space-y-2">
            <p className="font-bold text-primary text-xs uppercase tracking-wider">
              Fasilitas Gratis (Includes):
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

          <div className="pt-3 border-t border-slate-border space-y-1 text-xs text-slate-muted">
            <p className="font-bold text-primary">Ketentuan &amp; Catatan Resmi:</p>
            <p>• DP minimum Rp1.000.000 beserta unggah bukti transfer dilakukan di langkah Formulir Reservasi.</p>
            {BROCHURE_NOTES.map((note, idx) => (
              <p key={idx}>• {note}</p>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-0 z-30 w-full bg-white border-t border-slate-border shadow-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-6">
            <span className="font-sans tabular-nums text-lg font-extrabold text-primary">
              Rp{grandTotal.toLocaleString('id-ID')}
            </span>
            <Link
              to={selectableComponents.length > 0 ? `/menu/susun/${pkg.code}` : '/menu/tambahan'}
              className="text-xs sm:text-sm font-semibold text-primary hover:text-gold-dark underline"
            >
              {selectableComponents.length > 0 ? 'Ubah Menu' : 'Ubah Jumlah / Tambahan'}
            </Link>
          </div>

          <button
            type="button"
            onClick={handleProceedToBooking}
            className="h-12 px-6 bg-primary hover:bg-navy-dark text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>{preferredDate ? 'Lanjut ke Formulir' : 'Pilih Tanggal & Lanjut'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

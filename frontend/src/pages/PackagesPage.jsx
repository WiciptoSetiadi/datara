import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Info, Users, Calendar } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import NumericInput from '../components/common/NumericInput';

export default function PackagesPage() {
  const navigate = useNavigate();
  const { bundles, preferredDate, setSelectedConfig, showFeedback } = useCatering();
  const [testInvitations, setTestInvitations] = useState(200);

  const handleSelectBundle = (bundle) => {
    if (!testInvitations || testInvitations < 100) {
      showFeedback({
        type: 'error',
        title: 'Jumlah Undangan Kurang dari 100',
        message: 'Minimal pemesanan katering adalah 100 undangan. Silakan sesuaikan rencana jumlah undangan Anda terlebih dahulu.',
      });
      return;
    }
    if (testInvitations > bundle.max_invitations) {
      showFeedback({
        type: 'error',
        title: 'Kapasitas Paket Tidak Mencukupi',
        message: `Paket ${bundle.name} diperuntukkan maksimal ${bundle.max_invitations} undangan, sedangkan rencana Anda ${testInvitations} undangan. Silakan pilih paket bundling berkapasitas lebih besar atau gunakan Simulasi Rekomendasi.`,
      });
      return;
    }

    setSelectedConfig({
      id: `bundle-${bundle.id}`,
      bundle_id: bundle.bundle_id || bundle.id,
      configuration_type: 'bundle',
      config_type: 'bundle',
      title: bundle.name,
      subtitle: `Paket Bundling Tetap (${bundle.max_invitations} Undangan)`,
      total_cost: bundle.price,
      portions: bundle.max_invitations,
      is_bundle: true,
      components: bundle.inclusions.map((item, idx) => ({
        type: `Komponen ${idx + 1}`,
        name: item,
        portions: bundle.max_invitations,
        price_per_portion: 0,
        subtotal: 0
      })),
      event_summary: {
        event_type: 'wedding',
        invitation_quantity: testInvitations,
        estimated_attendees: bundle.max_invitations,
        budget: bundle.price
      }
    });

    navigate('/calendar', { state: { fromFlow: true } });
  };

  return (
    <div className="py-12 bg-surface-container-low min-h-screen space-y-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Katalog Paket Bundling All-In
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">
            Solusi praktis all-in-one dengan harga katalog tetap. Termasuk prasmanan utama, pondokan gubokan, dekorasi meja buffet bunga segar, dan staf pramusaji profesional.
          </p>
        </div>

        {/* Saved Preferred Date Info (if user selected date on Calendar first) */}
        {preferredDate && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs sm:text-sm text-emerald-900">
            <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Tanggal rencana acara Anda (<strong className="font-sans tabular-nums">{preferredDate}</strong>) sudah tersimpan. Pilih salah satu paket bundling di bawah untuk melanjutkan.
            </span>
          </div>
        )}

        {/* Capacity Tester Box */}
        <div className="p-4 sm:p-6 rounded-xl bg-white border border-slate-border shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded bg-primary text-gold-light">
              <Users className="w-5 h-5 text-gold-accent" />
            </div>
            <div>
              <p className="text-xs font-bold text-primary uppercase">Cek Kesesuaian Kapasitas</p>
              <p className="text-xs text-slate-muted">
                Masukkan rencana jumlah undangan Anda untuk memeriksa kecukupan kuota paket:
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-muted">Undangan:</span>
            <NumericInput
              maxLength={5}
              value={testInvitations}
              onChange={setTestInvitations}
              className="w-32 px-3 py-1.5 rounded border border-slate-border font-bold text-primary text-sm focus:border-primary outline-none"
            />
            <span className="text-xs text-slate-muted">Undangan</span>
          </div>
        </div>

        {/* Bundles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {bundles.map((bundle) => {
            const isCapacitySufficient = bundle.max_invitations >= (Number(testInvitations) || 0);
            const isFeatured = bundle.code === 'bundling_2' || bundle.id === 'bundle-2';

            return (
              <div
                key={bundle.id}
                className={`bg-white rounded-xl border-2 flex flex-col justify-between shadow-sm hover:shadow-lg transition-all ${
                  isFeatured
                    ? 'border-gold ring-2 ring-gold/20'
                    : 'border-slate-border'
                }`}
              >
                <div className="p-6 sm:p-8 space-y-6">
                  {/* Top Capacity Indicator */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-muted">
                      Kapasitas {bundle.max_invitations} Undangan
                    </span>
                    <span className={`text-xs font-semibold ${
                      isCapacitySufficient ? 'text-emerald-700' : 'text-rose-700'
                    }`}>
                      {isCapacitySufficient ? 'Kapasitas Cukup' : 'Kapasitas Kurang'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif text-2xl font-bold text-primary">
                      {bundle.name}
                    </h3>
                    <p className="text-xs text-slate-muted mt-1 leading-relaxed">
                      {bundle.description}
                    </p>
                  </div>

                  {/* Fixed Price */}
                  <div className="p-4 rounded-lg bg-surface-container space-y-1">
                    <span className="text-xs text-slate-muted block">Harga Katalog Tetap:</span>
                    <span className="font-sans tabular-nums text-2xl sm:text-3xl font-extrabold text-primary block">
                      Rp{bundle.price.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[11px] text-slate-muted block">
                      Maksimal Kapasitas: <strong>{bundle.max_invitations} Undangan</strong>
                    </span>
                  </div>

                  {/* Inclusions */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      Fasilitas Termasuk dalam Paket:
                    </p>
                    <ul className="space-y-2 text-xs text-on-surface">
                      {bundle.inclusions.map((inc, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-6 bg-surface-container-low border-t border-slate-border space-y-2">
                  <button
                    onClick={() => handleSelectBundle(bundle)}
                    className={`w-full py-3.5 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isFeatured
                        ? 'bg-primary hover:bg-navy-dark text-white shadow-md'
                        : 'bg-white hover:bg-primary hover:text-white border border-primary text-primary'
                    }`}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Pilih Paket & Kunci Tanggal</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-[10px] text-center text-slate-muted">
                    * Sesuai ketentuan PRD, paket bundling adalah paket tetap tanpa kustomisasi komponen.
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Notice Info */}
        <div className="p-6 rounded-xl bg-white border border-slate-border text-xs text-slate-muted flex items-start gap-4">
          <Info className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-primary">Ingin Memilih Komposisi Menu dan Gubokan Secara Fleksibel?</p>
            <p>
              Paket bundling di atas memiliki komponen menu yang sudah dipaketkan. Jika Anda ingin memilih varian menu prasmanan dan gubokan secara bebas sesuai budget, silakan gunakan fitur{' '}
              <Link to="/recommendation" className="text-primary font-bold underline hover:text-gold-dark">
                Sistem Rekomendasi Pintar kami di sini
              </Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

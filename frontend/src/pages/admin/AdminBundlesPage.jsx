import React from 'react';
import { Layers, CheckCircle2, Info } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import {
  BROCHURE_INCLUDES,
  getResolvedPackageStructure,
} from '../../services/catalog2027Helper';

export default function AdminBundlesPage() {
  const { packages2027 } = useCatering();

  const weddingPackages = packages2027.filter((p) => p.group_name === 'Paket Bundling');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-primary">
          Wedding Package All-In (Katalog 2027)
        </h1>
        <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
          Daftar resmi 6 paket pernikahan All-In (Intimate, Silver, Gold — varian Paket A &amp; B) sesuai brosur Reza Catering 2027.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-amber-50 border border-gold-dark/35 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Ketentuan Resmi Wedding Package:</p>
          <p className="opacity-90 mt-0.5">
            Tidak berlaku kombinasi/susun menu pada paket bundling, dan program bonus Rp30 Juta / Rp50 Juta tidak berlaku untuk Wedding Package.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {weddingPackages.map((pkg) => {
          const resolved = getResolvedPackageStructure(pkg.code);
          const summaryLines = resolved?.summaryLines || [];
          const capacityPax =
            pkg.code <= 'P15' ? 350 : pkg.code <= 'P17' ? 500 : 1000;

          return (
            <div
              key={pkg.code}
              className="bg-white rounded-xl border border-slate-border shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container text-primary">
                      {pkg.code} • Tetap All-In
                    </span>
                    <h2 className="font-serif text-lg font-bold text-primary mt-1.5">
                      {pkg.name}
                    </h2>
                  </div>
                  <Layers className="w-5 h-5 text-gold-dark shrink-0" />
                </div>

                <div className="p-3.5 rounded-lg bg-surface-container-low border border-slate-border font-sans tabular-nums">
                  <span className="text-[11px] text-slate-muted block">Harga Resmi Paket</span>
                  <span className="text-2xl font-extrabold text-primary">
                    Rp{Number(pkg.price).toLocaleString('id-ID')}
                  </span>
                  <span className="text-xs text-slate-muted block mt-0.5">
                    Estimasi kapasitas ~{capacityPax} porsi tamu
                  </span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    Rincian Isi Paket:
                  </p>
                  <ul className="space-y-1.5 text-xs text-on-surface-variant">
                    {summaryLines.map((line, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-gold-dark shrink-0 mt-0.5" />
                          <span>{line.label}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-5 py-3 bg-surface-container-low border-t border-slate-border text-[11px] text-slate-muted">
                Termasuk {BROCHURE_INCLUDES.length} fasilitas standar brosur (Test Food, Pramusaji, Dekorasi FnB, dll).
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

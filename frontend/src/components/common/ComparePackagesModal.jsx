import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ArrowRight } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import {
  CATALOG_2027_PACKAGES,
  getResolvedPackageStructure,
} from '../../services/catalog2027Helper';

export function PackageComparisonTable({ groupKey }) {
  const navigate = useNavigate();
  const { setCatalogDraft } = useCatering();
  const [weddingVariant, setWeddingVariant] = useState('A'); // 'A' | 'B'

  const isWedding = groupKey === 'Paket Bundling';

  const groupPackages = CATALOG_2027_PACKAGES.filter((p) => {
    if (p.group_name !== groupKey) return false;
    if (!isWedding) return true;
    // Show only 3 clean columns (Intimate, Silver, Gold) for the chosen A/B variant
    return weddingVariant === 'A'
      ? ['P14', 'P16', 'P18'].includes(p.code)
      : ['P15', 'P17', 'P19'].includes(p.code);
  });

  const resolvedList = groupPackages.map((p) => getResolvedPackageStructure(p.code));

  const rowLabels = [];
  resolvedList.forEach((res) => {
    (res?.summaryLines || []).forEach((line) => {
      if (!rowLabels.includes(line.label)) {
        rowLabels.push(line.label);
      }
    });
  });

  const handleChoosePackage = (pkg) => {
    setCatalogDraft({
      packageCode: pkg.code,
      quantity: pkg.min_order || 1,
      selections: {},
      addons: {},
    });
    navigate(`/menu/susun/${pkg.code}`);
  };

  if (groupPackages.length === 0) {
    return (
      <p className="text-sm text-slate-muted py-8 text-center">
        Belum ada data perbandingan untuk kategori ini.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {/* Clean A / B variant switch when comparing Wedding Packages */}
      {isWedding && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-border rounded-xl p-3.5 shadow-2xs">
          <div className="text-xs sm:text-sm text-slate-muted">
            <strong className="text-primary">Varian Paket:</strong>{' '}
            {weddingVariant === 'A'
              ? 'Paket A memakai Prasmanan Ekonomis 1 (5 kategori menu).'
              : 'Paket B memakai Prasmanan Ekonomis 2 (6 kategori menu, tambahan Aneka Ikan).'}
          </div>
          <div className="inline-flex p-1 rounded-lg bg-surface-container border border-slate-border gap-1">
            <button
              type="button"
              onClick={() => setWeddingVariant('A')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                weddingVariant === 'A'
                  ? 'bg-primary text-white'
                  : 'text-slate-muted hover:text-primary'
              }`}
            >
              Paket A
            </button>
            <button
              type="button"
              onClick={() => setWeddingVariant('B')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                weddingVariant === 'B'
                  ? 'bg-primary text-white'
                  : 'text-slate-muted hover:text-primary'
              }`}
            >
              Paket B
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left min-w-[640px]">
            {/* CLEAN HIGH-CONTRAST NAVY HEADER */}
            <thead className="bg-primary text-white">
              <tr>
                <th className="py-4 px-5 font-serif text-base font-bold w-64 border-r border-white/15 align-bottom">
                  Komponen / Kategori
                </th>
                {groupPackages.map((pkg) => (
                  <th
                    key={pkg.code}
                    className="py-4 px-5 border-r last:border-r-0 border-white/15 align-top"
                  >
                    <div className="font-serif text-lg font-bold text-white leading-snug">
                      {pkg.name.replace(/^Paket\s+/i, '').replace(/^Wedding Package\s+/i, '')}
                    </div>
                    <div className="font-sans tabular-nums text-base font-extrabold text-gold-light mt-1">
                      Rp{pkg.price.toLocaleString('id-ID')}
                    </div>
                    <div className="text-[11px] font-normal text-slate-300 mt-0.5">
                      Min. {pkg.min_order} {pkg.unit.replace(/^per\s+/i, '')}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            {/* CLEAN ALTERNATING ROWS (WHITE & SOFT SLATE — NO CONFUSING CREAM CLUTTER) */}
            <tbody className="divide-y divide-slate-border text-sm">
              {rowLabels.map((label, rIdx) => (
                <tr
                  key={label}
                  className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/75'}
                >
                  <td className="py-3.5 px-5 font-medium text-primary border-r border-slate-border">
                    {label}
                  </td>
                  {resolvedList.map((res, idx) => {
                    const found = (res?.summaryLines || []).some((l) => l.label === label);
                    return (
                      <td
                        key={groupPackages[idx].code}
                        className="py-3.5 px-5 border-r last:border-r-0 border-slate-border"
                      >
                        {found ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-700">
                            <Check className="w-4 h-4 stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="text-slate-300 font-bold">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>

            {/* BOTTOM ACTION ROW */}
            <tfoot className="bg-slate-50 border-t-2 border-slate-border">
              <tr>
                <td className="py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-muted border-r border-slate-border">
                  Aksi Paket
                </td>
                {groupPackages.map((pkg) => (
                  <td
                    key={pkg.code}
                    className="py-4 px-5 border-r last:border-r-0 border-slate-border align-top"
                  >
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => handleChoosePackage(pkg)}
                        className="w-full py-2.5 px-3 rounded-lg bg-primary hover:bg-navy-dark text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>Pilih Paket</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        to={`/menu/paket/${pkg.code}`}
                        className="block text-center text-xs font-semibold text-primary hover:text-gold-dark underline underline-offset-2"
                      >
                        Lihat Detail
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

export default PackageComparisonTable;

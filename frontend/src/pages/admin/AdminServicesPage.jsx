import React, { useState } from 'react';
import { Package, CheckCircle2, Info, Upload, X, Image as ImageIcon } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { compressImageFile, DEFAULT_MENU_FALLBACK_IMAGE } from '../../services/cateringApi';
import {
  formatPackageUnit,
  getPackageCoverImagesMap,
  setPackageCoverImage,
  getResolvedPackageStructure,
} from '../../services/catalog2027Helper';

const GROUP_TABS = [
  { key: 'Paket Prasmanan', label: 'Paket Prasmanan' },
  { key: 'Paket Nasi Box', label: 'Paket Nasi Box' },
  { key: 'Paket Menu Tradisional', label: 'Menu Tradisional' },
  { key: 'Nasi Tumpeng', label: 'Nasi Tumpeng' },
];

export default function AdminServicesPage() {
  const { packages2027, adminServices, showFeedback } = useCatering();
  const [activeGroup, setActiveGroup] = useState('Paket Prasmanan');
  const [coverImages, setCoverImages] = useState(() => getPackageCoverImagesMap());

  const visiblePackages = packages2027.filter((p) => p.group_name === activeGroup);

  const handleUploadPackageCover = async (pkg, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showFeedback({
        type: 'error',
        title: 'Format File Tidak Didukung',
        message: 'Silakan pilih file gambar JPG, PNG, atau WEBP.',
      });
      return;
    }
    try {
      const compressed = await compressImageFile(file, 720, 0.78);
      setPackageCoverImage(pkg.code, compressed);
      setCoverImages(getPackageCoverImagesMap());
      showFeedback({
        type: 'success',
        title: 'Foto Sampul Paket Diperbarui',
        message: `Foto kartu ${pkg.name} berhasil disimpan dan langsung tampil di halaman katalog pelanggan.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Memproses Gambar',
        message: err.message || 'Gagal memproses file gambar.',
      });
    }
  };

  const handleRemovePackageCover = (pkg) => {
    setPackageCoverImage(pkg.code, null);
    setCoverImages(getPackageCoverImagesMap());
    showFeedback({
      type: 'success',
      title: 'Foto Sampul Dihapus',
      message: `Foto kartu ${pkg.name} dikembalikan ke gambar bawaan.`,
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-primary">
          Paket Katalog Resmi 2027
        </h1>
        <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
          Kelola foto sampul kartu paket utama (yang tampil di halaman awal Menu pelanggan) serta pantau rincian resmi Katalog 2027.
        </p>
      </div>

      {/* Category Group Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-border pb-3">
        {GROUP_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveGroup(tab.key)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeGroup === tab.key
                ? 'bg-primary text-white shadow-sm'
                : 'bg-white border border-slate-border text-primary hover:bg-surface-container'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Katalog 2027 Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visiblePackages.map((pkg) => {
          const resolved = getResolvedPackageStructure(pkg.code);
          const summaryLines = resolved?.summaryLines || [];
          const fixedInclusions = resolved?.fixedInclusions || [];
          const customCover = coverImages[pkg.code] || null;
          const previewSrc = customCover || pkg.image || DEFAULT_MENU_FALLBACK_IMAGE;

          return (
            <div
              key={pkg.code}
              className="bg-white rounded-xl border border-slate-border shadow-sm p-5 sm:p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container text-primary">
                      {pkg.code} • {pkg.group_name}
                    </span>
                    <h2 className="font-serif text-xl font-bold text-primary mt-1.5">
                      {pkg.name}
                    </h2>
                  </div>
                  <Package className="w-5 h-5 text-gold-dark shrink-0" />
                </div>

                {/* Cover Photo Upload (Displayed on Customer /menu Cards) */}
                {pkg.group_name !== 'Nasi Tumpeng' && (
                  <div className="p-3 rounded-lg bg-surface-container-low border border-slate-border flex items-center gap-3.5">
                    <div className="w-20 h-14 rounded-lg border border-slate-border overflow-hidden bg-white shrink-0">
                      <img
                        src={previewSrc}
                        alt={pkg.name}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <p className="text-[11px] font-semibold text-primary flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                        <span>Foto Kartu Halaman Menu</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-primary text-primary hover:bg-surface-container text-[11px] font-semibold cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-gold-dark" />
                          <span>{customCover ? 'Ganti Foto' : 'Upload Foto'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadPackageCover(pkg, e)}
                            className="hidden"
                          />
                        </label>
                        {customCover && (
                          <button
                            type="button"
                            onClick={() => handleRemovePackageCover(pkg)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-lg bg-surface-container-low border border-slate-border flex flex-wrap items-baseline justify-between gap-2 font-sans tabular-nums">
                  <div>
                    <span className="text-2xl font-extrabold text-primary">
                      Rp{Number(pkg.price).toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-slate-muted ml-1">
                      {formatPackageUnit(pkg.unit)}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-primary bg-white px-2.5 py-1 rounded border border-slate-border">
                    Min. {pkg.min_order} {pkg.unit?.replace(/^per\s+/i, '') || 'pax'}
                    {pkg.capacity ? ` • ${pkg.capacity} orang` : ''}
                  </span>
                </div>

                {summaryLines.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      Komponen Pilihan Menu:
                    </p>
                    <ul className="space-y-1 text-xs text-on-surface-variant">
                      {summaryLines.map((line, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                            <span>{line.label}</span>
                          </span>
                          <span className="text-[11px] text-slate-muted shrink-0">
                            {line.countText}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {fixedInclusions.length > 0 && (
                  <div className="pt-2 border-t border-slate-border text-xs text-slate-muted">
                    <strong className="text-primary">Sudah termasuk:</strong>{' '}
                    {fixedInclusions.join(', ')}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Master Service Types Summary */}
      {adminServices.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-border p-5 space-y-3">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm">
            <Info className="w-4 h-4 text-gold-dark shrink-0" />
            <span>Master Kategori Layanan Terdaftar di Database</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {adminServices.map((svc) => (
              <span
                key={svc.id}
                className="text-xs px-3 py-1.5 rounded-lg bg-surface-container border border-slate-border text-primary font-medium"
              >
                {svc.name} ({svc.code})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, Users, Calendar, AlertCircle, ArrowRight, Heart, Utensils, Soup, Package, X, CheckCircle2 } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { calculateEstimatedAttendees } from '../services/recommendationEngine';
import BookingStepper from '../components/common/BookingStepper';
import NumericInput from '../components/common/NumericInput';

export default function RecommendationFormPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { runRecommendation, preferredDate, showFeedback } = useCatering();

  const initialPortionsParam = Number(searchParams.get('portions') || 0);
  const initialMenuId = searchParams.get('menuId') || '';
  const initialMenuName = searchParams.get('menuName') || '';
  const initialServiceType = searchParams.get('serviceType') || '';

  const [eventType, setEventType] = useState('wedding');
  const [invitations, setInvitations] = useState(() => {
    if (initialPortionsParam >= 160) {
      return Math.max(100, Math.round(initialPortionsParam / 1.6 / 10) * 10);
    }
    return 200;
  });
  const [budget, setBudget] = useState(15000000);
  const [preferences, setPreferences] = useState(['buffet', 'joglo', 'bundle']);
  const [preferredMenu, setPreferredMenu] = useState(() =>
    initialMenuName
      ? {
          id: initialMenuId,
          name: initialMenuName,
          serviceType: initialServiceType,
        }
      : null
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live calculation of attendees (PRD 3.1)
  const estimatedAttendees = calculateEstimatedAttendees(eventType, Number(invitations) || 0);

  const togglePreference = (pref) => {
    if (preferences.includes(pref)) {
      if (preferences.length > 1) {
        setPreferences(preferences.filter((p) => p !== pref));
      }
    } else {
      setPreferences([...preferences, pref]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!invitations || invitations < 100) {
      const msg = 'Jumlah undangan minimal adalah 100 undangan sesuai ketentuan operasional Reza Catering.';
      setError(msg);
      showFeedback({
        type: 'error',
        title: 'Jumlah Undangan Belum Memenuhi Syarat',
        message: msg,
      });
      return;
    }
    if (!budget || budget < 1000000) {
      const msg = 'Silakan masukkan anggaran minimal Rp1.000.000 untuk kalkulasi simulasi katering.';
      setError(msg);
      showFeedback({
        type: 'error',
        title: 'Anggaran Belum Sesuai',
        message: msg,
      });
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const numericPrefId = Number(preferredMenu?.id);
      const VALID_PREFS = new Set(['buffet', 'joglo', 'bundle']);
      const rawServiceType = String(preferredMenu?.serviceType || '').toLowerCase();
      const mappedPref =
        VALID_PREFS.has(rawServiceType)
          ? rawServiceType
          : rawServiceType.includes('bundl') || rawServiceType.includes('wedding')
            ? 'bundle'
            : rawServiceType.includes('joglo')
              ? 'joglo'
              : rawServiceType.includes('prasmanan') || rawServiceType.includes('tradisional') || rawServiceType.includes('box')
                ? 'buffet'
                : null;

      const basePrefs = preferences.filter((p) => VALID_PREFS.has(p));
      const effectivePrefs =
        mappedPref && !basePrefs.includes(mappedPref)
          ? [...basePrefs, mappedPref]
          : basePrefs.length > 0
            ? basePrefs
            : ['buffet', 'joglo', 'bundle'];

      const result = await runRecommendation({
        eventType,
        invitations: Number(invitations),
        budget: Number(budget),
        preferences: effectivePrefs,
        menuPreferences: Number.isInteger(numericPrefId) && numericPrefId > 0 ? [numericPrefId] : [],
        preferredMenuName: preferredMenu?.name || '',
      });

      if (result.success) {
        navigate('/recommendation/results');
      } else {
        setError(result.error);
        showFeedback({
          type: 'error',
          title: 'Kalkulasi Rekomendasi Gagal',
          message: result.error || 'Tidak dapat menyusun rekomendasi untuk data yang dimasukkan.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 sm:py-14 bg-surface-container-low min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <BookingStepper currentStep={1} />

        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Form Kebutuhan Acara & Simulasi
          </h1>
          <p className="font-sans text-sm sm:text-base text-slate-muted max-w-xl mx-auto">
            Masukkan data undangan dan anggaran Anda. Sistem inferensi kami akan menghitung kebutuhan porsi riil dan menyusun rekomendasi konfigurasi terbaik.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Perhatian</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Saved Date or Selected Menu Context Banners */}
        {(preferredMenu || preferredDate) && (
          <div className="space-y-3">
            {preferredMenu && (
              <div className="p-4 rounded-xl bg-amber-50 border border-gold-dark/35 flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-2.5 text-primary">
                  <CheckCircle2 className="w-5 h-5 text-gold-dark shrink-0" />
                  <span>
                    Prioritas Menu Pilihan dari Katalog: <strong>{preferredMenu.name}</strong> (akan diprioritaskan dalam kombinasi rekomendasi)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreferredMenu(null);
                    setSearchParams({});
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-muted hover:text-rose-700 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            )}

            {preferredDate && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs sm:text-sm text-emerald-900">
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  Tanggal rencana acara Anda (<strong className="font-sans tabular-nums">{preferredDate}</strong>) telah tersimpan dan siap dilanjutkan setelah memilih paket.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Card Form */}
        <div className="bg-white border border-slate-border rounded-xl shadow-md p-6 sm:p-10 space-y-8">
          <form noValidate onSubmit={handleSubmit} className="space-y-8">
            {/* 1. Jenis Acara */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                1. Pilih Jenis Acara
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setEventType('wedding')}
                  className={`p-4 rounded-lg border-2 text-left flex items-start gap-3 transition-all ${
                    eventType === 'wedding'
                      ? 'border-primary bg-surface-container text-primary font-semibold shadow-sm'
                      : 'border-slate-border hover:border-slate-400 text-slate-muted'
                  }`}
                >
                  <Heart className="w-6 h-6 text-gold-dark mt-0.5 shrink-0" />
                  <div>
                    <p className="text-base text-primary">Resepsi Pernikahan (Wedding)</p>
                    <p className="text-xs text-slate-muted mt-1">
                      Formula kehadiran: Undangan × 2 × 0.8 (mengakomodir pasangan & tingkat kehadiran 80%)
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEventType('non_wedding')}
                  className={`p-4 rounded-lg border-2 text-left flex items-start gap-3 transition-all cursor-pointer ${
                    eventType === 'non_wedding'
                      ? 'border-primary bg-surface-container text-primary font-semibold shadow-sm'
                      : 'border-slate-border hover:border-slate-400 text-slate-muted'
                  }`}
                >
                  <Calendar className="w-6 h-6 text-gold-dark mt-0.5 shrink-0" />
                  <div>
                    <p className="text-base text-primary">Non-Pernikahan (Syukuran / Corporate)</p>
                    <p className="text-xs text-slate-muted mt-1">
                      Formula kehadiran: Undangan × 2 (kehadiran penuh berpasangan)
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Jumlah Undangan & Live Estimation */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                  2. Jumlah Undangan Fisik / Digital
                </label>
                <span className="text-xs text-slate-muted font-medium">Minimal 100 Undangan</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-6 relative">
                  <NumericInput
                    maxLength={5}
                    value={invitations}
                    onChange={setInvitations}
                    className="w-full text-lg font-bold px-4 py-3 rounded border border-slate-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                    placeholder="Contoh: 200"
                    required
                  />
                  <span className="absolute right-4 top-3.5 text-xs text-slate-muted font-semibold">
                    Undangan
                  </span>
                </div>

                {/* Estimated Attendees Result Box */}
                <div className="sm:col-span-6 bg-surface-container p-3.5 rounded border border-gold-dark/30 flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-primary text-white flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-gold-light" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-muted">
                      Estimasi Porsi Tamu ({eventType === 'wedding' ? 'Formula Wedding' : 'Non-Wedding'})
                    </p>
                    <p className="text-xl font-extrabold text-primary">
                      {estimatedAttendees} Porsi Tamu
                    </p>
                  </div>
                </div>
              </div>

              {invitations !== '' && invitations < 100 && (
                <p className="text-xs text-rose-600 font-medium">
                  * Jumlah undangan belum memenuhi batas minimal pemesanan (100 undangan).
                </p>
              )}
            </div>

            {/* 3. Anggaran / Budget */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                  3. Total Alokasi Anggaran Catering (Budget)
                </label>
                <span className="text-xs text-slate-muted">
                  Sistem akan memilah konfigurasi sesuai & alternatif di atas budget
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-3.5 text-base font-bold text-primary">
                  Rp
                </span>
                <NumericInput
                  thousands
                  maxLength={14}
                  value={budget}
                  onChange={setBudget}
                  className="w-full text-lg font-bold pl-12 pr-4 py-3 rounded border border-slate-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                  placeholder="Contoh: 15000000"
                  required
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="text-xs text-slate-muted self-center">Pilihan cepat:</span>
                {[10000000, 15000000, 20000000, 30000000, 40000000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setBudget(val)}
                    className="text-xs px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-primary font-medium transition-colors"
                  >
                    Rp{(val / 1000000).toFixed(0)} Juta
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Preferensi Komponen Layanan */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                4. Preferensi Jenis Layanan
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label
                  className={`p-3.5 rounded border cursor-pointer flex items-center justify-between transition-colors ${
                    preferences.includes('buffet')
                      ? 'border-primary bg-surface-container text-primary font-semibold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={preferences.includes('buffet')}
                      onChange={() => togglePreference('buffet')}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-sm">Prasmanan Utama</span>
                  </div>
                  <Utensils className="w-5 h-5 text-gold-dark shrink-0" />
                </label>

                <label
                  className={`p-3.5 rounded border cursor-pointer flex items-center justify-between transition-colors ${
                    preferences.includes('joglo')
                      ? 'border-primary bg-surface-container text-primary font-semibold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={preferences.includes('joglo')}
                      onChange={() => togglePreference('joglo')}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-sm">Pondok Joglo</span>
                  </div>
                  <Soup className="w-5 h-5 text-gold-dark shrink-0" />
                </label>

                <label
                  className={`p-3.5 rounded border cursor-pointer flex items-center justify-between transition-colors ${
                    preferences.includes('bundle')
                      ? 'border-primary bg-surface-container text-primary font-semibold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={preferences.includes('bundle')}
                      onChange={() => togglePreference('bundle')}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-sm">Wedding Package All-In</span>
                  </div>
                  <Package className="w-5 h-5 text-gold-dark shrink-0" />
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4 border-t border-slate-border">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-lg font-semibold text-base flex items-center justify-center gap-2 shadow-md transition-all bg-primary hover:bg-navy-dark text-white cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-5 h-5 text-gold-accent" />
                <span>{isSubmitting ? 'Menghitung Rekomendasi...' : 'Kalkulasi & Tampilkan Rekomendasi Pintar'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

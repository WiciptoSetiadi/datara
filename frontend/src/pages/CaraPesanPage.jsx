import React from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Calendar, Landmark, ShieldCheck, ArrowRight, CreditCard, CheckCircle2 } from 'lucide-react';

export default function CaraPesanPage() {
  const steps = [
    {
      number: '01',
      title: 'Hitung Kebutuhan & Rekomendasi Menu',
      desc: 'Masukkan jumlah undangan fisik/digital dan batas anggaran Anda. Sistem inferensi Reza Catering akan menghitung estimasi porsi riil dan menyusun konfigurasi menu terbaik.',
      Icon: Calculator,
      action: { label: 'Buka Form Rekomendasi', to: '/recommendation' }
    },
    {
      number: '02',
      title: 'Cek Ketersediaan Kuota Kalender',
      desc: 'Pilih tanggal rencana resepsi Anda. Reza Catering memberlakukan kuota ketat maksimal 3 acara per tanggal untuk menjaga higienitas dan mutu masakan prima.',
      Icon: Calendar,
      action: { label: 'Lihat Kalender Kuota', to: '/calendar' }
    },
    {
      number: '03',
      title: 'Isi Formulir & Pembayaran DP Resmi',
      desc: 'Lengkapi data pemesan dan lokasi venue. Lakukan pembayaran Down Payment (DP) minimal Rp1.000.000 ke rekening resmi BCA 018-999-2345 a.n CV REZA BOGA PERKASA.',
      Icon: Landmark,
      action: { label: 'Panduan Form Reservasi', to: '/booking' }
    },
    {
      number: '04',
      title: 'Verifikasi Admin & Sesi Food Tasting',
      desc: 'Admin memverifikasi bukti transfer dan mengunci tanggal resmi Anda. Anda dipersilakan menjadwalkan sesi Food Tasting gratis di Rumah Produksi Jl. Banyu Urip Lor IIIC No. 4 Surabaya.',
      Icon: ShieldCheck,
      action: { label: 'Jadwalkan Tasting via WA', to: 'https://wa.me/6281234567890', isExternal: true }
    }
  ];

  return (
    <div className="py-12 bg-surface-container-low min-h-screen space-y-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Cara Pesan & Alur Pembayaran DP Resmi
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">
            Langkah mudah mengunci tanggal resepsi pernikahan Anda dengan aman dan terverifikasi di Reza Catering Surabaya.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-border rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-6 relative overflow-hidden"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-4xl font-extrabold text-gold-dark/40">
                    {step.number}
                  </span>
                  <div className="w-10 h-10 rounded bg-primary text-gold-light flex items-center justify-center">
                    <step.Icon className="w-5 h-5" />
                  </div>
                </div>

                <h3 className="font-serif text-xl font-bold text-primary">
                  {step.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-muted leading-relaxed">
                  {step.desc}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                {step.action.isExternal ? (
                  <a
                    href={step.action.to}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-surface-container hover:bg-surface-container-high text-primary text-xs font-semibold py-2.5 rounded transition-colors"
                  >
                    <span>{step.action.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <Link
                    to={step.action.to}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-navy-dark text-white text-xs font-semibold py-2.5 rounded transition-colors"
                  >
                    <span>{step.action.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* BANK ACCOUNT CARD & DP POLICIES */}
        <div className="bg-white border border-slate-border rounded-xl p-8 shadow-sm space-y-6">
          <h2 className="font-serif text-2xl font-bold text-primary border-b border-slate-border pb-3 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-gold-dark" />
            Informasi Rekening Resmi & Kebijakan Pembayaran
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="p-6 rounded-lg bg-surface-container space-y-4 border border-gold-dark/30">
              <span className="text-xs font-bold text-primary uppercase tracking-wider block">
                Rekening Resmi Perusahaan (BCA)
              </span>
              <div className="space-y-1 font-mono">
                <p className="text-2xl font-extrabold text-primary">018-999-2345</p>
                <p className="text-xs font-sans text-slate-muted">Atas Nama: <strong>CV REZA BOGA PERKASA</strong></p>
                <p className="text-xs font-sans text-slate-muted">Bank Central Asia (BCA) KCP Surabaya</p>
              </div>
              <p className="text-xs text-rose-700 font-medium">
                * Waspada penipuan! Reza Catering tidak pernah meminta transfer ke rekening pribadi atas nama perorangan.
              </p>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-muted">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Uang Muka (DP) Minimal:</strong> Rp1.000.000 untuk penguncian kuota tanggal resmi pada kalender.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Pelunasan Pembayaran:</strong> Diselesaikan paling lambat H-7 sebelum hari acara resepsi.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Bukti Pembayaran:</strong> Diunggah melalui formulir reservasi atau dikirimkan ke WhatsApp resmi kami.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Kwitansi Resmi:</strong> Invoice resmi bertanda tangan & stempel basah akan diterbitkan setelah verifikasi.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

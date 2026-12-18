import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, ShieldCheck, ChevronRight, Mail } from 'lucide-react';

function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
    </svg>
  );
}

export default function Footer() {
  const serviceLinks = [
    { label: 'Katalog Paket & Menu', to: '/menu' },
    { label: 'Wedding Package', to: '/wedding-package' },
    { label: 'Simulasi & Rekomendasi Menu', to: '/recommendation' },
    { label: 'Kalender Ketersediaan Tanggal', to: '/calendar' },
  ];

  const guideLinks = [
    { label: 'Cara Pesan & Skema DP', to: '/cara-pesan' },
    { label: 'Testimoni Pengantin', to: '/testimoni' },
    { label: 'FAQ & Tanya Jawab', to: '/faq' },
  ];

  return (
    <footer className="bg-primary text-white pt-14 pb-10 border-t border-gold-dark/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Col 1: Brand Info (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <span className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">
                REZA CATERING
              </span>
              <p className="text-xs font-sans tracking-[0.2em] text-gold-light uppercase mt-1">
                Eksklusif • Higienis • Berkah
              </p>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Spesialis tata boga pernikahan dan acara berkelas di Surabaya & sekitarnya.
              Berkomitmen menjaga cita rasa autentik dengan batas maksimal 3 acara terkonfirmasi per tanggal.
            </p>
            <div className="pt-1 flex items-center gap-2 text-xs text-gold-light font-medium">
              <ShieldCheck className="w-4 h-4 text-gold-accent shrink-0" />
              <span>100% Halal MUI Certified</span>
            </div>
          </div>

          {/* Col 2: Layanan & Pemesanan (3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-serif text-base text-gold-light font-semibold tracking-wide border-b border-white/10 pb-2.5">
              Layanan & Pemesanan
            </h4>
            <ul className="space-y-2.5 text-sm">
              {serviceLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-1.5 text-slate-300 hover:text-gold-light transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-gold-accent/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Panduan & Informasi (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-serif text-base text-gold-light font-semibold tracking-wide border-b border-white/10 pb-2.5">
              Panduan Tamu
            </h4>
            <ul className="space-y-2.5 text-sm">
              {guideLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-1.5 text-slate-300 hover:text-gold-light transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-gold-accent/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Lokasi & Kontak (3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-serif text-base text-gold-light font-semibold tracking-wide border-b border-white/10 pb-2.5">
              Lokasi & Kontak
            </h4>
            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-accent shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white text-xs uppercase tracking-wider">
                    Kantor Utama
                  </p>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Jl.+Simo+Rukun+IV%2F17%2C+Surabaya%2C+Jawa+Timur"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-slate-300 hover:text-gold-light hover:underline transition-colors leading-snug inline-block"
                  >
                    Jl. Simo Rukun IV/17, Surabaya, Jawa Timur
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-accent shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white text-xs uppercase tracking-wider">
                    Dapur & Food Tasting
                  </p>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Jl.+Banyu+Urip+Lor+IIIC+No.+4%2C+Surabaya"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-slate-300 hover:text-gold-light hover:underline transition-colors leading-snug inline-block"
                  >
                    Jl. Banyu Urip Lor IIIC No. 4, Surabaya
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <Phone className="w-4 h-4 text-gold-accent shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <a
                    href="https://wa.me/628212580081"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-slate-200 hover:text-gold-light transition-colors block"
                  >
                    WhatsApp 1: 0821-2580-081
                  </a>
                  <a
                    href="https://wa.me/6282231353350"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-slate-200 hover:text-gold-light transition-colors block"
                  >
                    WhatsApp 2: 0822-3135-3350
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold-accent shrink-0" />
                <a
                  href="mailto:cateringreza48@gmail.com"
                  className="text-sm text-slate-200 hover:text-gold-light transition-colors"
                >
                  cateringreza48@gmail.com
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <InstagramIcon className="w-4 h-4 text-gold-accent shrink-0" />
                <a
                  href="https://instagram.com/official_catering_reza"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-slate-200 hover:text-gold-light transition-colors"
                >
                  @official_catering_reza
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <TikTokIcon className="w-4 h-4 text-gold-accent shrink-0" />
                <a
                  href="https://tiktok.com/@cateringsurabayareza"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-slate-200 hover:text-gold-light transition-colors"
                >
                  @cateringsurabayareza
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Reza Catering Surabaya. Hak Cipta Dilindungi Undang-Undang.</p>
          <p className="text-gold-light/90 tracking-widest uppercase text-[11px]">
            Catering Pernikahan &amp; Berbagai Acara Spesial
          </p>
        </div>
      </div>
    </footer>
  );
}

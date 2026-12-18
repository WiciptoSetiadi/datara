import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Calendar, Sparkles, ShieldCheck, ChevronDown, ClipboardList, UserCheck } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const { customerUser } = useCatering();
  const customerFirstName = customerUser?.name ? String(customerUser.name).trim().split(/\s+/)[0] : '';

  const primaryLinks = [
    { label: 'Beranda', to: '/' },
    { label: 'Menu', to: '/menu' },
    { label: 'Wedding Package', to: '/wedding-package' },
    { label: 'Kalender', to: '/calendar' },
  ];

  const infoLinks = [
    { label: 'Cara Pesan & DP', to: '/cara-pesan' },
    { label: 'Testimoni Pengantin', to: '/testimoni' },
    { label: 'FAQ & Tanya Jawab', to: '/faq' },
  ];

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const isInfoActive = infoLinks.some((l) => isActive(l.to));

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setInfoOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    let ticking = false;

    const updateScrollState = () => {
      const y = window.scrollY;
      // Hysteresis band (16px..56px) prevents sticky header height changes from oscillating scrollY
      setIsScrolled((prev) => {
        if (!prev && y > 56) return true;
        if (prev && y < 16) return false;
        return prev;
      });
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollState);
      }
    };

    updateScrollState();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      {/* Top Banner: scrolls naturally with the page instead of resizing the sticky header */}
      <div className="bg-primary text-gold-light text-xs py-2 px-4 font-sans tracking-wide flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-gold-accent shrink-0" />
          <span>100% Halal & Bersertifikat</span>
        </span>
        <span className="hidden md:inline text-gold-dark/70">•</span>
        <span className="hidden md:inline text-slate-200">
          Maksimal 3 Acara Terkonfirmasi Per Tanggal
        </span>
        <span className="hidden sm:inline text-gold-dark/70">•</span>
        <a
          href="https://wa.me/628212580081?text=Halo%20Reza%20Catering,%20saya%20ingin%20konsultasi%20acara"
          target="_blank"
          rel="noopener noreferrer"
          className="text-gold-light hover:text-white underline underline-offset-2 transition-colors"
        >
          WhatsApp: 0821-2580-081
        </a>
      </div>

      <header
        className={`sticky top-0 z-50 transition-colors duration-300 border-b ${
          isScrolled
            ? 'bg-surface/95 backdrop-blur-md shadow-md border-gold-dark/30'
            : 'glass-header border-gold-dark/20'
        }`}
      >
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className={`flex items-center justify-between gap-4 transition-[height] duration-200 ease-out ${
              isScrolled ? 'h-[60px]' : 'h-[72px]'
            }`}
          >
          {/* Brand Logo */}
          <Link to="/" className="flex flex-col shrink-0 group">
            <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-primary group-hover:text-gold-dark transition-colors leading-none">
              REZA CATERING
            </span>
            <span className="text-[10px] sm:text-[11px] font-sans font-medium tracking-[0.2em] text-slate-muted uppercase mt-1">
              Surabaya • Wedding & Event
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-2">
            {primaryLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3.5 py-2 rounded-md text-sm whitespace-nowrap transition-all duration-200 inline-flex items-center gap-1.5 ${
                  isActive(link.to)
                    ? 'font-semibold text-primary bg-surface-container border-b-2 border-gold-accent'
                    : 'font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                }`}
              >
                {link.highlight && (
                  <Sparkles className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                )}
                <span>{link.label}</span>
              </Link>
            ))}

            {/* Dropdown Informasi */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setInfoOpen((prev) => !prev)}
                className={`px-3.5 py-2 rounded-md text-sm whitespace-nowrap transition-all duration-200 inline-flex items-center gap-1 ${
                  isInfoActive
                    ? 'font-semibold text-primary bg-surface-container border-b-2 border-gold-accent'
                    : 'font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                }`}
              >
                <span>Informasi</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${infoOpen ? 'rotate-180' : ''}`} />
              </button>

              {infoOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-slate-border py-1.5 z-50">
                  {infoLinks.map((sub) => (
                    <Link
                      key={sub.to}
                      to={sub.to}
                      onClick={() => setInfoOpen(false)}
                      className={`block px-4 py-2.5 text-sm transition-colors ${
                        isActive(sub.to)
                          ? 'bg-surface-container font-semibold text-primary'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                      }`}
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Action & Admin Portal Link */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Link
              to="/my-bookings"
              title={
                customerUser
                  ? `Login aktif: ${customerUser.name} (${customerUser.email})`
                  : 'Lacak pesanan tanpa login atau masuk akun pelanggan'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                customerUser
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-100'
                  : isActive('/my-bookings')
                    ? 'bg-surface-container text-primary font-semibold'
                    : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
              }`}
            >
              {customerUser ? (
                <>
                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{customerFirstName || 'Akun Saya'}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-label="Sedang login" />
                </>
              ) : (
                <>
                  <ClipboardList className="w-4 h-4 text-gold-dark shrink-0" />
                  <span>Pesanan Saya</span>
                </>
              )}
            </Link>

            <Link
              to="/recommendation"
              className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm hover:shadow transition-all border border-gold-dark/40 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-gold-accent shrink-0" />
              <span>Simulasi & Rekomendasi</span>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-1.5 bg-primary text-white text-xs sm:text-sm font-medium px-3 py-2 rounded-lg whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-gold-accent" />
              <span>Rekomendasi</span>
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-primary hover:bg-surface-container-low focus:outline-none"
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="lg:hidden bg-surface border-b border-slate-border px-4 pt-3 pb-6 space-y-4 shadow-lg">
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-muted">
              Menu Utama
            </p>
            {primaryLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-md text-base ${
                  isActive(link.to)
                    ? 'bg-surface-container font-semibold text-primary border-l-4 border-gold-accent'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                {link.highlight && (
                  <Sparkles className="w-4 h-4 text-gold-dark shrink-0" />
                )}
                <span>{link.label}</span>
              </Link>
            ))}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-border">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-muted">
              Panduan & Informasi
            </p>
            {infoLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setIsOpen(false)}
                className={`block px-3 py-2.5 rounded-md text-base ${
                  isActive(link.to)
                    ? 'bg-surface-container font-semibold text-primary border-l-4 border-gold-accent'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-border flex flex-col gap-2.5">
            <Link
              to="/my-bookings"
              onClick={() => setIsOpen(false)}
              className={`flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg text-sm font-semibold ${
                customerUser
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-surface-container text-primary'
              }`}
            >
              {customerUser ? (
                <>
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  <span>{customerFirstName || 'Akun Saya'}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                </>
              ) : (
                <>
                  <ClipboardList className="w-4 h-4 text-gold-dark" />
                  <span>Pesanan Saya</span>
                </>
              )}
            </Link>
            <Link
              to="/calendar"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg border border-primary text-primary text-sm font-semibold"
            >
              <Calendar className="w-4 h-4" />
              <span>Cek Kuota Kalender Tanggal</span>
            </Link>
          </div>
        </div>
      )}
      </header>
    </>
  );
}

import React from 'react';
import { Link, useLocation, useNavigate, Navigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  UtensilsCrossed,
  Layers,
  DollarSign,
  LogOut,
  ShieldCheck,
  ChevronRight,
  ClipboardList,
  Store,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function AdminLayout() {
  const { adminUser, logoutAdmin } = useCatering();
  const location = useLocation();
  const navigate = useNavigate();

  if (!adminUser) {
    return <Navigate to="/admin/login" replace />;
  }

  const navItems = [
    { label: 'Dashboard Ikhtisar', to: '/admin', icon: LayoutDashboard },
    { label: 'Manajemen Booking & DP', to: '/admin/bookings', icon: ClipboardList },
    { label: 'Kalender Operasional', to: '/admin/calendar', icon: CalendarDays },
    { label: 'Paket Katalog 2027', to: '/admin/services', icon: DollarSign },
    { label: 'Menu Joglo & Snack Box', to: '/admin/menus', icon: UtensilsCrossed },
    { label: 'Wedding Package 2027', to: '/admin/bundles', icon: Layers },
  ];

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface-container-low flex flex-col md:flex-row">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-primary text-white flex flex-col justify-between shrink-0 border-r border-primary-container">
        <div>
          {/* Brand & User Info */}
          <div className="p-6 border-b border-primary-container space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-gold-accent" />
              <span className="font-serif text-lg font-bold tracking-tight text-white">
                Admin Reza Catering
              </span>
            </div>
            <div className="p-2.5 rounded bg-primary-container/80 text-[11px] text-on-primary-container">
              <p className="font-semibold text-white">{adminUser.name}</p>
              <p className="truncate text-gold-light">{adminUser.email}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gold-accent text-navy-dark shadow-sm'
                      : 'text-on-primary-container hover:bg-primary-container hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-primary-container space-y-2">
          <Link
            to="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded text-xs text-on-primary-container hover:text-white hover:bg-primary-container"
          >
            <span className="flex items-center gap-2">
              <Store className="w-4 h-4 text-gold-dark" />
              <span>Lihat Website Tamu</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs text-rose-300 hover:text-rose-100 hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun Admin</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-6 sm:p-10 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginAdmin, adminUser, showFeedback } = useCatering();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (adminUser) {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      const msg = 'Silakan masukkan email dan kata sandi admin.';
      setError(msg);
      showFeedback({ type: 'error', title: 'Data Login Belum Lengkap', message: msg });
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await loginAdmin(email.trim(), password);
      if (result.success) {
        navigate('/admin', { replace: true });
        showFeedback({
          type: 'success',
          title: 'Login Admin Berhasil',
          message: `Selamat bertugas, ${result.user?.name || 'Admin'}!`,
        });
      } else {
        setError(result.message);
        showFeedback({
          type: 'error',
          title: 'Login Admin Gagal',
          message: result.message,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-primary flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 space-y-8 border-2 border-gold-dark/40">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-muted hover:text-primary mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda Website</span>
          </Link>
          <div className="w-14 h-14 mx-auto rounded-full bg-primary text-gold-light flex items-center justify-center shadow-md">
            <ShieldCheck className="w-8 h-8 text-gold-accent" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-primary">
            Portal Masuk Admin
          </h1>
          <p className="text-xs text-slate-muted">
            Halaman khusus pengelola Reza Catering. Masukkan alamat <strong>email</strong> dan <strong>kata sandi</strong> admin resmi untuk mengelola reservasi, verifikasi DP, dan katalog menu.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form noValidate onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-primary uppercase">Email Admin</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-muted absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rezacatering.com"
                className="w-full pl-9 pr-3 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-primary uppercase">Kata Sandi</label>
              <button
                type="button"
                onClick={() =>
                  showFeedback({
                    type: 'success',
                    title: 'Panduan Pemulihan Kata Sandi Admin',
                    confirmLabel: 'Mengerti',
                    message:
                      'Untuk keamanan portal admin, reset kata sandi hanya dilakukan oleh Super Admin / pengelola server Reza Catering. Silakan hubungi tim pengelola database atau WhatsApp resmi internal.',
                  })
                }
                className="text-[11px] font-semibold text-gold-dark hover:underline cursor-pointer"
              >
                Lupa Kata Sandi?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-muted absolute left-3 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-primary transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-primary hover:bg-navy-dark text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 shadow transition-colors cursor-pointer disabled:opacity-60"
          >
            <span>{isSubmitting ? 'Memverifikasi Akun...' : 'Masuk ke Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="p-3 bg-surface-container rounded text-[11px] text-slate-muted space-y-1">
          <p className="font-semibold text-primary">Akun Admin Seeder Backend:</p>
          <p>Email: <code className="font-mono text-primary">admin@rezacatering.com</code></p>
          <p>Kata Sandi: <code className="font-mono text-primary">AdminReza123!</code></p>
        </div>
      </div>
    </div>
  );
}

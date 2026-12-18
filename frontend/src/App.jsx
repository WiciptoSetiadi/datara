import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CateringProvider } from './context/CateringContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ChatbotWidget from './components/common/ChatbotWidget';

// Customer Pages
import LandingPage from './pages/LandingPage';
import MenuPage from './pages/MenuPage';
import WeddingPackagePage from './pages/WeddingPackagePage';
import ComparePackagesPage from './pages/ComparePackagesPage';
import PackageDetailPage from './pages/PackageDetailPage';
import CustomizeMenuPage from './pages/CustomizeMenuPage';
import AddonsPage from './pages/AddonsPage';
import OrderSummaryPage from './pages/OrderSummaryPage';
import RecommendationFormPage from './pages/RecommendationFormPage';
import RecommendationResultsPage from './pages/RecommendationResultsPage';
import CalendarPage from './pages/CalendarPage';
import BookingPage from './pages/BookingPage';
import BookingDetailPage from './pages/BookingDetailPage';
import MyBookingsPage from './pages/MyBookingsPage';
import CaraPesanPage from './pages/CaraPesanPage';
import TestimonialsPage from './pages/TestimonialsPage';
import FaqPage from './pages/FaqPage';

// Admin Pages
import AdminLayout from './components/layout/AdminLayout';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminCalendarPage from './pages/admin/AdminCalendarPage';
import AdminServicesPage from './pages/admin/AdminServicesPage';
import AdminMenusPage from './pages/admin/AdminMenusPage';
import AdminBundlesPage from './pages/admin/AdminBundlesPage';
import AdminRulesPage from './pages/admin/AdminRulesPage';

// Scroll to top on route change so every page loads cleanly from the top
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

// Customer Layout wrapper (Header + Content + Footer)
function CustomerLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      <ChatbotWidget />
    </div>
  );
}

export default function App() {
  return (
    <CateringProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public Customer Routes (Full Guest Experience) */}
          <Route path="/" element={<CustomerLayout><LandingPage /></CustomerLayout>} />
          <Route path="/menu" element={<CustomerLayout><MenuPage /></CustomerLayout>} />
          <Route path="/menu/bandingkan" element={<CustomerLayout><ComparePackagesPage /></CustomerLayout>} />
          <Route path="/menu/paket/:code" element={<CustomerLayout><PackageDetailPage /></CustomerLayout>} />
          <Route path="/menu/susun/:code" element={<CustomerLayout><CustomizeMenuPage /></CustomerLayout>} />
          <Route path="/menu/tambahan" element={<CustomerLayout><AddonsPage /></CustomerLayout>} />
          <Route path="/menu/ringkasan" element={<CustomerLayout><OrderSummaryPage /></CustomerLayout>} />
          <Route path="/wedding-package" element={<CustomerLayout><WeddingPackagePage /></CustomerLayout>} />
          <Route path="/packages" element={<Navigate to="/wedding-package" replace />} />
          <Route path="/recommendation" element={<CustomerLayout><RecommendationFormPage /></CustomerLayout>} />
          <Route path="/recommendation/results" element={<CustomerLayout><RecommendationResultsPage /></CustomerLayout>} />
          <Route path="/calendar" element={<CustomerLayout><CalendarPage /></CustomerLayout>} />
          <Route path="/booking" element={<CustomerLayout><BookingPage /></CustomerLayout>} />
          <Route path="/booking/:id" element={<CustomerLayout><BookingDetailPage /></CustomerLayout>} />
          <Route path="/my-bookings" element={<CustomerLayout><MyBookingsPage /></CustomerLayout>} />
          <Route path="/cara-pesan" element={<CustomerLayout><CaraPesanPage /></CustomerLayout>} />
          <Route path="/testimoni" element={<CustomerLayout><TestimonialsPage /></CustomerLayout>} />
          <Route path="/faq" element={<CustomerLayout><FaqPage /></CustomerLayout>} />

          {/* Admin Auth Route */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="calendar" element={<AdminCalendarPage />} />
            <Route path="services" element={<AdminServicesPage />} />
            <Route path="menus" element={<AdminMenusPage />} />
            <Route path="bundles" element={<AdminBundlesPage />} />
            <Route path="rules" element={<AdminRulesPage />} />
          </Route>

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </CateringProvider>
  );
}

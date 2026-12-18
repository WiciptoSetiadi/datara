import api from './api';
import { mapBackendBooking } from './cateringApi';

/**
 * Map backend booking with full payment records for Admin management.
 */
export function mapAdminBooking(b) {
  const base = mapBackendBooking(b);
  const payments = (b.payments || []).map((p) => ({
    id: p.id,
    booking_id: p.booking_id,
    amount: Number(p.amount || 0),
    payment_type: p.payment_type || 'dp',
    proof_url: p.proof_url || '',
    verification_status: p.verification_status || 'pending',
    rejection_reason: p.rejection_reason || '',
    payment_date: p.payment_date || p.createdAt,
  }));

  return {
    ...base,
    paid_amount: Number(b.paid_amount || 0),
    remaining_amount:
      b.remaining_amount !== undefined
        ? Number(b.remaining_amount)
        : Math.max(0, base.total_cost - Number(b.paid_amount || 0)),
    payments,
  };
}

// 1. Dashboard Stats
export async function fetchAdminDashboard() {
  const res = await api.get('/admin/dashboard');
  return res.data?.data || {
    bookings_by_status: {},
    payments_by_status: {},
    total_verified_revenue: 0,
  };
}

// 2. Bookings Management
export async function fetchAdminBookings(params = {}) {
  const res = await api.get('/admin/bookings', {
    params: { limit: 100, ...params },
  });
  const rows = res.data?.data || [];
  return {
    bookings: rows.map(mapAdminBooking),
    meta: res.data?.meta,
  };
}

export async function updateAdminBookingStatus(bookingBackendId, status) {
  const res = await api.patch(`/admin/bookings/${bookingBackendId}/status`, { status });
  return res.data?.data;
}

// 3. Payments Management
export async function fetchAdminPayments(params = {}) {
  const res = await api.get('/admin/payments', {
    params: { limit: 100, ...params },
  });
  return {
    payments: res.data?.data || [],
    meta: res.data?.meta,
  };
}

export async function verifyAdminPayment(paymentId, { verification_status, rejection_reason = null }) {
  const res = await api.patch(`/admin/payments/${paymentId}/verify`, {
    verification_status,
    rejection_reason,
  });
  return res.data?.data;
}

// 4. Master Services CRUD (/api/admin/services)
export async function fetchAdminServices() {
  const res = await api.get('/admin/services', { params: { limit: 100 } });
  return res.data?.data || [];
}

export async function createAdminService(payload) {
  const res = await api.post('/admin/services', payload);
  return res.data?.data;
}

export async function updateAdminService(id, payload) {
  const res = await api.patch(`/admin/services/${id}`, payload);
  return res.data?.data;
}

export async function deleteAdminService(id) {
  const res = await api.delete(`/admin/services/${id}`);
  return res.data?.data;
}

// 5. Menus CRUD (/api/admin/menus)
export async function fetchAdminMenus() {
  const res = await api.get('/admin/menus', { params: { limit: 100 } });
  return res.data?.data || [];
}

export async function createAdminMenu(payload) {
  const res = await api.post('/admin/menus', payload);
  return res.data?.data;
}

export async function updateAdminMenu(id, payload) {
  const res = await api.patch(`/admin/menus/${id}`, payload);
  return res.data?.data;
}

export async function deleteAdminMenu(id) {
  const res = await api.delete(`/admin/menus/${id}`);
  return res.data?.data;
}

// 6. Bundles CRUD (/api/admin/bundles)
export async function fetchAdminBundles() {
  const res = await api.get('/admin/bundles', { params: { limit: 100 } });
  return res.data?.data || [];
}

export async function createAdminBundle(payload) {
  const res = await api.post('/admin/bundles', payload);
  return res.data?.data;
}

export async function updateAdminBundle(id, payload) {
  const res = await api.patch(`/admin/bundles/${id}`, payload);
  return res.data?.data;
}

export async function deleteAdminBundle(id) {
  const res = await api.delete(`/admin/bundles/${id}`);
  return res.data?.data;
}

// 7. Recommendation Rules CRUD (/api/admin/recommendation-rules)
export async function fetchAdminRules() {
  const res = await api.get('/admin/recommendation-rules', { params: { limit: 100 } });
  return res.data?.data || [];
}

export async function createAdminRule(payload) {
  const res = await api.post('/admin/recommendation-rules', payload);
  return res.data?.data;
}

export async function updateAdminRule(id, payload) {
  const res = await api.patch(`/admin/recommendation-rules/${id}`, payload);
  return res.data?.data;
}

export async function deleteAdminRule(id) {
  const res = await api.delete(`/admin/recommendation-rules/${id}`);
  return res.data?.data;
}

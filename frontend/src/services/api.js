import axios from 'axios';

function normalizeApiBaseUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return 'http://localhost:5001/api';
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

const ACCESS_TOKEN_KEY = 'reza_access_token';
const REFRESH_TOKEN_KEY = 'reza_refresh_token';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setAuthTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearAuthTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

const ERROR_CODE_MESSAGES = {
  INVALID_EVENT_DATE: 'Tanggal acara tidak valid atau sudah terlewat. Silakan pilih tanggal mulai hari ini.',
  DATE_OUT_OF_RANGE: 'Tanggal acara melebihi batas pemesanan maksimal 1 tahun (365 hari) ke depan.',
  DATE_FULLY_BOOKED: 'Mohon maaf, kuota pada tanggal tersebut sudah penuh (3/3 acara terkonfirmasi). Silakan pilih tanggal lain.',
  MIN_INVITATIONS_NOT_MET: 'Jumlah undangan minimal adalah 100 undangan sesuai ketentuan Reza Catering.',
  BUNDLE_CAPACITY_EXCEEDED: 'Jumlah undangan melebihi batas kapasitas maksimal paket bundling yang dipilih.',
  BUNDLE_CUSTOMIZATION_NOT_ALLOWED: 'Paket bundling bersifat tetap dan tidak dapat dikustomisasi.',
  MIN_DP_NOT_MET: 'Nominal Down Payment (DP) minimal adalah Rp1.000.000.',
  PAYMENT_EXCEEDS_TOTAL: 'Nominal pembayaran melebihi sisa tagihan pemesanan.',
  INVALID_PAYMENT_AMOUNT: 'Nominal pembayaran harus lebih besar dari Rp0.',
  PRICE_MANIPULATION_DETECTED: 'Terjadi ketidaksesuaian perhitungan harga dengan server. Silakan ulangi pemilihan paket.',
  EMAIL_EXISTS: 'Alamat email ini sudah terdaftar. Silakan gunakan menu Masuk Akun atau email lain.',
  BOOKING_NOT_FOUND: 'Data pesanan tidak ditemukan. Pastikan kode booking dan nomor WhatsApp sudah sesuai.',
  PHONE_REQUIRED: 'Nomor WhatsApp pemesan wajib diisi untuk melacak pesanan.',
  INVALID_PHONE: 'Format nomor WhatsApp tidak valid.',
  INVALID_EVENT_TYPE: 'Jenis acara yang dipilih tidak valid.',
  TOO_MANY_REQUESTS: 'Terlalu banyak percobaan dalam waktu singkat. Silakan tunggu beberapa menit lalu coba lagi.',
};

/**
 * Extract user-friendly Indonesian error message from an Axios error response.
 */
export function getApiErrorMessage(error, fallback = 'Terjadi kesalahan saat menghubungi server.') {
  const status = error?.response?.status;
  const code = error?.response?.data?.code;
  const rawMessage = error?.response?.data?.message || '';
  const details = error?.response?.data?.details;

  if (code && ERROR_CODE_MESSAGES[code]) {
    return ERROR_CODE_MESSAGES[code];
  }

  if (status === 429) {
    const retryAfterSec = Number(error?.response?.headers?.['retry-after'] || 0);
    if (retryAfterSec > 0) {
      const mins = Math.max(1, Math.ceil(retryAfterSec / 60));
      return `Batas keamanan percobaan autentikasi server (maks. 20 permintaan / 15 menit) sedang penuh. Silakan tunggu sekitar ${mins} menit atau restart terminal server backend untuk mereset segera.`;
    }
    return ERROR_CODE_MESSAGES.TOO_MANY_REQUESTS;
  }

  if (rawMessage.toLowerCase().includes('invalid email or password')) {
    return 'Email atau kata sandi yang Anda masukkan tidak sesuai. Silakan periksa kembali.';
  }

  if (code === 'VALIDATION_ERROR' && Array.isArray(details) && details.length > 0) {
    const first = details[0];
    if (first?.path?.includes('location')) {
      return 'Alamat gedung / lokasi acara terlalu singkat. Mohon isi alamat lengkap minimal 3 karakter.';
    }
    if (first?.path?.includes('password')) {
      return 'Kata sandi minimal terdiri dari 6 karakter.';
    }
    if (first?.path?.includes('email')) {
      return 'Format alamat email tidak valid.';
    }
    return `Data belum sesuai: ${first.message}`;
  }

  if (rawMessage) {
    return rawMessage;
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server. Silakan periksa koneksi internet Anda atau coba beberapa saat lagi.';
  }
  return error?.message || fallback;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

// Attach access_token automatically if available
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Single-flight refresh token handler to prevent refresh token reuse errors
let isRefreshing = false;
let pendingQueue = [];

function processQueue(error, token = null) {
  pendingQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  pendingQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    // Only attempt refresh once per request, and skip for auth endpoints themselves
    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/register') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearAuthTokens();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          { refresh_token: refreshToken },
          {
            withCredentials: true,
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        const newAccessToken = res.data?.data?.access_token;
        const newRefreshToken = res.data?.data?.refresh_token;
        if (!newAccessToken) {
          throw new Error('Refresh token response missing access_token');
        }

        setAuthTokens({
          accessToken: newAccessToken,
          refreshToken: newRefreshToken || refreshToken,
        });

        processQueue(null, newAccessToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearAuthTokens();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;

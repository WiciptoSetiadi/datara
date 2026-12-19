import axios from 'axios';
import api from './api';
import { calculateEstimatedAttendees } from './recommendationEngine';

export const CHATBOT_PERSONA = {
  name: 'Reza',
  role: 'Asisten Virtual Reza Catering',
};

export const QUICK_PROMPTS = [
  'Daftar harga paket prasmanan',
  'Hitung porsi untuk 200 undangan',
  'Syarat DP & kunci tanggal',
  'Cara lacak status pesanan',
];

const AI_ENDPOINT = (import.meta.env.VITE_AI_API_URL || '').trim();
const AI_ENABLED = String(import.meta.env.VITE_ENABLE_AI ?? 'true').toLowerCase() !== 'false';

function getOrCreateSessionId() {
  try {
    const existing = sessionStorage.getItem('rc_chat_session_id');
    if (existing) return existing;
    const created = `rc-chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem('rc_chat_session_id', created);
    return created;
  } catch {
    return `rc-chat-${Date.now()}`;
  }
}

function extractAiReplyText(payload) {
  if (!payload) return '';
  if (typeof payload === 'string') return payload;
  const inner = payload.data && typeof payload.data === 'object' ? payload.data : payload;
  return (
    inner.reply ||
    inner.response ||
    inner.answer ||
    inner.output ||
    inner.content ||
    (typeof payload.data === 'string' ? payload.data : '') ||
    payload.reply ||
    payload.response ||
    payload.answer ||
    payload.message ||
    ''
  );
}

/**
 * Local hospitality knowledge base fallback (used before VITE_AI_API_URL is connected
 * or when the AI service is temporarily unreachable), reading live catalog prices.
 */
function generateLocalReply(rawMessage, catalog = {}) {
  const q = String(rawMessage || '').trim().toLowerCase();
  const { services = [], jogloMenus = [], bundles = [], faqs = [] } = catalog;

  // 1. Invitation / portion calculation intent (e.g. "200 undangan", "hitung porsi 350")
  const invMatch = q.match(/(\d{2,5})\s*(undangan|tamu)?/);
  if (
    q.includes('porsi') ||
    q.includes('undangan') ||
    q.includes('hitung') ||
    q.includes('rumus')
  ) {
    const count = invMatch ? Number(invMatch[1]) : 200;
    if (count < 100) {
      return {
        reply: `Mohon maaf, minimal pemesanan di Reza Catering adalah 100 undangan. Untuk simulasi mulai 100 undangan, acara pernikahan diestimasi ${calculateEstimatedAttendees('wedding', 100)} porsi dan non-pernikahan ${calculateEstimatedAttendees('non_wedding', 100)} porsi.`,
        actions: [{ label: 'Buka Simulasi Rekomendasi', to: '/recommendation' }],
      };
    }
    const weddingPortions = calculateEstimatedAttendees('wedding', count);
    const nonWeddingPortions = calculateEstimatedAttendees('non_wedding', count);
    return {
      reply:
        `Untuk ${count.toLocaleString('id-ID')} undangan:\n` +
        `• Resepsi Pernikahan: sekitar ${weddingPortions.toLocaleString('id-ID')} porsi (Undangan × 2 × 80% tingkat kehadiran).\n` +
        `• Acara Non-Pernikahan: sekitar ${nonWeddingPortions.toLocaleString('id-ID')} porsi (Undangan × 2).\n\n` +
        'Anda bisa langsung menghitung kombinasi paket sesuai anggaran melalui halaman Rekomendasi.',
      actions: [{ label: 'Hitung Rekomendasi Paket', to: '/recommendation' }],
    };
  }

  // 2. Prasmanan / buffet prices
  if (q.includes('prasmanan') || q.includes('buffet') || (q.includes('harga') && !q.includes('bundling') && !q.includes('gubok') && !q.includes('joglo'))) {
    if (services.length > 0) {
      const list = services
        .map((s) => `• ${s.name}: Rp${Number(s.price_per_portion || 0).toLocaleString('id-ID')} / porsi`)
        .join('\n');
      return {
        reply: `Berikut daftar Paket Prasmanan Utama Reza Catering saat ini:\n${list}\n\nSeluruh paket sudah termasuk peralatan prasmanan lengkap dan pramusaji.`,
        actions: [
          { label: 'Lihat Katalog Menu', to: '/menu' },
          { label: 'Simulasi Sesuai Budget', to: '/recommendation' },
        ],
      };
    }
  }

  // 3. Gubokan / Joglo / Pondokan
  if (q.includes('gubok') || q.includes('gubuk') || q.includes('joglo') || q.includes('pondok')) {
    if (jogloMenus.length > 0) {
      const list = jogloMenus
        .slice(0, 6)
        .map((m) => `• ${m.name}: Rp${Number(m.price_per_portion || 0).toLocaleString('id-ID')} / porsi`)
        .join('\n');
      return {
        reply: `Berikut pilihan menu Gubokan Joglo & Pondokan favorit kami:\n${list}\n\nMenu gubokan dapat dikombinasikan bebas bersama prasmanan utama.`,
        actions: [{ label: 'Lihat Foto & Menu Gubokan', to: '/menu' }],
      };
    }
  }

  // 4. Paket Bundling All-In
  if (q.includes('bundling') || q.includes('bundle') || q.includes('all-in') || q.includes('all in') || q.includes('paket tetap')) {
    if (bundles.length > 0) {
      const list = bundles
        .map(
          (b) =>
            `• ${b.name} (maks. ${b.max_invitations} undangan): Rp${Number(b.price || 0).toLocaleString('id-ID')}`
        )
        .join('\n');
      return {
        reply: `Kami menyediakan Paket Bundling All-In dengan harga tetap:\n${list}`,
        actions: [{ label: 'Lihat Detail Paket Bundling', to: '/packages' }],
      };
    }
  }

  // 5. DP, Payment, Quota & Calendar locking
  if (
    q.includes('dp') ||
    q.includes('bayar') ||
    q.includes('transfer') ||
    q.includes('rekening') ||
    q.includes('kuota') ||
    q.includes('tanggal') ||
    q.includes('jadwal') ||
    q.includes('kunci')
  ) {
    return {
      reply:
        'Ketentuan penguncian jadwal & pembayaran DP di Reza Catering:\n' +
        '• Setiap tanggal dibatasi maksimal 3 acara terkonfirmasi (3/3) demi menjaga kualitas layanan.\n' +
        '• Minimal Down Payment (DP) untuk mengajukan kunci tanggal adalah Rp1.000.000 (ditransfer ke BCA resmi CV Reza Boga Perkasa dan unggah bukti transfer).\n' +
        '• Sisa pelunasan diselesaikan maksimal H-7 sebelum hari acara.',
      actions: [{ label: 'Cek Kalender Ketersediaan', to: '/calendar' }],
    };
  }

  // 6. Order tracking / status check
  if (q.includes('lacak') || q.includes('track') || q.includes('status') || q.includes('kode') || q.includes('invoice') || q.includes('pesanan saya')) {
    return {
      reply:
        'Anda dapat mengecek status pesanan dengan dua cara di menu Pesanan Saya:\n' +
        '1. Tanpa Login: masukkan Kode Booking (misal RC-...) beserta Nomor WhatsApp pemesan pada tab Lacak Kode Booking.\n' +
        '2. Masuk Akun: lihat seluruh daftar riwayat pesanan Anda secara otomatis.',
      actions: [{ label: 'Buka Halaman Pesanan Saya', to: '/my-bookings' }],
    };
  }

  // 7. Location / contact / address
  if (q.includes('alamat') || q.includes('lokasi') || q.includes('kantor') || q.includes('dapur') || q.includes('whatsapp') || q.includes('kontak') || q.includes('surabaya')) {
    return {
      reply:
        'Kantor utama & dapur produksi Reza Catering berlokasi di Surabaya (area Perak / Tanjung Perak). Anda dapat melihat tautan Google Maps resmi pada bagian bawah (footer) halaman atau berkonsultasi langsung dengan admin kami.',
      actions: [{ label: 'Panduan Cara Pesan', to: '/cara-pesan' }],
    };
  }

  // 8.Greeting
  if (/^(halo|hai|hi|hello|pagi|siang|sore|malam|assalamualaikum|permisi)\b/.test(q)) {
    return {
      reply:
        'Halo! Saya Reza, asisten virtual Reza Catering. Saya siap membantu Anda mengecek harga prasmanan & gubokan, menghitung kebutuhan porsi tamu, mengecek syarat kunci tanggal, atau melacak kode booking. Ada yang ingin ditanyakan?',
      actions: [{ label: 'Mulai Simulasi Acara', to: '/recommendation' }],
    };
  }

  // 9. Match FAQ keywords if relevant
  const matchedFaq = faqs.find((f) => {
    const words = q.split(/\s+/).filter((w) => w.length >= 4);
    return words.some(
      (w) => f.question?.toLowerCase().includes(w) || f.answer?.toLowerCase().includes(w)
    );
  });
  if (matchedFaq) {
    return {
      reply: matchedFaq.answer,
      actions: [{ label: 'Lihat Semua FAQ', to: '/faq' }],
    };
  }

  // Default helpful guidance
  return {
    reply:
      'Terima kasih atas pertanyaannya! Saat ini Reza dapat membantu informasi seputar:\n' +
      '• Daftar harga Paket Prasmanan, Gubokan Joglo, & Paket Bundling\n' +
      '• Estimasi jumlah porsi dari jumlah undangan Anda\n' +
      '• Ketentuan kuota 3 acara/hari & minimal DP Rp1.000.000\n' +
      '• Pelacakan status kode booking\n\n' +
      'Silakan ketik topik di atas atau pilih menu di bawah untuk langsung memulai.',
    actions: [
      { label: 'Simulasi Rekomendasi', to: '/recommendation' },
      { label: 'Katalog Menu', to: '/menu' },
    ],
  };
}

/**
 * Send user message to AI Chatbot endpoint (VITE_AI_API_URL) if configured,
 * falling back cleanly to local catalog-aware responder.
 */
export async function sendChatbotMessage({ message, history = [], catalog = {} }) {
  let clickedItems = [];
  try {
    const saved = sessionStorage.getItem('rc_ai_clicked_items');
    if (saved) clickedItems = JSON.parse(saved);
  } catch {
    clickedItems = [];
  }

  const payload = {
    message,
    session_id: getOrCreateSessionId(),
    clicked_items: Array.isArray(clickedItems) ? clickedItems : [],
    history: history.slice(-10).map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    })),
  };

  if (AI_ENABLED || AI_ENDPOINT) {
    try {
      const res = AI_ENDPOINT
        ? await axios.post(AI_ENDPOINT, payload, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 20000,
          })
        : await api.post('/ai/chat', payload, { timeout: 25000 });

      const replyText = extractAiReplyText(res.data);
      if (replyText) {
        const actions = Array.isArray(res.data?.actions || res.data?.data?.actions)
          ? res.data.actions || res.data.data.actions
          : [];
        return {
          reply: replyText,
          actions,
          source: 'ai-api',
        };
      }
    } catch {
      // Fall back gracefully to local catalog knowledge if AI server is offline
    }
  }

  // Slight natural typing delay (350ms) for local mode so interaction feels smooth and natural
  await new Promise((resolve) => setTimeout(resolve, 350));
  return {
    ...generateLocalReply(message, catalog),
    source: 'local',
  };
}

export function isAiEndpointConfigured() {
  return AI_ENABLED || Boolean(AI_ENDPOINT);
}

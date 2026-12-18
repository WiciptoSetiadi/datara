/**
 * Reza Catering — Seed Mock Data
 * Based on PRD business rules and Stitch screens
 */

export const INITIAL_SERVICES = [
  {
    id: 'prasmanan-29',
    name: 'Prasmanan Sapphire',
    type: 'buffet',
    price_per_portion: 29000,
    description: 'Pilihan hemat bernutrisi tinggi dengan cita rasa khas Nusantara.',
    min_portions: 100,
    menu_inclusions: ['Nasi Putih Pandan Wangi', 'Sop Kimlo Bakso Ayam', 'Ayam Goreng Lengkuas', 'Tumis Jagung Manis Buncis', 'Kerupuk Udang', 'Es Buah Segar', 'Air Mineral'],
    badge: 'Ekonomis'
  },
  {
    id: 'prasmanan-32',
    name: 'Prasmanan Emerald (Best Seller)',
    type: 'buffet',
    price_per_portion: 32000,
    description: 'Koleksi hidangan favorit resepsi pernikahan dengan olahan daging sapi istimewa.',
    min_portions: 100,
    menu_inclusions: ['Nasi Putih Pandan Wangi', 'Sop Sehat Ayam Sosis', 'Daging Rolade Asam Manis', 'Ayam Fillet Saus Mentega', 'Capcay Bakso Seafood', 'Kerupuk Udang', 'Es Manado Segar', 'Puding Sutra Cokelat', 'Air Mineral'],
    badge: 'Favorit Pengantin'
  },
  {
    id: 'prasmanan-35',
    name: 'Prasmanan Ruby Royal',
    type: 'buffet',
    price_per_portion: 35000,
    description: 'Menu resepsi agung dengan daging lapis Surabaya dan olahan seafood istimewa.',
    min_portions: 100,
    menu_inclusions: ['Nasi Putih Wangi', 'Sop Buntut Spesial', 'Daging Lapis Legit Surabaya', 'Ayam Panggang Bumbu Rujak', 'Kakap Asam Manis Krispi', 'Mie Goreng Seafood', 'Kerupuk Udang', 'Es Teler Batavia', 'Aneka Puding Buah', 'Air Mineral'],
    badge: 'Best Value'
  },
  {
    id: 'prasmanan-41',
    name: 'Prasmanan Diamond Grand Luxury',
    type: 'buffet',
    price_per_portion: 41000,
    description: 'Kemewahan paripurna dengan rendang sapi Minang, kakap rica, dan dessert lengkap.',
    min_portions: 100,
    menu_inclusions: ['Nasi Putih & Nasi Gurih', 'Sop Iga Sapi Rempah', 'Rendang Daging Sapi Pilihan', 'Ayam Katsu Saus Teriyaki', 'Gurameh Bakar Madu', 'Tumis Brokoli Jamur Shiitake', 'Kerupuk Ikan & Udang', 'Es Kopyor De Coco', 'Puding Karamel & Mini Tartlet', 'Air Mineral'],
    badge: 'Grand Luxury'
  }
];

export const INITIAL_JOGLO_MENUS = [
  {
    id: 'joglo-sate-ayam',
    name: 'Sate Ayam Madura Asli',
    category: 'Gubokan Tradisional',
    price_per_portion: 12000,
    description: 'Daging ayam fillet panggang arang dengan saus kacang gurih legit dan lontong pulen.',
    image: 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'joglo-kambing-guling',
    name: 'Kambing Guling Muda Oven',
    category: 'Live Carving Station',
    price_per_portion: 18000,
    description: 'Kambing muda empuk non-prengus dipanggang bumbu rempah dengan sambal kecap rawit.',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'joglo-bakso-malang',
    name: 'Bakso Campur Malang Istimewa',
    category: 'Gubokan Kuah',
    price_per_portion: 10000,
    description: 'Bakso urat sapi asli, siomay basah, tahu bakso, dan pangsit goreng renyah berkuah kaldu gurih.',
    image: 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'joglo-siomay-bandung',
    name: 'Siomay Bandung Tenggiri',
    category: 'Kukusan',
    price_per_portion: 8000,
    description: 'Siomay ikan tenggiri asli dengan kentang, kol, telur puyuh, pare, dan saus kacang kental.',
    image: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'joglo-zuppa-soup',
    name: 'Zuppa Soup Creamy Corn & Chicken',
    category: 'Western Corner',
    price_per_portion: 12000,
    description: 'Puff pastry renyah mentega menutupi mangkok cream soup jagung ayam hangat gurih.',
    image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'joglo-es-doger',
    name: 'Es Doger Tradisional Santan',
    category: 'Dessert & Minuman',
    price_per_portion: 6000,
    description: 'Es serut santan merah muda dengan tapai singkong, mutiara, ketan hitam, dan susu kental manis.',
    image: 'https://images.unsplash.com/photo-1505394033641-40c6ad1178d7?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'joglo-dimsum',
    name: 'Dimsum Platter Kukus (4 Pcs)',
    category: 'Oriental Corner',
    price_per_portion: 10000,
    description: 'Kombinasi siomay ayam udang, hakau transparan, dan hisit kao berbalut saus chili oil harum.',
    image: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'joglo-lontong-capgomeh',
    name: 'Lontong Cap Go Meh Peranakan',
    category: 'Hidangan Berat Gubokan',
    price_per_portion: 14000,
    description: 'Lontong pulen bersiram opor ayam, sambal goreng ati krecek, telur pindang, dan bubuk kedelai.',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'
  }
];

export const INITIAL_BUNDLES = [
  {
    id: 'bundle-1',
    name: 'Paket Bundling Sahaja (200 Undangan)',
    price: 15000000,
    max_invitations: 200,
    description: 'Paket komplit praktis resepsi syukuran / lamaran gedung berkapasitas 200 undangan.',
    inclusions: [
      'Prasmanan Utama 320 Porsi (Menu Pilihan B)',
      '1 Gubokan Sate Ayam (200 Porsi)',
      '1 Gubokan Es Doger (200 Porsi)',
      'Dekorasi Meja Prasmanan & Gubokan Bunga Segar',
      'Peralatan Roll Top & Meja Piring Keramik Lengkap',
      'Pramusaji Berseragam Rapi 6 Orang'
    ],
    highlight: 'Cocok untuk Intimate Wedding & Lamaran'
  },
  {
    id: 'bundle-2',
    name: 'Paket Bundling Kencana (300 Undangan)',
    price: 20000000,
    max_invitations: 300,
    description: 'Paket paling diminati untuk resepsi gedung menengah Surabaya dengan 2 gubokan favorit.',
    inclusions: [
      'Prasmanan Utama 480 Porsi (Menu Pilihan B)',
      '1 Gubokan Sate Ayam Madura (300 Porsi)',
      '1 Gubokan Bakso Malang Campur (300 Porsi)',
      'Dekorasi Meja Prasmanan Elegan Gold Accent',
      'Peralatan Chafing Dish Stainless Mewah',
      'Pramusaji Profesional 8 Orang & 1 Leader Operasional'
    ],
    highlight: 'Paling Diminati Pengantin Surabaya'
  },
  {
    id: 'bundle-3',
    name: 'Paket Bundling Mahligai Agung (600 Undangan)',
    price: 40000000,
    max_invitations: 600,
    description: 'Paket resepsi agung grand ballroom dengan 3 gubokan premium live carving station.',
    inclusions: [
      'Prasmanan Utama 960 Porsi (Menu Diamond Luxury)',
      '1 Gubokan Kambing Guling Oven (400 Porsi)',
      '1 Gubokan Zuppa Soup Creamy (400 Porsi)',
      '1 Gubokan Siomay Bandung Tenggiri (400 Porsi)',
      'Dekorasi Full Floral Art Centerpiece Meja Buffet',
      'Tim Pramusaji Standby 14 Orang + Koordinator Lapangan Senior'
    ],
    highlight: 'Untuk Resepsi Grand Ballroom & Gedung Besar'
  }
];

export const INITIAL_FAQS = [
  {
    question: 'Berapa minimal jumlah pesanan (undangan) di Reza Catering?',
    answer: 'Minimal pemesanan kami adalah 100 undangan (setara estimasi 160 tamu pada resepsi pernikahan, atau 200 tamu pada acara non-pernikahan).'
  },
  {
    question: 'Mengapa ada kuota maksimal 3 acara per tanggal?',
    answer: 'Untuk menjaga higienitas, kesegaran masakan, dan ketepatan waktu pengiriman serta keindahan dekorasi meja buffet, Reza Catering menerapkan disiplin ketat membatasi maksimal hanya 3 acara confirmed per hari.'
  },
  {
    question: 'Bagaimana ketentuan pembayaran Down Payment (DP)?',
    answer: 'Kunci tanggal resmi memerlukan pembayaran DP minimal Rp1.000.000 melalui transfer rekening bank resmi Reza Catering. Status tanggal baru terkonfirmasi setelah bukti bayar diverifikasi oleh admin.'
  },
  {
    question: 'Apakah calon pengantin bisa melakukan food tasting sebelum memesan?',
    answer: 'Tentu saja! Kami menyediakan sesi Food Tasting gratis di Rumah Produksi kami di Jl. Banyu Urip Lor IIIC No. 4 Surabaya setiap Sabtu & Minggu dengan janji temu terlebih dahulu.'
  },
  {
    question: 'Apakah isi paket bundling bisa diubah atau dikurangi?',
    answer: 'Sesuai ketentuan standar operasional, menu dalam paket bundling bersifat tetap (fixed) untuk menjamin efisiensi dan harga terjangkau. Untuk kebebasan memilih menu satuan, Anda dapat memanfaatkan fitur Rekomendasi Pintar kami.'
  }
];

export const INITIAL_TESTIMONIALS = [
  {
    id: 't-1',
    couple: 'Rizky & Amanda',
    venue: 'Gedung Graha Widya Bhakti Surabaya',
    date: '14 September 2025',
    guests: '600 Tamu Undangan',
    rating: 5,
    quote: 'Masakan rendang daging dan zuppa soup-nya habis tak bersisa! Banyak keluarga besar yang memuji rasa bumbunya mantap dan pelayanannya sangat bersih berkelas.',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 't-2',
    couple: 'Dimas & Clarissa',
    venue: 'Islamic Centre Hall Surabaya',
    date: '28 Oktober 2025',
    guests: '400 Tamu Undangan',
    rating: 5,
    quote: 'Sangat terbantu dengan sistem kuota tanggalnya, kami jadi tenang karena tahu catering tidak menerima orderan berlebih di hari H. Es Doger dan Sate Ayamnya primadona!',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 't-3',
    couple: 'Bagus & Natasha',
    venue: 'Balai Samudera Morokrembangan',
    date: '10 November 2025',
    guests: '750 Tamu Undangan',
    rating: 5,
    quote: 'Dari sesi food tasting di Banyu Urip sampai hari resepsi rasanya konsisten 100%. Tim pramusajinya ramah, sigap refill piring, sangat profesional!',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80'
  }
];

export const INITIAL_BOOKINGS = [
  {
    id: 'RC-202611-001',
    customer_name: 'Budi Santoso',
    customer_phone: '081234567890',
    customer_email: 'budi.santoso@gmail.com',
    event_type: 'wedding',
    event_date: '2026-12-12',
    venue_address: 'Gedung Serbaguna Barunawati, Surabaya',
    invitation_quantity: 250,
    estimated_attendees: 400,
    budget: 20000000,
    configuration_type: 'standar',
    selected_service_name: 'Prasmanan Emerald (Best Seller)',
    selected_menus: ['Prasmanan Emerald', 'Sate Ayam Madura Asli', 'Bakso Campur Malang Istimewa'],
    total_cost: 18400000,
    dp_amount: 2000000,
    payment_status: 'verified',
    booking_status: 'confirmed',
    proof_url: 'https://placehold.co/400x600/png?text=Bukti+Transfer+DP',
    created_at: '2026-11-20T10:30:00Z'
  },
  {
    id: 'RC-202611-002',
    customer_name: 'Siti Rahmawati',
    customer_phone: '082198765432',
    customer_email: 'siti.rahma@yahoo.com',
    event_type: 'wedding',
    event_date: '2026-12-12',
    venue_address: 'Gedung Rohmatul Ummah, Sidoarjo',
    invitation_quantity: 200,
    estimated_attendees: 320,
    budget: 15000000,
    configuration_type: 'bundle',
    selected_service_name: 'Paket Bundling Sahaja (200 Undangan)',
    selected_menus: ['Paket Bundling Sahaja'],
    total_cost: 15000000,
    dp_amount: 1500000,
    payment_status: 'verified',
    booking_status: 'confirmed',
    proof_url: 'https://placehold.co/400x600/png?text=Bukti+Transfer+DP',
    created_at: '2026-11-21T14:15:00Z'
  },
  {
    id: 'RC-202611-003',
    customer_name: 'dr. Hendra Wijaya',
    customer_phone: '081377889900',
    customer_email: 'hendra.wijaya@outlook.com',
    event_type: 'non-wedding',
    event_date: '2026-12-12',
    venue_address: 'Hall Convention Grand City, Surabaya',
    invitation_quantity: 150,
    estimated_attendees: 300,
    budget: 16000000,
    configuration_type: 'hemat',
    selected_service_name: 'Prasmanan Ruby Royal',
    selected_menus: ['Prasmanan Ruby Royal', 'Zuppa Soup Creamy'],
    total_cost: 14100000,
    dp_amount: 1000000,
    payment_status: 'verified',
    booking_status: 'confirmed', // Note: 3rd confirmed on 2026-12-12 -> fully booked!
    proof_url: 'https://placehold.co/400x600/png?text=Bukti+Transfer+DP',
    created_at: '2026-11-22T09:00:00Z'
  },
  {
    id: 'RC-202611-004',
    customer_name: 'Ahmad Fauzi',
    customer_phone: '085712349988',
    customer_email: 'fauzi.ahmad@gmail.com',
    event_type: 'wedding',
    event_date: '2026-12-20',
    venue_address: 'Masjid Al-Akbar Hall, Surabaya',
    invitation_quantity: 300,
    estimated_attendees: 480,
    budget: 25000000,
    configuration_type: 'standar',
    selected_service_name: 'Prasmanan Emerald (Best Seller)',
    selected_menus: ['Prasmanan Emerald', 'Sate Ayam Madura Asli', 'Kambing Guling Muda Oven'],
    total_cost: 24960000,
    dp_amount: 2500000,
    payment_status: 'pending',
    booking_status: 'pending', // Pending doesn't occupy confirmed slot!
    proof_url: 'https://placehold.co/400x600/png?text=Bukti+Transfer+DP',
    created_at: '2026-11-23T08:00:00Z'
  }
];

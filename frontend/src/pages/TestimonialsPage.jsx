import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Quote, MapPin, Calendar, Heart, Sparkles, ArrowRight } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import StatusBadge from '../components/common/StatusBadge';

export default function TestimonialsPage() {
  const { testimonials } = useCatering();

  const galleryPhotos = [
    {
      title: 'Buffet Setup Grand Ballroom',
      venue: 'Graha Widya Bhakti Surabaya',
      image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
      caption: 'Penataan meja buffet panjang dengan centerpiece bunga mawar segar dan chafing dish gold.'
    },
    {
      title: 'Pondokan Sate Ayam Madura & Es Doger',
      venue: 'Islamic Centre Hall Surabaya',
      image: 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=800&q=80',
      caption: 'Live cooking sate ayam arang dengan aroma menggugah selera.'
    },
    {
      title: 'Zuppa Soup & Western Corner',
      venue: 'Balai Samudera Morokrembangan',
      image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
      caption: 'Puff pastry renyah hangat disajikan langsung dari oven portable.'
    },
    {
      title: 'Kambing Guling Muda Oven',
      venue: 'Gedung Barunawati Surabaya',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
      caption: 'Carving station kambing guling empuk dengan bumbu rempah autentik.'
    }
  ];

  return (
    <div className="py-12 bg-surface-container-low min-h-screen space-y-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Testimoni Pengantin & Galeri Dokumentasi Resepsi
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">
            Kisah bahagia dan ulasan autentik dari ratusan pasangan yang mempercayakan jamuan pernikahan mereka kepada Reza Catering Surabaya.
          </p>
        </div>

        {/* TESTIMONIALS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-slate-border rounded-xl p-8 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-6 relative"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-1 text-gold-accent">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>

                <Quote className="w-8 h-8 text-gold-dark/30" />

                <p className="text-sm text-slate-muted italic leading-relaxed">
                  "{t.quote}"
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                <img
                  src={t.avatar}
                  alt={t.couple}
                  className="w-12 h-12 rounded-full object-cover border-2 border-gold-dark/30"
                />
                <div>
                  <h4 className="font-serif font-bold text-primary text-base">
                    {t.couple}
                  </h4>
                  <p className="text-[11px] text-slate-muted flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-gold-dark" />
                    <span>{t.venue}</span>
                  </p>
                  <p className="text-[10px] text-gold-dark font-medium">
                    {t.date} • {t.guests}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* GALLERY DOKUMENTASI RESEPSI */}
        <div className="space-y-6 pt-8">
          <div className="border-b border-slate-border pb-3">
            <h2 className="font-serif text-2xl font-bold text-primary">
              Dokumentasi Penataan Meja & Pondokan di Gedung
            </h2>
            <p className="text-xs text-slate-muted mt-1">
              Foto dokumentasi riil tanpa filter berlebih dari berbagai gedung resepsi di Surabaya & Sidoarjo
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {galleryPhotos.map((item, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group"
              >
                <div className="h-52 overflow-hidden relative">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-3">
                    <span className="text-white text-xs font-serif font-semibold">{item.venue}</span>
                  </div>
                </div>
                <div className="p-4 space-y-1">
                  <h4 className="font-serif text-sm font-bold text-primary">{item.title}</h4>
                  <p className="text-[11px] text-slate-muted leading-relaxed">{item.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA TO RECOMMENDATION */}
        <div className="p-8 rounded-xl bg-primary text-white text-center space-y-4">
          <h3 className="font-serif text-2xl sm:text-3xl font-bold">
            Ingin Sajian Resepsi Anda Dipuji Keluarga dan Tamu Undangan?
          </h3>
          <p className="text-xs sm:text-sm text-on-primary-container max-w-xl mx-auto">
            Gunakan sistem rekomendasi cerdas kami untuk menentukan kombinasi menu prasmanan dan gubokan yang tepat sesuai anggaran Anda.
          </p>
          <div className="pt-2">
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-2 bg-gold hover:bg-gold-dark text-navy-dark font-semibold text-sm px-6 py-3 rounded transition-all"
            >
              <Sparkles className="w-4 h-4 text-navy-dark" />
              <span>Mulai Hitung Rekomendasi Pintar</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

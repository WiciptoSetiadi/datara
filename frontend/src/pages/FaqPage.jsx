import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Phone, ArrowRight } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import StatusBadge from '../components/common/StatusBadge';

export default function FaqPage() {
  const { faqs } = useCatering();
  const [openIndex, setOpenIndex] = useState(0);

  const toggleAccordion = (index) => {
    setOpenIndex(openIndex === index ? -1 : index);
  };

  return (
    <div className="py-12 bg-surface-container-low min-h-screen space-y-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h1>
          <p className="text-sm sm:text-base text-slate-muted max-w-xl mx-auto">
            Temukan jawaban lengkap seputar kuota pemesanan, skema DP, uji rasa masakan (food tasting), dan aturan operasional Reza Catering Surabaya.
          </p>
        </div>

        {/* Accordion FAQ List */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white border border-slate-border rounded-xl overflow-hidden shadow-sm transition-all"
              >
                <button
                  type="button"
                  onClick={() => toggleAccordion(idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-serif text-base sm:text-lg font-bold text-primary hover:bg-surface-container-low transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <HelpCircle className="w-5 h-5 text-gold-dark shrink-0" />
                    <span>{faq.question}</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-muted shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-primary' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-sm text-slate-muted leading-relaxed border-t border-slate-100">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Still have questions card */}
        <div className="p-8 rounded-xl bg-white border border-slate-border shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-serif text-xl font-bold text-primary">
              Punya Pertanyaan Khusus Terkait Gedung / Acara Anda?
            </h3>
            <p className="text-xs sm:text-sm text-slate-muted">
              Tim perencana catering kami siap berkonsultasi langsung secara ramah dan profesional.
            </p>
          </div>

          <a
            href="https://wa.me/6281234567890?text=Halo%20Reza%20Catering,%20saya%20ingin%20tanya%20detail%20layanan"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs sm:text-sm font-semibold px-6 py-3 rounded-lg transition-colors"
          >
            <Phone className="w-4 h-4 text-gold-accent" />
            <span>Chat WhatsApp Hotline</span>
          </a>
        </div>
      </div>
    </div>
  );
}

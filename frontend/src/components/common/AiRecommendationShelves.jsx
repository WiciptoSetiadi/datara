import React, { useState, useEffect } from 'react';
import { Sparkles, Layers, ShoppingBag, RotateCcw, ArrowRight, Plus } from 'lucide-react';
import { fetchAiClickRecommendations } from '../../services/cateringApi';
import { useCatering } from '../../context/CateringContext';

function ShelfCard({ item, onSelect, actionLabel = 'Pilih' }) {
  const priceNumber = Number(item.harga_rp || 0);
  return (
    <div className="bg-white border border-slate-border rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-gold-dark hover:-translate-y-0.5 hover:shadow-md transition-all">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">
            {item.kategori || item.kelompok || 'Katalog 2027'}
          </span>
          {item.skor !== undefined && (
            <span className="text-[10px] font-sans tabular-nums px-1.5 py-0.5 rounded bg-surface-container text-slate-muted">
              Skor {Number(item.skor).toFixed(2)}
            </span>
          )}
        </div>
        <h4 className="font-serif text-base font-bold text-primary leading-snug">
          {item.nama_item}
        </h4>
        {priceNumber > 0 ? (
          <p className="text-sm font-bold text-primary font-sans tabular-nums">
            Rp{priceNumber.toLocaleString('id-ID')}
          </p>
        ) : (
          <p className="text-xs text-slate-muted">Termasuk dalam pilihan paket</p>
        )}
      </div>

      {onSelect && (
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="w-full py-2 px-3 rounded-lg bg-surface-container hover:bg-primary text-primary hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          {actionLabel === 'Tambah' ? <Plus className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}

/**
 * Renders the 3 AI click-item recommendation shelves in a compact 3-tab UI:
 * 1. Untuk Anda (session_recommendations / cold_start)
 * 2. Menu Serupa (similar_items)
 * 3. Sering Dipesan Bersama (frequently_ordered_together)
 */
export default function AiRecommendationShelves({
  seedItems = [],
  onSelectItem = null,
  actionLabel = 'Lihat Paket',
  companionOnly = false,
}) {
  const { aiClickedItems, trackAiClick, clearAiClicks } = useCatering();
  const [aiData, setAiData] = useState(null);
  const [activeShelf, setActiveShelf] = useState('session'); // 'session' | 'similar' | 'together'

  const effectiveClicked = seedItems.length > 0
    ? [...new Set([...aiClickedItems, ...seedItems])]
    : aiClickedItems;
  const clickedKey = effectiveClicked.join('|');

  useEffect(() => {
    let active = true;
    const list = clickedKey ? clickedKey.split('|') : [];
    fetchAiClickRecommendations({ clickedItems: list, topK: 4 }).then((res) => {
      if (active) {
        setAiData(res);
      }
    });
    return () => {
      active = false;
    };
  }, [clickedKey]);

  if (!aiData) return null;

  const {
    source,
    mode,
    session_recommendations: sessionRecs = [],
    similar_items: similarItems = [],
    frequently_ordered_together: togetherItems = [],
  } = aiData;

  const handleCardAction = (item) => {
    trackAiClick(item.nama_item);
    if (onSelectItem) {
      onSelectItem(item);
    }
  };

  if (companionOnly) {
    const itemsToShow = togetherItems.length > 0 ? togetherItems : sessionRecs;
    if (itemsToShow.length === 0) return null;

    return (
      <section className="bg-gradient-to-br from-primary/5 via-white to-gold-accent/10 border border-gold-dark/35 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-gold-dark shrink-0" />
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-primary">
                Sering Dipesan Bersama (Rekomendasi AI)
              </h3>
              <p className="text-xs text-slate-muted">
                Pelengkap favorit yang paling sering dipadukan dengan pilihan paket Anda.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-slate-border text-primary">
            {source === 'ai' ? 'AI Hybrid Aktif' : 'Rekomendasi Katalog'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {itemsToShow.slice(0, 4).map((item) => (
            <ShelfCard
              key={item.nama_item}
              item={item}
              onSelect={handleCardAction}
              actionLabel={actionLabel}
            />
          ))}
        </div>
      </section>
    );
  }

  const shelfTabs = [
    {
      key: 'session',
      label: mode === 'cold_start' ? 'Pilihan Populer' : 'Untuk Anda',
      icon: Sparkles,
      items: sessionRecs,
    },
    {
      key: 'similar',
      label: 'Menu Serupa',
      icon: Layers,
      items: similarItems,
    },
    {
      key: 'together',
      label: 'Sering Dipesan Bersama',
      icon: ShoppingBag,
      items: togetherItems,
    },
  ];

  const currentTab =
    shelfTabs.find((t) => t.key === activeShelf && t.items.length > 0) ||
    shelfTabs.find((t) => t.items.length > 0) ||
    shelfTabs[0];

  return (
    <section className="bg-gradient-to-br from-primary via-navy-light to-primary text-white border-2 border-gold-accent/70 rounded-2xl p-5 sm:p-7 space-y-5 shadow-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-light">
            <Sparkles className="w-4 h-4 text-gold-accent" />
            <span>AI Rekomendasi Menu ({source === 'ai' ? 'Model AI Hybrid' : 'Katalog Populer'})</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
            Inspirasi Menu Pilihan Untuk Acara Anda
          </h2>
          <p className="text-xs sm:text-sm text-slate-200">
            {mode === 'cold_start'
              ? 'Klik salah satu paket atau menu untuk mengaktifkan rekomendasi personal AI (Menu Serupa & Sering Dipesan Bersama).'
              : `Disesuaikan dari pilihan terakhir Anda (${effectiveClicked[effectiveClicked.length - 1]}).`}
          </p>
        </div>

        {aiClickedItems.length > 0 && (
          <button
            type="button"
            onClick={clearAiClicks}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light hover:text-white px-3 py-2 rounded-lg border border-gold-accent/40 bg-white/10 hover:bg-white/20 cursor-pointer self-start sm:self-auto transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Preferensi</span>
          </button>
        )}
      </div>

      {/* 3-Tab Switcher */}
      <div className="flex flex-wrap gap-2">
        {shelfTabs.map((tab) => {
          const Icon = tab.icon;
          const disabled = tab.items.length === 0;
          const isActive = currentTab.key === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              disabled={disabled}
              onClick={() => setActiveShelf(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                disabled
                  ? 'bg-white/5 text-slate-400 border border-white/10 cursor-not-allowed opacity-60'
                  : isActive
                    ? 'bg-gold text-navy-dark shadow-sm cursor-pointer'
                    : 'bg-white/10 border border-white/20 text-slate-100 hover:bg-white/20 cursor-pointer'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-navy-dark' : 'text-gold-accent'}`} />
              <span>{tab.label}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full font-sans tabular-nums ${
                  isActive ? 'bg-navy-dark/15 text-navy-dark' : 'bg-white/15 text-gold-light'
                }`}
              >
                {tab.items.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Shelf Grid */}
      {currentTab.items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {currentTab.items.map((item) => (
            <ShelfCard
              key={`${currentTab.key}-${item.nama_item}`}
              item={item}
              onSelect={handleCardAction}
              actionLabel={actionLabel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

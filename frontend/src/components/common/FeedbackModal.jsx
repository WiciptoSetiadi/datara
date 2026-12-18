import React, { useEffect } from 'react';
import { Check, X } from 'lucide-react';

/**
 * Centered Feedback Modal Popup with explicit Checkmark (success) or Cross (error) icon.
 */
export default function FeedbackModal({
  open,
  type = 'success', // 'success' | 'error'
  title,
  message,
  confirmLabel,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isSuccess = type === 'success';
  const resolvedTitle = title || (isSuccess ? 'Berhasil' : 'Terjadi Kesalahan');
  const resolvedLabel = confirmLabel || (isSuccess ? 'Mengerti' : 'Tutup & Perbaiki');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-border rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 text-center space-y-5 relative animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Top-right close icon */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Big Checkmark or Cross Icon Circle */}
        <div
          className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ring-8 ${
            isSuccess
              ? 'bg-emerald-100 text-emerald-700 ring-emerald-50'
              : 'bg-rose-100 text-rose-700 ring-rose-50'
          }`}
        >
          {isSuccess ? (
            <Check className="w-9 h-9 stroke-[2.75]" />
          ) : (
            <X className="w-9 h-9 stroke-[2.75]" />
          )}
        </div>

        {/* Title & Explanation */}
        <div className="space-y-2">
          <h3
            id="feedback-modal-title"
            className={`font-serif text-xl sm:text-2xl font-bold ${
              isSuccess ? 'text-primary' : 'text-rose-900'
            }`}
          >
            {resolvedTitle}
          </h3>
          {message && (
            <p className="font-sans text-sm text-on-surface-variant leading-relaxed">
              {message}
            </p>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-1">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className={`w-full py-3 px-5 rounded-lg font-semibold text-sm shadow-sm transition-colors cursor-pointer ${
              isSuccess
                ? 'bg-primary hover:bg-navy-dark text-white'
                : 'bg-rose-700 hover:bg-rose-800 text-white'
            }`}
          >
            {resolvedLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

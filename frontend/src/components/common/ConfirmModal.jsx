import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

/**
 * Modal konfirmasi (pengganti window.confirm / window.prompt).
 * Mendukung kolom isian opsional (misal alasan penolakan).
 */
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  tone = 'danger', // 'danger' | 'primary'
  inputLabel,
  inputDefault = '',
  inputRequired = false,
  onResolve,
}) {
  const [text, setText] = useState(inputDefault);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setText(inputDefault);
      setTouched(false);
    }
  }, [open, inputDefault]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onResolve(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onResolve]);

  if (!open) return null;

  const hasInput = Boolean(inputLabel);
  const invalid = hasInput && inputRequired && !text.trim();

  const handleConfirm = () => {
    if (invalid) {
      setTouched(true);
      return;
    }
    onResolve(hasInput ? text.trim() : true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => onResolve(null)}
      className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-border rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 text-center space-y-5 relative"
      >
        <button
          type="button"
          onClick={() => onResolve(null)}
          aria-label="Tutup"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-surface-container cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ring-8 ${
            tone === 'danger'
              ? 'bg-amber-100 text-amber-700 ring-amber-50'
              : 'bg-sky-100 text-sky-700 ring-sky-50'
          }`}
        >
          <AlertTriangle className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-primary">{title}</h3>
          {message && <p className="font-sans text-sm text-on-surface-variant leading-relaxed">{message}</p>}
        </div>

        {hasInput && (
          <div className="text-left space-y-1">
            <label className="text-xs font-bold text-primary">{inputLabel}</label>
            <textarea
              rows={3}
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              className={`w-full p-2.5 rounded border text-sm outline-none focus:border-primary ${
                invalid && touched ? 'border-rose-400' : 'border-slate-border'
              }`}
            />
            {invalid && touched && <p className="text-xs text-rose-600">Kolom ini wajib diisi.</p>}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => onResolve(null)}
            className="py-3 rounded-lg border border-slate-border text-sm font-semibold text-primary hover:bg-surface-container cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            autoFocus={!hasInput}
            onClick={handleConfirm}
            className={`py-3 rounded-lg text-sm font-semibold text-white cursor-pointer ${
              tone === 'danger' ? 'bg-rose-700 hover:bg-rose-800' : 'bg-primary hover:bg-navy-dark'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

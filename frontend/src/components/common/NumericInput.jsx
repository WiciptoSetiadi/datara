import React from 'react';

/**
 * Input angka yang ramah pengguna:
 * - boleh dikosongkan sepenuhnya (tidak memaksa angka 0 tersisa)
 * - hanya menerima digit, nol di depan otomatis dihapus
 * - opsional pemisah ribuan (15.000.000)
 * Nilai yang dikirim ke onChange: number, atau '' jika kosong.
 * Validasi batas minimal/maksimal dilakukan saat submit (lewat popup).
 */
export default function NumericInput({
  value,
  onChange,
  thousands = false,
  className = '',
  ...rest
}) {
  const display =
    value === '' || value === null || value === undefined
      ? ''
      : thousands
        ? Number(value).toLocaleString('id-ID')
        : String(value);

  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    onChange(digits === '' ? '' : Number(digits));
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={display}
      onChange={handleChange}
      className={className}
    />
  );
}

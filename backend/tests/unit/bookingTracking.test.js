const { normalizePhone, maskPhone } = require('../../src/services/bookingService');

describe('Unit Tests — Public Booking Tracking Helpers', () => {
  test('normalizePhone treats 08xx, 628xx, and +62 8xx as the same number', () => {
    expect(normalizePhone('081234567890')).toBe('81234567890');
    expect(normalizePhone('6281234567890')).toBe('81234567890');
    expect(normalizePhone('+62 812-3456-7890')).toBe('81234567890');
    expect(normalizePhone('81234567890')).toBe('81234567890');
  });

  test('normalizePhone returns empty string for missing values', () => {
    expect(normalizePhone(null)).toBe('');
    expect(normalizePhone(undefined)).toBe('');
    expect(normalizePhone('')).toBe('');
  });

  test('maskPhone hides the middle digits of the stored phone number', () => {
    expect(maskPhone('081298765432')).toBe('0812****432');
    expect(maskPhone(null)).toBe('****');
  });
});

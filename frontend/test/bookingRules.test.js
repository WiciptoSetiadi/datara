import test from 'node:test';
import assert from 'node:assert/strict';

function checkCapacity(date, bookings) {
  const confirmed = bookings.filter(
    (b) => b.event_date === date && b.booking_status === 'confirmed'
  );
  return {
    confirmedCount: confirmed.length,
    isAvailable: confirmed.length < 3,
    remainingSlots: Math.max(0, 3 - confirmed.length)
  };
}

test('AC-12: Booking confirmed 2 -> Tanggal tersedia', () => {
  const mockBookings = [
    { event_date: '2026-12-12', booking_status: 'confirmed' },
    { event_date: '2026-12-12', booking_status: 'confirmed' }
  ];
  const cap = checkCapacity('2026-12-12', mockBookings);
  assert.equal(cap.confirmedCount, 2);
  assert.equal(cap.isAvailable, true);
  assert.equal(cap.remainingSlots, 1);
});

test('AC-13: Booking confirmed 3 -> Tanggal penuh', () => {
  const mockBookings = [
    { event_date: '2026-12-12', booking_status: 'confirmed' },
    { event_date: '2026-12-12', booking_status: 'confirmed' },
    { event_date: '2026-12-12', booking_status: 'confirmed' }
  ];
  const cap = checkCapacity('2026-12-12', mockBookings);
  assert.equal(cap.confirmedCount, 3);
  assert.equal(cap.isAvailable, false);
  assert.equal(cap.remainingSlots, 0);
});

test('AC-14: Booking pending tidak dihitung terhadap kuota confirmed', () => {
  const mockBookings = [
    { event_date: '2026-12-12', booking_status: 'confirmed' },
    { event_date: '2026-12-12', booking_status: 'pending' },
    { event_date: '2026-12-12', booking_status: 'pending' }
  ];
  const cap = checkCapacity('2026-12-12', mockBookings);
  assert.equal(cap.confirmedCount, 1);
  assert.equal(cap.isAvailable, true);
});

test('AC-15: Booking cancelled tidak dihitung', () => {
  const mockBookings = [
    { event_date: '2026-12-12', booking_status: 'confirmed' },
    { event_date: '2026-12-12', booking_status: 'cancelled' },
    { event_date: '2026-12-12', booking_status: 'cancelled' }
  ];
  const cap = checkCapacity('2026-12-12', mockBookings);
  assert.equal(cap.confirmedCount, 1);
  assert.equal(cap.isAvailable, true);
});

test('AC-19 & AC-20: Validasi DP (Min Rp1 Juta dan tidak melebihi total)', () => {
  const validateDP = (dp, total) => {
    if (dp < 1000000) return 'DP_TOO_LOW';
    if (dp > total) return 'DP_EXCEEDS_TOTAL';
    return 'OK';
  };

  assert.equal(validateDP(500000, 15000000), 'DP_TOO_LOW');
  assert.equal(validateDP(16000000, 15000000), 'DP_EXCEEDS_TOTAL');
  assert.equal(validateDP(2000000, 15000000), 'OK');
});

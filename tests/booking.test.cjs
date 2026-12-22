const assert = require('node:assert/strict');
const { test } = require('node:test');
const { validateJourney, formatFare } = require('../src/features/booking/booking-model.ts');

test('journey validation identifies the field to focus', () => {
  assert.equal(validateJourney('   ', 'Ga Biên Hòa').field, 'pickup');
  assert.equal(validateJourney('Bến xe', '\n\t').field, 'destination');
});
test('journey validation rejects equivalent addresses regardless of spacing and case', () => {
  assert.equal(validateJourney('  Ga   Biên Hòa ', 'ga biên hòa').field, 'destination');
});
test('journey validation accepts distinct addresses and enforces the length boundary', () => {
  assert.equal(validateJourney('A'.repeat(200), 'Bến xe'), null);
  assert.ok(validateJourney('A'.repeat(201), 'Bến xe'));
  assert.equal(validateJourney('Trường Sĩ quan Lục quân 2', 'Ga Biên Hòa'), null);
});
test('reference fares use Vietnamese currency formatting', () => {
  assert.equal(formatFare(28000), '28.000 đ');
  assert.equal(formatFare(98000), '98.000 đ');
  assert.equal(formatFare(138000), '138.000 đ');
});

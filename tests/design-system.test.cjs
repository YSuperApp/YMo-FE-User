const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { Colors } = require('../src/constants/palette.ts');

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
for (const [mode, colors] of Object.entries(Colors)) {
  test(mode + ' text and active controls meet WCAG AA contrast', () => {
    for (const [foreground, background] of [
      ['text', 'background'], ['text', 'surface'], ['textSecondary', 'background'],
      ['textSecondary', 'surface'], ['primary', 'surface'], ['primary', 'backgroundSelected'],
      ['onPrimary', 'primary'], ['onAccent', 'accent'],
    ]) {
      const a = luminance(colors[foreground]), b = luminance(colors[background]);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(ratio >= 4.5, foreground + '/' + background + ': ' + ratio.toFixed(2));
    }
  });
}
test('the supplied YMo logo remains unchanged', () => {
  const hash = createHash('sha256').update(readFileSync('assets/brand/ymo-logo.webp')).digest('hex');
  assert.equal(hash, 'f6f372019e0f3699d94751659c26f564329d89b0ca2095ac0caccbe58844dab5');
});

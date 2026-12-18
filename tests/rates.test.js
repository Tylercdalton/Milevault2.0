import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRate, ratePeriodsForYear, rateSummary } from '../src/domain.js';

test('formatRate keeps IRS decimal places', () => {
  assert.equal(formatRate(0.7), '$0.70');
  assert.equal(formatRate(0.76), '$0.76');
  assert.equal(formatRate(0.725), '$0.725');
  assert.equal(formatRate(0.14), '$0.14');
});

test('ratePeriodsForYear returns readable period rows for 2026', () => {
  const periods = ratePeriodsForYear(2026);
  assert.equal(periods.length, 2);
  assert.match(periods[0].label, /Jan 1/);
  assert.match(periods[0].label, /Jun 30/);
  assert.equal(periods[0].business, 0.725);
  assert.equal(periods[1].business, 0.76);
});

test('rateSummary is human-readable and not ISO dump', () => {
  const text = rateSummary('2026');
  assert.doesNotMatch(text, /2026-01-01 to 2026-06-30/);
  assert.match(text, /Business \$0\.725\/mi/);
  assert.match(text, /Charity \$0\.14\/mi/);
});

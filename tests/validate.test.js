const test = require('node:test');
const assert = require('node:assert/strict');
const { validateInput } = require('../lib/validate');

const valid = { episodes: '16', episodeLengthMin: '90', hoursPerDay: '3', startDate: '2026-12-14' };

test('accepts valid values and converts numeric fields', () => {
  const result = validateInput(valid);
  assert.equal(result.ok, true);
  assert.equal(result.values.episodes, 16);
  assert.equal(result.values.hoursPerDay, 3);
});

test('returns all missing field errors together', () => {
  const result = validateInput({});
  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors).sort(), ['episodeLengthMin', 'episodes', 'hoursPerDay', 'startDate']);
});

test('rejects fractional episode count', () => {
  const result = validateInput({ ...valid, episodes: '2.5' });
  assert.equal(result.errors.episodes, 'Number of episodes must be a whole number');
});

test('rejects values outside their ranges', () => {
  const result = validateInput({ ...valid, hoursPerDay: '25' });
  assert.equal(result.errors.hoursPerDay, 'Hours per day must be between 0.5 and 24');
});

test('rejects impossible calendar dates', () => {
  const result = validateInput({ ...valid, startDate: '2026-02-31' });
  assert.equal(result.ok, false);
  assert.equal(result.errors.startDate, 'Enter a real date in YYYY-MM-DD format');
});

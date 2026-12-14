const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateBinge } = require('../lib/calculator');

const base = { episodes: 8, episodeLengthMin: 45, hoursPerDay: 3, startDate: '2026-12-14' };

test('calculates a typical watch plan', () => {
  assert.deepEqual(calculateBinge(base), {
    totalMinutes: 360, totalTime: '6h 0m', daysNeeded: 2,
    finishDate: '2026-12-15', category: 'weekend'
  });
});

test('rounds a partial day up', () => {
  const result = calculateBinge({ ...base, episodes: 3, episodeLengthMin: 50, hoursPerDay: 2 });
  assert.equal(result.daysNeeded, 2);
  assert.equal(result.finishDate, '2026-12-15');
});

test('one day is weekend category', () => {
  const result = calculateBinge({ ...base, episodes: 1, episodeLengthMin: 30, hoursPerDay: 1 });
  assert.equal(result.category, 'weekend');
});

test('two days is still weekend category', () => {
  const result = calculateBinge({ ...base, episodes: 4, episodeLengthMin: 60, hoursPerDay: 2 });
  assert.equal(result.category, 'weekend');
});

test('three to seven days use week category', () => {
  const result = calculateBinge({ ...base, episodes: 7, episodeLengthMin: 60, hoursPerDay: 2 });
  assert.equal(result.daysNeeded, 4);
  assert.equal(result.category, 'week');
});

test('eight days starts long run category', () => {
  const result = calculateBinge({ ...base, episodes: 16, episodeLengthMin: 60, hoursPerDay: 2 });
  assert.equal(result.daysNeeded, 8);
  assert.equal(result.category, 'long run');
});

test('keeps remaining minutes in the total time', () => {
  const result = calculateBinge({ ...base, episodes: 2, episodeLengthMin: 35, hoursPerDay: 1 });
  assert.equal(result.totalTime, '1h 10m');
});

test('finish date handles a new year', () => {
  const result = calculateBinge({ ...base, episodes: 2, episodeLengthMin: 60, hoursPerDay: 1, startDate: '2026-12-31' });
  assert.equal(result.finishDate, '2027-01-01');
});

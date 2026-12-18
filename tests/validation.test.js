const test = require('node:test');
const assert = require('node:assert/strict');
const { check } = require('../lib/validation');

const schema = {
  name: { type: 'string', required: true, min: 2, max: 5, label: 'Name' },
  count: { type: 'integer', min: 1, max: 10, label: 'Count' },
  price: { type: 'number', min: 0, label: 'Price' },
  day: { type: 'date', label: 'Day' },
  kind: { type: 'enum', values: ['a', 'b'], label: 'Kind' },
  tags: { type: 'array', values: ['x', 'y', 'z'], min: 1, max: 2, label: 'Tags' }
};

test('accepts valid values and converts numbers', () => {
  const result = check(schema, { name: ' abc ', count: '3', price: '1.5', day: '2026-12-14', kind: 'a' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.values, { name: 'abc', count: 3, price: 1.5, day: '2026-12-14', kind: 'a' });
});

test('collects all errors together', () => {
  const result = check(schema, { name: 'x', count: '20', price: '-1', day: '2026-02-31', kind: 'z' });
  assert.deepEqual(Object.keys(result.errors).sort(), ['count', 'day', 'kind', 'name', 'price']);
});

test('required fields must not be empty, optional ones may be', () => {
  const result = check(schema, { name: '   ' });
  assert.deepEqual(Object.keys(result.errors), ['name']);
  assert.equal(result.errors.name, 'Name is required');
});

test('integer rejects decimals and text', () => {
  assert.equal(check(schema, { name: 'ab', count: '2.5' }).errors.count, 'Count must be a whole number');
  assert.equal(check(schema, { name: 'ab', count: 'abc' }).errors.count, 'Count must be a whole number');
});

test('string length limits use min and max', () => {
  assert.equal(check(schema, { name: 'abcdef' }).errors.name, 'Name must be between 2 and 5 characters');
});

test('missing body is treated as empty', () => {
  assert.equal(check(schema, undefined).ok, false);
});

test('array accepts one value or several and removes duplicates', () => {
  assert.deepEqual(check(schema, { name: 'ab', tags: 'x' }).values.tags, ['x']);
  assert.deepEqual(check(schema, { name: 'ab', tags: ['x', 'y', 'x'] }).values.tags, ['x', 'y']);
});

test('array checks the allowed values and the number of values', () => {
  assert.match(check(schema, { name: 'ab', tags: ['q'] }).errors.tags, /must only contain/);
  assert.match(check(schema, { name: 'ab', tags: ['x', 'y', 'z'] }).errors.tags, /choose between 1 and 2/);
});

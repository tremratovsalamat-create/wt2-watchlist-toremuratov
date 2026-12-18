// The A1 calculator. lib/calculator.js and lib/validate.js are unchanged from A1.
const { calculateBinge } = require('../lib/calculator');
const { validateInput } = require('../lib/validate');
const { HttpError } = require('../lib/http-error');

const FIELDS = ['episodes', 'episodeLengthMin', 'hoursPerDay', 'startDate'];

function show(req, res) {
  const values = Object.fromEntries(FIELDS.map(field => [field, typeof req.query[field] === 'string' ? req.query[field] : '']));
  const submitted = FIELDS.some(field => req.query[field] !== undefined);
  if (!submitted) return res.render('calculator', { values, errors: {}, result: null });

  const checked = validateInput(req.query);
  if (!checked.ok) return res.status(400).render('calculator', { values, errors: checked.errors, result: null });
  res.render('calculator', { values: checked.values, errors: {}, result: calculateBinge(checked.values) });
}

function api(req, res) {
  const checked = validateInput(req.query);
  if (!checked.ok) throw HttpError.badRequest('Validation failed', checked.errors);
  res.json({ input: checked.values, result: calculateBinge(checked.values), calculatedAt: new Date().toISOString() });
}

module.exports = { show, api };

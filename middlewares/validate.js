const { check } = require('../lib/validation');
const { HttpError } = require('../lib/http-error');

// validate(schema) checks req.body, collects ALL errors and calls next(err) with a 400.
// On success the cleaned, typed values are available as req.valid.
function validate(schema) {
  return (req, _res, next) => {
    const { ok, values, errors } = check(schema, req.body ?? {});
    if (!ok) return next(HttpError.badRequest('Please correct the highlighted fields.', errors));
    req.valid = values;
    next();
  };
}

module.exports = { validate };

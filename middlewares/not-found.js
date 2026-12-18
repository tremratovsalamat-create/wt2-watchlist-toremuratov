const { HttpError } = require('../lib/http-error');

// Reached only when no route answered. The error handler decides HTML or JSON.
function notFound(req, _res, next) {
  next(HttpError.notFound(`Nothing found at ${req.path}`));
}

module.exports = { notFound };

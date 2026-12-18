const { isApi } = require('../lib/request');
const { HttpError } = require('../lib/http-error');

const CODES = { 400: 'ValidationError', 404: 'NotFound', 409: 'Conflict', 413: 'PayloadTooLarge' };
const HEADINGS = { 400: 'Bad request', 404: 'Page not found', 409: 'Conflict', 413: 'Request too large', 500: 'Something went wrong' };

// Four parameters: this is how Express recognises an error handler. It is registered last.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = Number(err.status || err.statusCode);
  if (!Number.isInteger(status) || status < 400 || status > 599) status = 500;
  const expected = status < 500;

  if (!expected) console.error(err.stack || err); // the stack stays in the server log only
  const message = expected ? err.message : 'Something went wrong on the server. Please try again later.';
  const code = !expected ? 'InternalServerError' : (err instanceof HttpError ? err.code : (CODES[status] || 'RequestError'));
  const fields = err instanceof HttpError ? err.fields : {};

  if (isApi(req)) {
    const body = { error: code, message };
    if (Object.keys(fields).length) body.details = fields;
    return res.status(status).json(body);
  }

  if (req.formView && (status === 400 || status === 409)) {
    return res.status(status).render(req.formView.view, {
      ...req.formView,
      values: req.body ?? {},
      errors: fields,
      formError: message
    });
  }

  return res.status(status).render('error', { status, heading: HEADINGS[status] || 'Error', message });
}

module.exports = { errorHandler };

// One error type for every "expected" failure. The error handler turns it into HTML or JSON.
class HttpError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.fields = fields; // { fieldName: 'message' } for forms and API details
  }

  static badRequest(message = 'Validation failed', fields = {}) {
    return new HttpError(400, 'ValidationError', message, fields);
  }

  static notFound(message = 'Not found') {
    return new HttpError(404, 'NotFound', message);
  }

  static conflict(message, fields = {}) {
    return new HttpError(409, 'Conflict', message, fields);
  }
}

module.exports = { HttpError };

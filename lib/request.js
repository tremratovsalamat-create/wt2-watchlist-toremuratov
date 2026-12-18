// True for /api, /api/... (and their query strings). Used by controllers and the error handler.
function isApi(req) {
  return /^\/api(\/|\?|$)/.test(req.originalUrl);
}

module.exports = { isApi };

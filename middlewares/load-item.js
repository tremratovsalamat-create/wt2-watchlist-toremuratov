const service = require('../services/shows.service');

// Finds the show for :id. The service throws 404 when it does not exist.
// Express 5 forwards the rejected promise to the error handler by itself.
async function loadItem(req, res, next) {
  req.item = await service.getById(req.params.id);
  res.locals.item = req.item;
  next();
}

module.exports = { loadItem };

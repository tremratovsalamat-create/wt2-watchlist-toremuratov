// Shared by the pages (/shows) and the JSON API (/api/shows): only the response format differs.
const service = require('../services/shows.service');
const { calculateBinge } = require('../lib/calculator');
const { buildUrl } = require('../lib/query-string');
const { isApi } = require('../lib/request');

const MESSAGES = { created: 'Show created.', updated: 'Show updated.', deleted: 'Show deleted.' };

function flash(req, res) {
  res.locals.msg = typeof req.query.msg === 'string' ? MESSAGES[req.query.msg] : undefined;
}

async function list(req, res) {
  if (isApi(req)) return res.json((await service.list(req.query)).items);

  const result = await service.listPage(req.query);
  flash(req, res);
  res.render('shows/list', { ...result, pageUrl: page => buildUrl('/shows', result.params, { page }) });
}

function show(req, res) {
  if (isApi(req)) return res.json(req.item);

  // Link the show to the A1 calculator with its numbers pre-filled.
  const today = new Date().toISOString().slice(0, 10);
  const plan = { episodes: req.item.episodes, episodeLengthMin: req.item.episodeLengthMin, hoursPerDay: 2, startDate: today };
  flash(req, res);
  res.render('shows/show', {
    totalTime: calculateBinge(plan).totalTime,
    calculatorUrl: `/calculator?${new URLSearchParams(plan)}`
  });
}

function newForm(_req, res) {
  res.render('shows/form', { mode: 'create', action: '/shows', values: {}, errors: {}, formError: null });
}

function editForm(req, res) {
  res.render('shows/form', { mode: 'edit', action: `/shows/${req.item.id}`, values: req.item, errors: {}, formError: null });
}

async function create(req, res) {
  const item = await service.create(req.valid);
  res.redirect(303, `/shows/${item.id}?msg=created`);
}

async function update(req, res) {
  await service.update(req.item.id, req.valid);
  res.redirect(303, `/shows/${req.item.id}?msg=updated`);
}

async function remove(req, res) {
  await service.remove(req.item.id);
  res.redirect(303, '/shows?msg=deleted');
}

module.exports = { list, show, newForm, editForm, create, update, remove };

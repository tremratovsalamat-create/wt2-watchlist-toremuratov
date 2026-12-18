// Business rules. No req, no res, no status codes except through HttpError.
const repository = require('../models/shows.repository');
const { check } = require('../lib/validation');
const { HttpError } = require('../lib/http-error');
const { querySchema } = require('../models/show.schema');

const DEFAULTS = { sort: 'title', order: 'asc', page: 1, limit: 6 };
const OPTIONAL_DEFAULTS = { rating: null, notes: '' };

function parseQuery(query) {
  const { ok, values, errors } = check(querySchema, query);
  if (!ok) throw HttpError.badRequest(`Invalid query: ${Object.values(errors).join('; ')}`, errors);
  return {
    q: values.q ?? '',
    status: values.status ?? '',
    sort: values.sort ?? DEFAULTS.sort,
    order: values.order ?? DEFAULTS.order,
    page: values.page ?? DEFAULTS.page,
    limit: values.limit ?? DEFAULTS.limit
  };
}

function matches(item, params) {
  if (params.status && item.status !== params.status) return false;
  if (!params.q) return true;
  const needle = params.q.toLowerCase();
  return [item.title, (item.genres || []).join(' '), item.notes].some(text => String(text ?? '').toLowerCase().includes(needle));
}

function sortItems(items, { sort, order }) {
  const direction = order === 'asc' ? 1 : -1;
  return items.sort((a, b) => {
    const x = a[sort];
    const y = b[sort];
    if (x == null || y == null) return (x == null) - (y == null); // empty values always last
    const result = typeof x === 'string' ? x.localeCompare(y, 'en', { sensitivity: 'base' }) : x - y;
    return result !== 0 ? result * direction : a.title.localeCompare(b.title, 'en');
  });
}

// All matching items (used by the JSON API).
async function list(query) {
  const params = parseQuery(query);
  const items = sortItems((await repository.findAll()).filter(item => matches(item, params)), params);
  return { params, items };
}

// One page of matching items (used by the HTML list).
async function listPage(query) {
  const { params, items } = await list(query);
  const pages = Math.max(1, Math.ceil(items.length / params.limit));
  const page = Math.min(params.page, pages);
  const start = (page - 1) * params.limit;
  return { params: { ...params, page }, items: items.slice(start, start + params.limit), total: items.length, pages };
}

async function getById(id) {
  const item = await repository.findById(id);
  if (!item) throw HttpError.notFound('No show with this id exists.');
  return item;
}

// Rules that are more than field validation.
async function assertRules(data, existing) {
  const errors = {};
  if (data.type === 'movie' && data.episodes !== 1) {
    errors.episodes = 'A movie has exactly 1 episode';
  }
  if (data.rating != null && data.status === 'plan') {
    errors.rating = 'A show in your plan list cannot have a rating yet';
  }
  if (Object.keys(errors).length) throw HttpError.badRequest('Please correct the highlighted fields.', errors);

  if (existing && existing.status === 'done' && data.status === 'plan') {
    throw HttpError.conflict('A finished show cannot go back to plan.', {
      status: 'Choose watching, done or dropped'
    });
  }

  const duplicate = (await repository.findAll()).find(item =>
    item.id !== existing?.id && item.year === data.year && item.title.toLowerCase() === data.title.toLowerCase());
  if (duplicate) {
    throw HttpError.conflict(`“${data.title}” (${data.year}) is already in your watchlist.`, {
      title: 'This title and year already exist'
    });
  }
}

async function create(valid) {
  const data = { ...OPTIONAL_DEFAULTS, ...valid };
  await assertRules(data, null);
  return repository.create(data);
}

async function update(id, valid) {
  const existing = await getById(id);
  const data = { ...OPTIONAL_DEFAULTS, ...valid };
  await assertRules(data, existing);
  return repository.update(id, data);
}

async function remove(id) {
  await getById(id);
  await repository.remove(id);
}

module.exports = { list, listPage, getById, create, update, remove };

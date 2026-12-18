process.env.NODE_ENV = 'test';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

// Work on a temporary copy so the tests never change data/shows.json.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'watchlist-'));
process.env.SHOWS_FILE = path.join(dir, 'shows.json');
fs.copyFileSync(path.join(__dirname, '..', 'data', 'shows.json'), process.env.SHOWS_FILE);

const request = require('supertest');
const app = require('../app');

const good = {
  title: 'Test Show', type: 'series', genres: ['drama', 'thriller'], year: '2020', status: 'watching',
  episodes: '10', episodeLengthMin: '45', rating: '', notes: ''
};

// Encodes arrays as repeated keys (genres=a&genres=b), like HTML checkboxes do.
function encode(body) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(body)) {
    for (const item of [].concat(value ?? '')) params.append(key, item);
  }
  return params.toString();
}
const send = (req, body) => req.type('form').send(encode(body));
const create = body => send(request(app).post('/shows'), body);

test('GET /api/shows returns a JSON array with at least 8 records', async () => {
  const res = await request(app).get('/api/shows').expect(200);
  assert.match(res.headers['content-type'], /json/);
  assert.ok(Array.isArray(res.body) && res.body.length >= 8);
});

test('GET /api/shows filters and sorts', async () => {
  const res = await request(app).get('/api/shows?status=done&sort=year&order=desc').expect(200);
  assert.ok(res.body.length > 1);
  assert.ok(res.body.every(item => item.status === 'done'));
  const years = res.body.map(item => item.year);
  assert.deepEqual(years, [...years].sort((a, b) => b - a));
});

test('GET /api/shows searches case-insensitively', async () => {
  const res = await request(app).get('/api/shows?q=BREAKING').expect(200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].title, 'Breaking Bad');
});

test('invalid sort, order or status returns 400 JSON', async () => {
  for (const query of ['sort=password', 'order=up', 'status=maybe']) {
    const res = await request(app).get(`/api/shows?${query}`).expect(400);
    assert.equal(res.body.error, 'ValidationError');
  }
  await request(app).get('/shows?sort=password').expect(400);
});

test('GET /api/shows/:id returns the item, unknown id returns 404 JSON', async () => {
  const [first] = (await request(app).get('/api/shows')).body;
  const ok = await request(app).get(`/api/shows/${first.id}`).expect(200);
  assert.equal(ok.body.id, first.id);
  const missing = await request(app).get('/api/shows/not-a-real-id').expect(404);
  assert.equal(missing.body.error, 'NotFound');
  assert.ok(missing.body.message);
});

test('GET /api/calculate returns the A1 result or 400', async () => {
  const ok = await request(app).get('/api/calculate?episodes=8&episodeLengthMin=45&hoursPerDay=3&startDate=2026-12-14').expect(200);
  assert.equal(ok.body.result.daysNeeded, 2);
  const bad = await request(app).get('/api/calculate?episodes=0').expect(400);
  assert.equal(bad.body.error, 'ValidationError');
});

test('invalid create form returns 400 and shows errors with the entered values', async () => {
  const res = await create({ ...good, title: 'x', year: 'abc', genres: [] }).expect(400);
  assert.match(res.text, /Title must be between 2 and 200 characters/);
  assert.match(res.text, /Release year must be a whole number/);
  assert.match(res.text, /Genres: choose at least 1/);
  assert.match(res.text, /value="x"/);
});

test('create, update and delete use 303 redirects', async () => {
  const created = await create(good).expect(303);
  assert.match(created.headers.location, /^\/shows\/[\w-]+\?msg=created$/);
  const id = created.headers.location.split('?')[0].split('/')[2];

  const page = await request(app).get(created.headers.location).expect(200);
  assert.match(page.text, /Show created/);

  const updated = await send(request(app).post(`/shows/${id}`), { ...good, status: 'done', rating: '8' }).expect(303);
  assert.equal(updated.headers.location, `/shows/${id}?msg=updated`);

  await request(app).post(`/shows/${id}/delete`).expect(303).expect('Location', '/shows?msg=deleted');
  await request(app).get(`/shows/${id}`).expect(404);
});

test('business rules: duplicate gives 409, a done show cannot return to plan', async () => {
  await create({ ...good, title: 'Unique Show' }).expect(303);
  const duplicate = await create({ ...good, title: 'unique show' }).expect(409);
  assert.match(duplicate.text, /already in your watchlist/);

  const [done] = (await request(app).get('/api/shows?status=done')).body;
  const back = await send(request(app).post(`/shows/${done.id}`), { ...done, status: 'plan', rating: '' }).expect(409);
  assert.match(back.text, /cannot go back to plan/);
});

test('business rules: a movie has one episode, a show in plan has no rating', async () => {
  const movie = await create({ ...good, title: 'Movie Rule', type: 'movie', episodes: '3' }).expect(400);
  assert.match(movie.text, /A movie has exactly 1 episode/);
  const rated = await create({ ...good, title: 'Rating Rule', status: 'plan', rating: '5' }).expect(400);
  assert.match(rated.text, /cannot have a rating yet/);
});

test('user input is escaped in HTML (XSS)', async () => {
  const created = await create({ ...good, title: '<script>alert(1)</script>', year: '2021' }).expect(303);
  for (const url of [created.headers.location, '/shows?q=alert']) {
    const res = await request(app).get(url).expect(200);
    assert.ok(!res.text.includes('<script>alert(1)</script>'));
    assert.ok(res.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  }
});

test('unknown URLs give a 404 page, or JSON under /api/', async () => {
  const page = await request(app).get('/nope').expect(404);
  assert.match(page.headers['content-type'], /html/);
  const api = await request(app).get('/api/nope').expect(404);
  assert.equal(api.body.error, 'NotFound');
});

test('/shows/new is not treated as an id', async () => {
  const res = await request(app).get('/shows/new').expect(200);
  assert.match(res.text, /Add a show/);
});

test('list keeps filters in pagination links', async () => {
  const res = await request(app).get('/shows?status=done&limit=2').expect(200);
  assert.match(res.text, /Page 1 of/);
  assert.match(res.text, /href="\/shows\?status=done&amp;limit=2&amp;page=2"|href="\/shows\?[^"]*status=done[^"]*page=2"/);
});

test('calculator page renders a result and 400 for bad input', async () => {
  const ok = await request(app).get('/calculator?episodes=8&episodeLengthMin=45&hoursPerDay=3&startDate=2026-12-14').expect(200);
  assert.match(ok.text, /6h 0m/);
  await request(app).get('/calculator?episodes=abc').expect(400);
});

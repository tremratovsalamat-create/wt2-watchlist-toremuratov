const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { calculateBinge } = require('./lib/calculator');
const { validateInput } = require('./lib/validate');
const { readHistory, appendHistory, clearHistory } = require('./lib/storage');
const { sendHtml, sendJson, escapeHtml, readBody } = require('./lib/http-utils');

const PORT = Number(process.env.PORT) || 3000;
const STUDENT_NAME = 'Salamat Toremuratov';
const STUDENT_ID = '253540';
const DEFAULT_VALUES = { episodes: '', episodeLengthMin: '', hoursPerDay: '', startDate: '' };
const h = escapeHtml;

function page(title, content) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${h(title)}</title><link rel="stylesheet" href="/style.css"></head><body><main><section>${content}<p><a href="/">Home</a></p></section><footer>${h(STUDENT_NAME)} · Student ID: ${h(STUDENT_ID)}</footer></main></body></html>`;
}

async function formPage(values = DEFAULT_VALUES, errors = {}, result = null) {
  let html = await fs.readFile(path.join(__dirname, 'public', 'index.html'), 'utf8');
  for (const field of Object.keys(DEFAULT_VALUES)) {
    html = html.replaceAll(`<%=${field}%>`, h(values[field] ?? ''));
  }

  const errorBlock = Object.keys(errors).length
    ? `<div class="error" role="alert"><strong>Please correct these fields:</strong><ul class="errors">${Object.entries(errors).map(([field, message]) => `<li><strong>${h(field)}:</strong> ${h(message)}</li>`).join('')}</ul></div>`
    : '';
  html = html.replace('<!--VALIDATION_ERRORS-->', errorBlock);

  let resultBlock = '';
  if (result) {
    const categoryClass = result.category.replace(' ', '-');
    const historyLink = '<p><a href="/history">See the last 10 calculations</a></p>';
    resultBlock = `<section class="card"><h2>Your watch plan</h2><div class="result-grid"><div class="metric"><strong>${h(result.totalTime)}</strong><span>Total watch time</span></div><div class="metric"><strong>${h(result.daysNeeded)} days</strong><span>Days needed</span></div><div class="metric"><strong>${h(result.finishDate)}</strong><span>Finish date</span></div><div class="metric"><span class="badge ${h(categoryClass)}">${h(result.category)}</span><span>Plan category</span></div></div><p><a href="/">Calculate again</a></p>${historyLink}</section>`;
  }
  return html.replace('<!--RESULT_CARD-->', resultBlock);
}

const routes = new Map();
function addRoute(method, routePath, handler) {
  routes.set(`${method} ${routePath}`, handler);
}

addRoute('GET', '/', async (_req, res) => sendHtml(res, 200, await formPage()));

addRoute('GET', '/style.css', async (_req, res) => {
  const css = await fs.readFile(path.join(__dirname, 'public', 'style.css'));
  res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
  res.end(css);
});

addRoute('POST', '/calculate', async (req, res) => {
  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    if (error.statusCode === 413) {
      return sendHtml(res, 413, page('Request too large', '<h1>Request too large</h1><p>The form must be smaller than 10 KB.</p>'));
    }
    throw error;
  }

  const raw = Object.fromEntries(new URLSearchParams(body));
  const checked = validateInput(raw);
  if (!checked.ok) {
    return sendHtml(res, 400, await formPage({ ...DEFAULT_VALUES, ...raw }, checked.errors));
  }

  const result = calculateBinge(checked.values);
  await appendHistory(checked.values, result);
  return sendHtml(res, 200, await formPage(checked.values, {}, result));
});

addRoute('GET', '/api/calculate', async (_req, res, url) => {
  const raw = Object.fromEntries(url.searchParams);
  const checked = validateInput(raw);
  if (!checked.ok) {
    return sendJson(res, 400, { error: 'ValidationError', details: checked.errors });
  }

  const result = calculateBinge(checked.values);
  await appendHistory(checked.values, result);
  return sendJson(res, 200, { input: checked.values, result, calculatedAt: new Date().toISOString() });
});

addRoute('GET', '/api/history', async (_req, res, url) => {
  const rawLimit = url.searchParams.get('limit');
  const limit = rawLimit === null ? 20 : (/^\d+$/.test(rawLimit) ? Number(rawLimit) : NaN);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return sendJson(res, 400, { error: 'ValidationError', details: { limit: 'Limit must be an integer from 1 to 100' } });
  }
  const history = await readHistory();
  return sendJson(res, 200, history.slice(-limit).reverse());
});

addRoute('DELETE', '/api/history', async (_req, res) => {
  await clearHistory();
  res.writeHead(204);
  res.end();
});

addRoute('GET', '/api/history.csv', async (_req, res) => {
  const history = await readHistory();
  const quote = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const rows = [
    ['id', 'episodes', 'episodeLengthMin', 'hoursPerDay', 'startDate', 'totalTime', 'daysNeeded', 'finishDate', 'category', 'createdAt'],
    ...history.map(item => [item.id, item.input.episodes, item.input.episodeLengthMin, item.input.hoursPerDay, item.input.startDate, item.result.totalTime, item.result.daysNeeded, item.result.finishDate, item.result.category, item.createdAt])
  ];
  const csv = rows.map(row => row.map(quote).join(',')).join('\r\n');
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="history.csv"'
  });
  res.end(csv);
});

addRoute('GET', '/history', async (_req, res) => {
  const history = (await readHistory()).slice(-10).reverse();
  const items = history.map(item => `<li>${h(item.input.episodes)} episodes, ${h(item.result.totalTime)}, finish ${h(item.result.finishDate)}, ${h(item.result.category)}</li>`).join('') || '<li>No calculations yet</li>';
  return sendHtml(res, 200, page('Calculation history', `<h1>Last 10 calculations</h1><ol class="history">${items}</ol>`));
});

addRoute('GET', '/about', async (_req, res) => {
  return sendHtml(res, 200, page('About', `<h1>About this project</h1><p>Name: ${h(STUDENT_NAME)}</p><p>Student ID: ${h(STUDENT_ID)}</p><p>Variant: 7</p><p>Domain: Movie and TV Watchlist</p>`));
});

const server = http.createServer(async (req, res) => {
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
    console.log(`${new Date().toISOString()} ${req.method} ${req.url.split('?')[0]} ${res.statusCode} ${elapsedMs.toFixed(1)}ms`);
  });

  let url;
  let routePath;
  try {
    url = new URL(req.url, 'http://localhost');
    routePath = decodeURIComponent(url.pathname);
  } catch {
    return sendHtml(res, 400, page('Bad request', '<h1>Bad request</h1>'));
  }

  const handler = routes.get(`${req.method} ${routePath}`);
  if (handler) {
    try {
      return await handler(req, res, url);
    } catch (error) {
      console.error(error);
      if (res.headersSent) {
        if (!res.writableEnded) res.end();
      } else if (routePath.startsWith('/api/')) {
        sendJson(res, 500, { error: 'InternalServerError' });
      } else {
        sendHtml(res, 500, page('Server error', '<h1>Something went wrong</h1>'));
      }
      return;
    }
  }

  const allowed = [...routes.keys()]
    .filter(key => key.endsWith(` ${routePath}`))
    .map(key => key.split(' ')[0]);
  if (allowed.length) {
    const allow = [...new Set(allowed)].join(', ');
    if (routePath.startsWith('/api/')) {
      return sendJson(res, 405, { error: 'MethodNotAllowed' }, { Allow: allow });
    }
    return sendHtml(res, 405, page('Method not allowed', '<h1>Method not allowed</h1>'), { Allow: allow });
  }

  if (routePath.startsWith('/api/')) {
    return sendJson(res, 404, { error: 'NotFound' });
  }
  return sendHtml(res, 404, page('Not found', '<h1>Page not found</h1>'));
});

server.listen(PORT, () => {
  console.log(`Watchlist server listening on http://localhost:${PORT}`);
});

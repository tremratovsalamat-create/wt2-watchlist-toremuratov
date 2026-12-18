// Builds /shows?... links that keep the current search, filter, sort and page size.
function buildUrl(base, params, overrides = {}) {
  const merged = { ...params, ...overrides };
  const search = new URLSearchParams();
  for (const key of ['q', 'status', 'sort', 'order', 'limit', 'page']) {
    const value = merged[key];
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `${base}?${text}` : base;
}

module.exports = { buildUrl };

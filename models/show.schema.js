// One schema describes a show. It is used by create AND update (validate middleware),
// by the form view (labels and HTML validation attributes) and by the service.
const TYPES = ['movie', 'series'];
const GENRES = ['drama', 'comedy', 'thriller', 'sci-fi', 'fantasy', 'action', 'animation', 'documentary'];
const STATUSES = ['plan', 'watching', 'done', 'dropped'];

const showSchema = {
  title: { type: 'string', required: true, min: 2, max: 200, label: 'Title' },
  type: { type: 'enum', required: true, values: TYPES, label: 'Type' },
  genres: { type: 'array', required: true, min: 1, max: 5, values: GENRES, label: 'Genres' },
  year: { type: 'integer', required: true, min: 1888, max: 2100, label: 'Release year' },
  status: { type: 'enum', required: true, values: STATUSES, label: 'Status' },
  episodes: { type: 'integer', required: true, min: 1, max: 10000, label: 'Episodes' },
  episodeLengthMin: { type: 'integer', required: true, min: 1, max: 600, label: 'Episode length (minutes)' },
  rating: { type: 'integer', min: 1, max: 10, label: 'Your rating (1-10)' },
  notes: { type: 'string', max: 1000, multiline: true, label: 'Notes' }
};

const SORT_LABELS = { title: 'Title', year: 'Release year', rating: 'Rating', createdAt: 'Date added' };

// Query string of the list page and of /api/shows.
const querySchema = {
  q: { type: 'string', max: 100, label: 'Search text' },
  status: { type: 'enum', values: STATUSES, label: 'Status' },
  sort: { type: 'enum', values: Object.keys(SORT_LABELS), label: 'Sort field' },
  order: { type: 'enum', values: ['asc', 'desc'], label: 'Order' },
  page: { type: 'integer', min: 1, max: 100000, label: 'Page' },
  limit: { type: 'integer', min: 1, max: 50, label: 'Limit' }
};

module.exports = { TYPES, GENRES, STATUSES, SORT_LABELS, showSchema, querySchema };

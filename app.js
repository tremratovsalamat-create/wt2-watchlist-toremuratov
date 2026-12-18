const path = require('node:path');
const express = require('express');

const { logger } = require('./middlewares/logger');
const { notFound } = require('./middlewares/not-found');
const { errorHandler } = require('./middlewares/error-handler');
const pagesRouter = require('./routes/pages.routes');
const showsRouter = require('./routes/shows.routes');
const calculatorRouter = require('./routes/calculator.routes');
const apiRouter = require('./routes/api.routes');
const { TYPES, GENRES, STATUSES, SORT_LABELS, showSchema } = require('./models/show.schema');

const app = express();

app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Available in every view.
app.locals.student = { name: 'Salamat Toremuratov', id: '253540', variant: '7', domain: 'Movie and TV Watchlist' };
app.locals.schema = showSchema;
app.locals.enums = { types: TYPES, genres: GENRES, statuses: STATUSES, sortLabels: SORT_LABELS };

// Order matters: parsers and static -> logger -> routes -> not found -> error handler.
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(logger());

app.use('/', pagesRouter);
app.use('/shows', showsRouter);
app.use('/calculator', calculatorRouter);
app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

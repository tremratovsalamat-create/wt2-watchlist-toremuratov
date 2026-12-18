const { Router } = require('express');
const shows = require('../controllers/shows.controller');
const calculator = require('../controllers/calculator.controller');
const { loadItem } = require('../middlewares/load-item');

const router = Router();

router.get('/shows', shows.list);
router.get('/shows/:id', loadItem, shows.show);
router.get('/calculate', calculator.api);

module.exports = router;

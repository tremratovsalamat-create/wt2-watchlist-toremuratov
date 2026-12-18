const { Router } = require('express');
const calculator = require('../controllers/calculator.controller');

const router = Router();
router.get('/', calculator.show);

module.exports = router;

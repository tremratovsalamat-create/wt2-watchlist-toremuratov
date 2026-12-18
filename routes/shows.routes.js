const { Router } = require('express');
const shows = require('../controllers/shows.controller');
const { validate } = require('../middlewares/validate');
const { loadItem } = require('../middlewares/load-item');
const { formView } = require('../middlewares/form-view');
const { showSchema } = require('../models/show.schema');

const router = Router();

router.get('/', shows.list);
router.get('/new', shows.newForm); // must stay above /:id, otherwise "new" is read as an id
router.post('/', formView('create'), validate(showSchema), shows.create);
router.get('/:id', loadItem, shows.show);
router.get('/:id/edit', loadItem, shows.editForm);
router.post('/:id', loadItem, formView('edit'), validate(showSchema), shows.update);
router.post('/:id/delete', loadItem, shows.remove);

module.exports = router;

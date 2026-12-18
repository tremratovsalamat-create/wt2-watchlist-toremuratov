// Tells the error handler which form to show again (with errors and entered values)
// when a POST fails with 400 or 409.
function formView(mode) {
  return (req, _res, next) => {
    req.formView = {
      view: 'shows/form',
      mode,
      action: mode === 'edit' ? `/shows/${req.params.id}` : '/shows'
    };
    next();
  };
}

module.exports = { formView };

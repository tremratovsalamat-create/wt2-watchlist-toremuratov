// Asks for confirmation before forms with data-confirm are submitted (for example, delete).
document.addEventListener('submit', event => {
  const message = event.target.dataset && event.target.dataset.confirm;
  if (message && !window.confirm(message)) event.preventDefault();
});

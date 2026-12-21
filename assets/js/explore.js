/* "Explore" button in the closing banner: shows every destination. Used on all pages. */
(function () {
  var btn = document.querySelector('[data-explore-toggle]');
  var panel = document.querySelector('[data-explore-panel]');
  if (!btn || !panel) return;
  panel.hidden = true;
  btn.addEventListener('click', function () {
    var open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.icon-arrow').textContent = open ? '\u2191' : '\u2193';
    if (open) {
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    }
  });
})();

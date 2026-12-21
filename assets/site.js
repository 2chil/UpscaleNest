/* Small shared script for static sub-pages: mobile navigation toggle. */
(function () {
  'use strict';
  function bind() {
    const t = document.getElementById('navToggle');
    const n = document.getElementById('siteNav');
    if (!t || !n) return;
    t.addEventListener('click', () => {
      const open = n.classList.toggle('open');
      t.setAttribute('aria-expanded', String(open));
    });
    n.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
      n.classList.remove('open');
      t.setAttribute('aria-expanded', 'false');
    }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();

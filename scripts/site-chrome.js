(() => {
  const header = document.querySelector('.topbar');
  const toggle = header?.querySelector('.nav-toggle');
  if (!toggle) return;

  const compact = matchMedia('(max-width: 1100px)');
  const setOpen = open => {
    header.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  function syncLayout() {
    // Keep navigation reachable when the viewport changes around keyboard focus.
    setOpen(compact.matches && header.querySelector('.nav').contains(document.activeElement));
    toggle.hidden = !compact.matches;
  }
  toggle.addEventListener('click', () => setOpen(!header.hasAttribute('data-open')));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !header.hasAttribute('data-open')) return;
    setOpen(false);
    toggle.focus();
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target) && header.hasAttribute('data-open')) setOpen(false);
  });
  compact.addEventListener('change', syncLayout);
  header.setAttribute('data-enhanced', '');
  syncLayout();

  let frame = 0;
  function syncScroll() {
    header.toggleAttribute('data-scrolled', window.scrollY > 32);
    frame = 0;
  }
  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(syncScroll);
  }, {passive: true});
  syncScroll();
})();

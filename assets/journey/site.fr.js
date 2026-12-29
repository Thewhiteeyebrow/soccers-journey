(() => {
  const header = document.querySelector('.sj-head');
  const menu = header.querySelector('.sj-menu');
  const small = matchMedia('(max-width:1020px)');
  const set = open => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  };
  const sync = () => { menu.hidden = !small.matches; set(false); };
  small.addEventListener('change', sync);
  sync();
  menu.addEventListener('click', () => set(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      set(false);
      menu.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) set(false);
  });
  header.addEventListener('focusout', e => {
    if(e.relatedTarget && !header.contains(e.relatedTarget)) set(false);
  });
})();

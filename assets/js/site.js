// Progressive enhancement: navigation and content remain usable without JS.
const menuToggle = document.querySelector('[data-menu-toggle]');
const navigation = document.getElementById('primary-navigation');
if (menuToggle && navigation) {
  const compact = window.matchMedia('(max-width: 52rem)');
  const setMenu = (open) => {
    menuToggle.setAttribute('aria-expanded', String(open));
    navigation.hidden = compact.matches && !open;
  };
  const syncMenu = () => {
    menuToggle.hidden = !compact.matches;
    setMenu(false);
  };
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && compact.matches && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuToggle.focus();
    }
  });
  compact.addEventListener('change', syncMenu);
  syncMenu();
}
const checklist = document.querySelector('[data-checklist]');
// Keep wide editorial tables reachable by keyboard at enlarged text sizes.
document.querySelectorAll('.table-responsive').forEach((table) => {
  const update = () => {
    if (table.scrollWidth > table.clientWidth + 1) {
      table.tabIndex = 0;
      table.setAttribute('role', 'region');
      table.setAttribute('aria-label', 'Scrollable exam information table');
    } else {
      table.removeAttribute('tabindex');
      table.removeAttribute('role');
      table.removeAttribute('aria-label');
    }
  };
  update();
  if (window.ResizeObserver) new ResizeObserver(update).observe(table);
  else window.addEventListener('resize', update);
});
if (checklist) {
  const boxes = [...checklist.querySelectorAll('input[type="checkbox"]')];
  const progress = document.querySelector('[data-checklist-progress]');
  const reset = document.querySelector('[data-checklist-reset]');
  const update = () => {
    const checked = boxes.filter((box) => box.checked).length;
    progress.textContent = `${checked} of ${boxes.length} checked${checked === boxes.length ? '. You have the details for your next step.' : ''}`;
  };
  checklist.addEventListener('change', update);
  // A page revisit is a fresh checklist, including browser-restored form state.
  const clear = () => { boxes.forEach((box) => { box.checked = false; }); update(); };
  reset.hidden = false;
  reset.addEventListener('click', () => { clear(); boxes[0]?.focus(); });
  window.addEventListener('pageshow', clear);
  update();
}

// Keep reference notes accessible on screen and complete in browser printing.
const referenceNotes = [...document.querySelectorAll('details.cheat-sheet-notes, details.cheat-sheet-walkthrough')];
if (referenceNotes.length) {
  referenceNotes.filter((note) => note.classList.contains('cheat-sheet-notes')).forEach((note) => { note.open = true; });
  let readingState;
  window.addEventListener('beforeprint', () => {
    if (!readingState) readingState = referenceNotes.map((note) => note.open);
    referenceNotes.forEach((note) => { note.open = true; });
  });
  window.addEventListener('afterprint', () => {
    if (readingState) referenceNotes.forEach((note, index) => { note.open = readingState[index]; });
    readingState = undefined;
  });
}

// Progressive enhancement: navigation and content remain usable without JS.
const menuToggle = document.querySelector('[data-menu-toggle]');
const navigation = document.getElementById('primary-navigation');
if (menuToggle && navigation) {
  const compact = window.matchMedia('(max-width: 72rem)');
  const setMenu = (open) => {
    menuToggle.setAttribute('aria-expanded', String(open));
    navigation.hidden = compact.matches && !open;
  };
  const syncMenu = () => {
    menuToggle.hidden = !compact.matches;
    setMenu(false);
  };
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  navigation.addEventListener('click', (event) => {
    if (compact.matches && event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && compact.matches && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuToggle.focus();
    }
  });
  compact.addEventListener('change', syncMenu);
  syncMenu();
}
const directory = document.querySelector('[data-exam-directory]');
if (directory) {
  const filters = directory.querySelector('[data-directory-filters]');
  const query = directory.querySelector('#directory-query');
  const provider = directory.querySelector('#directory-provider');
  const count = directory.querySelector('[data-directory-count]');
  const clear = directory.querySelector('[data-directory-clear]');
  const empty = directory.querySelector('[data-directory-empty]');
  const normalize = (value) => value.normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const groups = [...directory.querySelectorAll('[data-provider-group]')].map((group) => ({
    element: group,
    count: group.querySelector('[data-provider-count]'),
    cards: [...group.querySelectorAll('[data-exam-id]')].map((card) => ({
      element: card,
      terms: normalize(card.dataset.examTerms),
    })),
  }));
  const total = groups.reduce((sum, group) => sum + group.cards.length, 0);
  const plural = (n, singular) => `${n} ${singular}${n === 1 ? '' : 's'}`;
  const update = () => {
    const needle = normalize(query.value);
    const words = needle.split(' ').filter(Boolean);
    const joined = needle.replaceAll(' ', '');
    let shown = 0;
    let providersShown = 0;
    for (const group of groups) {
      let matches = 0;
      const providerMatches = !provider.value || provider.value === group.element.dataset.providerGroup;
      for (const card of group.cards) {
        const textMatches = !needle || words.every((word) => card.terms.includes(word))
          || card.terms.replaceAll(' ', '').includes(joined);
        const visible = providerMatches && textMatches;
        card.element.hidden = !visible;
        if (visible) matches++;
      }
      group.element.hidden = matches === 0;
      group.count.textContent = matches === group.cards.length
        ? plural(matches, 'exam') : `${matches} of ${plural(group.cards.length, 'exam')}`;
      shown += matches;
      if (matches) providersShown++;
    }
    count.textContent = shown === total
      ? `${plural(total, 'exam')} across ${plural(groups.length, 'provider')}`
      : `Showing ${shown} of ${plural(total, 'exam')} across ${plural(providersShown, 'provider')}`;
    empty.hidden = shown !== 0;
  };
  query.addEventListener('input', update);
  provider.addEventListener('change', update);
  clear.addEventListener('click', () => {
    query.value = '';
    provider.value = '';
    update();
    query.focus();
  });
  update();
  window.addEventListener('pageshow', update);
  filters.hidden = false;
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

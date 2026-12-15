// Adapted from MasteryExamPrep's tested explicit-delimiter KaTeX renderer.
// Currency dollar signs and text in code/pre are deliberately not math delimiters.
document.addEventListener('DOMContentLoaded', () => {
  if (!window.renderMathInElement) return;
  window.renderMathInElement(document.body, {
    delimiters: [
      {left: '\\(', right: '\\)', display: false},
      {left: '\\[', right: '\\]', display: true},
    ],
    throwOnError: false,
    strict: 'warn',
    output: 'htmlAndMathml',
    trust: false,
    ignoredTags: ['script','noscript','style','textarea','pre','code','kbd','samp'],
  });
  // Wide equations keep their type size and become keyboard-scrollable.
  const equations = [...document.querySelectorAll('.katex-display, .pts-prose .katex')]
    .filter((equation) => equation.matches('.katex-display') || !equation.closest('.katex-display'));
  const updateScrollAccess = () => equations.forEach((equation) => {
    const overflow = equation.clientWidth > 0 && equation.scrollWidth > equation.clientWidth + 1;
    if (overflow) {
      equation.tabIndex = 0;
      equation.setAttribute('role', 'group');
      equation.setAttribute('aria-label', 'Scrollable equation');
    } else {
      equation.removeAttribute('tabindex');
      equation.removeAttribute('role');
      equation.removeAttribute('aria-label');
    }
  });
  updateScrollAccess();
  document.fonts?.ready.then(updateScrollAccess);
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(updateScrollAccess);
    equations.forEach((equation) => observer.observe(equation));
  } else {
    window.addEventListener('resize', updateScrollAccess);
  }

  // Math and its fonts can move a heading after the browser's initial hash jump.
  // Reconcile that one incoming destination after layout, unless the reader acts.
  const incomingHash = window.location.hash;
  if (incomingHash) {
    let interrupted = false;
    const interrupt = () => { interrupted = true; };
    const inputEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    inputEvents.forEach((name) => window.addEventListener(name, interrupt, {passive: true}));
    requestAnimationFrame(() => {
      Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
        inputEvents.forEach((name) => window.removeEventListener(name, interrupt));
        if (interrupted || window.location.hash !== incomingHash) return;
        let id;
        try { id = decodeURIComponent(incomingHash.slice(1)); } catch { return; }
        const target = document.getElementById(id);
        if (!target) return;
        for (let node = target.parentElement; node; node = node.parentElement) {
          if (node.tagName === 'DETAILS') node.open = true;
        }
        target.scrollIntoView({block: 'start', behavior: 'instant'});
      }));
    });
  }
});

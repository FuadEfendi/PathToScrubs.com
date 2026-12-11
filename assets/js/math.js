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
});

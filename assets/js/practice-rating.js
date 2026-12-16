// Same public DTO and five-minute freshness limit as MasteryExamPrep's app cards.
(() => {
  const badge = document.querySelector('[data-practice-rating]');
  if (!badge) return;
  const app = badge.dataset.practiceRating;
  const score = badge.querySelector('[data-rating-average]');
  const count = badge.querySelector('[data-rating-count]');
  const ttl = 300000;
  let refresh, expiry, pending = false, expires = 0;
  const hide = () => { badge.hidden = true; };
  async function update() {
    if (Date.now() >= expires) hide();
    if (pending || document.hidden) return;
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('https://masteryexamprep.com/api/rating-summary?app=' + encodeURIComponent(app), {
        credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: controller.signal
      });
      const summary = response.ok ? await response.json() : null;
      const timestamp = typeof summary?.updatedAt === 'string' ? Date.parse(summary.updatedAt) : NaN;
      const age = Date.now() - timestamp;
      if (!summary || Object.keys(summary).length !== 4 || summary.app !== app ||
          !Number.isSafeInteger(summary.ratingCount) || summary.ratingCount < 1 ||
          !Number.isFinite(summary.average) || summary.average < 1 || summary.average > 5 ||
          !Number.isFinite(age) || age < -60000 || age >= ttl) {
        hide();
        return;
      }
      score.textContent = summary.average.toFixed(2);
      count.textContent = summary.ratingCount.toLocaleString('en-US') + (summary.ratingCount === 1 ? ' rating' : ' ratings');
      badge.hidden = false;
      expires = timestamp + ttl;
      clearTimeout(expiry);
      expiry = setTimeout(hide, expires - Date.now());
    } catch {
      hide();
    } finally {
      pending = false;
      clearTimeout(timeout);
      clearTimeout(refresh);
      refresh = setTimeout(update, badge.hidden ? 60000 : Math.max(1000, expires - Date.now()));
    }
  }
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pageshow', update);
  update();
})();

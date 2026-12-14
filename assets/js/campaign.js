// A single allowlist governs both the Analytics page URL and public study links.
const fields = [
  'gclid', 'gbraid', 'wbraid', 'dclid', 'gclsrc', 'gad_source', 'gad_campaignid',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id',
  'utm_source_platform', 'utm_creative_format', 'utm_marketing_tactic',
];

export function campaignFields(query) {
  const accepted = new URLSearchParams();
  for (const key of fields) {
    const values = query.getAll(key);
    if (values.length !== 1) continue;
    const value = values[0];
    if (!value.trim() || value.length > 512 || /[\x00-\x1f\x7f@?#]|&[^ ]+=|%[\da-f]{2}/i.test(value)) continue;
    if (!key.startsWith('utm_') && !/^[\w.-]+$/.test(value)) continue;
    accepted.set(key, value);
  }
  return accepted;
}

export function attributedLink(href, page, campaign = campaignFields(page.searchParams), sourceExam = '') {
  if (!href || href.startsWith('#')) return href;
  let target;
  try { target = new URL(href, page); } catch { return href; }
  if (target.origin !== page.origin || target.username || target.password ||
      !['https:', 'http:'].includes(target.protocol)) return href;

  // Keep reading links usable without storage. Do not retag authored queries or files.
  if (target.pathname !== '/app/') {
    const study = target.pathname.startsWith('/exams/') || target.pathname === '/getting-started/';
    if (!study || !target.pathname.endsWith('/') || target.search || target.pathname === page.pathname || !campaign.size) return href;
    target.search = campaign.toString();
    return target.href;
  }

  // Derive the bank from the actual destination, never the incoming query.
  const exam = target.hash.match(/^#\/(?:quiz-setup|topic-selection)\/([\w-]+)(?:\?|$)/)?.[1];
  if (target.hash && !exam) return href;
  const linker = page.searchParams.get('_gl');
  const validLinker = linker && linker.length <= 2048 && /^[\w*.-]+$/.test(linker);
  if (!campaign.size && !validLinker && !exam) return href;
  if (campaign.size) target.search = campaign.toString();
  if (validLinker) target.searchParams.set('_gl', linker);
  // A generic app link on an exam page keeps the page's verified Hugo identity.
  const bank = exam || sourceExam;
  if (bank) target.searchParams.set('landing_exam_id', bank);
  target.searchParams.set('landing_app_family', 'scrubs');
  target.searchParams.set('landing_page', page.pathname);
  return target.href;
}

export function initializeCampaign(document, page, canonical, measurementID, sourceExam) {
  const campaign = campaignFields(page.searchParams);
  document.addEventListener('DOMContentLoaded', () => {
    for (const anchor of document.querySelectorAll('a[href]:not([download])')) {
      const href = anchor.getAttribute('href');
      const tagged = attributedLink(href, page, campaign, sourceExam);
      if (tagged !== href) anchor.setAttribute('href', tagged);
      if (page.search || tagged !== href) {
        anchor.setAttribute('referrerpolicy', 'strict-origin');
      }
    }
  }, { once: true });

  if (!measurementID) return;
  const location = new URL(canonical);
  location.search = campaign.toString();
  let referrer = '';
  if (document.referrer) {
    const url = new URL(document.referrer);
    if (url.protocol === 'http:' || url.protocol === 'https:') referrer = url.origin;
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });
  window.gtag('set', 'ads_data_redaction', true);
  window.gtag('js', new Date());
  window.gtag('config', measurementID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: location.href,
    page_referrer: referrer
  });
}

if (typeof document !== 'undefined') {
  const { canonical, measurementId, exam } = document.currentScript.dataset;
  initializeCampaign(document, new URL(window.location.href), canonical, measurementId, exam);
}

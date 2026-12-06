import assert from 'node:assert/strict';

export function websiteAnalyticsLoader(html) {
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?(https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-[A-Z0-9]+)(?=["'\s>])/gi)];
  assert(scripts.length <= 1, 'Duplicate website Analytics loaders');
  return scripts[0]?.[1] ?? null;
}

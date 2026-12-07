export function launchTarget(current, external) {
  const page = httpsUrl(current);
  const local = new URL(current);
  if (['localhost', '127.0.0.1', '[::1]'].includes(local.hostname)) {
    return httpsUrl(external);
  }
  return page;
}

export function httpsUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

// Variant's hosted Launch Codes can be copied as http links; use its HTTPS endpoint.
export function variantLaunchCode(raw) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol) || url.host !== 'launchar.app' ||
        url.username || url.password || !/^\/launch\/[a-z0-9_-]+\/?$/i.test(url.pathname)) return null;
    url.protocol = 'https:';
    return url.href;
  } catch {
    return null;
  }
}

export function getLaunchLink(target, sdk, configuredCode, launchInfo, current) {
  const configured = variantLaunchCode(configuredCode);
  if (configured) return configured;
  if (!target) return null;
  let generated;
  try { generated = variantLaunchCode(sdk?.getLaunchUrl?.(target)); } catch { /* SDK can reject unauthorized hosts */ }
  if (generated && generated !== target) return generated;
  const fallback = target === httpsUrl(current) && variantLaunchCode(launchInfo?.launchUrl);
  return fallback && fallback !== target ? fallback : null;
}

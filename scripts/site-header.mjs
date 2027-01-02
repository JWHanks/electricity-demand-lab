const items = [
  ['index.html', 'Findings'],
  ['data/index.html', 'Data Explorer'],
  ['weather/index.html', 'Initial Weather Study'],
  ['normal-weather/index.html', 'Expanded Weather Study'],
  ['forecast/index.html', 'Forecast Laboratory'],
  ['methods/index.html', 'Methods &amp; Downloads'],
];

export function applySiteHeader(html, route, publicRelease) {
  // Normalize the original standalone page's implicit document containers.
  if (!html.includes('</head>')) {
    html = html.replace(/(<html\b[^>]*>)/, '$1<head>')
      .replace('</style>', '</style></head><body>')
      .replace('</html>', '</body></html>');
  }
  const prefix = route.includes('/') ? '../' : '';
  const current = route.replace('/research.html', '/index.html');
  const links = items.map(([target, label]) => `<a data-nav="${target}" href="${prefix}${target}"${target === current ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const header = `<header class="edl-masthead"><div class="edl-masthead-inner"><div class="edl-brand-row"><a class="edl-brand" data-nav="index.html" href="${prefix}index.html" aria-label="Electricity Demand Lab home">Electricity Demand Lab<span>Public data · Applied research</span></a>${publicRelease ? '' : '<span class="edl-release-note">Private release candidate</span>'}</div><nav class="edl-navigation" aria-label="Main navigation">${links}</nav></div></header>`;
  if (!/<header\b[^>]*>[\s\S]*?<\/header>/.test(html)) throw new Error(`Missing header: ${route}`);
  return html.replace('<div class="topline"></div>', '')
    .replace(/<header\b[^>]*>[\s\S]*?<\/header>/, header)
    .replace('</head>', `<link rel="stylesheet" href="${prefix}site-header.css"></head>`);
}

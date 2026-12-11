export const config = {
  matcher: ['/business/:path*'],
};

function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function pickApiBase() {
  const raw = process.env.VITE_API_URL || process.env.API_URL || process.env.PUBLIC_API_URL || '';
  return raw.replace(/\/+$/, '');
}

function absolutize(urlOrPath) {
  if (!urlOrPath) return '';
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return urlOrPath;
}

async function getBusiness(slug) {
  const base = pickApiBase();
  if (!base) return null;
  const res = await fetch(`${base}/api/businesses/${encodeURIComponent(slug)}`, {
    headers: { accept: 'application/json' },
  });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.data ?? json ?? null;
}

function injectMeta(html, { title, description, url, image }) {
  let out = html;
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeUrl = escapeHtml(url);
  const safeImage = escapeHtml(image);

  out = out.replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`);
  out = out.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${safeDesc}" />`);
  out = out.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${safeUrl}" />`);
  out = out.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${safeUrl}" />`);
  out = out.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${safeTitle}" />`);
  out = out.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${safeDesc}" />`);
  out = out.replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${safeTitle}" />`);
  out = out.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${safeDesc}" />`);
  out = out.replace(/<meta name="twitter:card" content="[^"]*" \/>/, `<meta name="twitter:card" content="${safeImage ? 'summary_large_image' : 'summary'}" />`);

  const imageTags = safeImage
    ? `\n    <meta property="og:image" content="${safeImage}" />\n    <meta name="twitter:image" content="${safeImage}" />`
    : '';

  if (imageTags) {
    if (out.includes('<meta property="og:image"')) {
      out = out.replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${safeImage}" />`);
    } else {
      out = out.replace(/<meta property="og:locale" content="[^"]*" \/>/, (m) => `${m}${imageTags}`);
    }
    if (out.includes('<meta name="twitter:image"')) {
      out = out.replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${safeImage}" />`);
    } else if (!out.includes('name="twitter:image"')) {
      out = out.replace(/<meta name="twitter:card" content="[^"]*" \/>/, (m) => `${m}\n    <meta name="twitter:image" content="${safeImage}" />`);
    }
  }

  return out;
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/business\/([^/]+)\/?$/);
  if (!match) return;

  const slug = decodeURIComponent(match[1]);

  try {
    const data = await getBusiness(slug);
    const activity = data?.activity;
    if (!activity) return;

    const origin = new URL('/', request.url);
    const indexRes = await fetch(origin.toString(), {
      headers: { accept: 'text/html' },
    });
    if (!indexRes.ok) return;

    const html = await indexRes.text();
    const title = `${activity.title || 'Activité'} — LIGAN+`;
    const description = (activity.description || 'Découvrez cette activité sur LIGAN+.').slice(0, 160);
    const image = absolutize(activity.photos?.[0] || '');
    const pageUrl = `https://www.liganplus.com/business/${encodeURIComponent(slug)}`;

    const nextHtml = injectMeta(html, { title, description, url: pageUrl, image });
    const headers = new Headers();
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('cache-control', 'public, max-age=0, must-revalidate');
    return new Response(nextHtml, { status: 200, headers });
  } catch {
    return;
  }
}

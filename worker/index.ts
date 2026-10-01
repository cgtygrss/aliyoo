import page from '../site/index.html';
import companyLogo from '../site/assets/aliyoo-company-logo.jpg';
import smartChoice from '../site/assets/campaign-smart-choice.jpg';
import yourBudget from '../site/assets/campaign-your-budget.jpg';
import opportunities from '../site/assets/campaign-opportunities.jpg';
import everyone from '../site/assets/campaign-everyone.jpg';
import appIcon from '../site/assets/aliyoo-app-icon.svg';
import appIconPng from '../site/assets/aliyoo-app-icon.png';
import appIcon512 from '../site/assets/aliyoo-app-icon-512.png';
import appIcon192 from '../site/assets/aliyoo-app-icon-192.png';
import manifest from '../site/manifest.webmanifest';

const imageAssets: Record<string, string> = {
  '/assets/aliyoo-company-logo.jpg': companyLogo,
  '/assets/campaign-smart-choice.jpg': smartChoice,
  '/assets/campaign-your-budget.jpg': yourBudget,
  '/assets/campaign-opportunities.jpg': opportunities,
  '/assets/campaign-everyone.jpg': everyone,
};
const pngAssets: Record<string, string> = {
  '/assets/aliyoo-app-icon.png': appIconPng,
  '/assets/aliyoo-app-icon-512.png': appIcon512,
  '/assets/aliyoo-app-icon-192.png': appIcon192,
};

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
    if (url.pathname === '/') {
      return new Response(page, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=300',
          'x-content-type-options': 'nosniff',
          'referrer-policy': 'strict-origin-when-cross-origin',
        },
      });
    }
    if (url.pathname in imageAssets) return dataUrlResponse(imageAssets[url.pathname], 'image/jpeg');
    if (url.pathname in pngAssets) return dataUrlResponse(pngAssets[url.pathname], 'image/png');
    if (url.pathname === '/assets/aliyoo-app-icon.svg') return new Response(appIcon, { headers: assetHeaders('image/svg+xml') });
    if (url.pathname === '/manifest.webmanifest') return new Response(manifest, { headers: assetHeaders('application/manifest+json') });
    return new Response('Not found', { status: 404 });
  },
};

function dataUrlResponse(value: string, fallbackType: string): Response {
  const match = value.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
  if (!match) return new Response('Asset unavailable', { status: 500 });
  const type = match[1] || fallbackType;
  const encoded = match[3] ?? '';
  const bytes = match[2]
    ? Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0))
    : new TextEncoder().encode(decodeURIComponent(encoded));
  return new Response(bytes, { headers: assetHeaders(type) });
}

function assetHeaders(type: string): HeadersInit {
  return { 'content-type': type, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' };
}

/**
 * Vercel Serverless Function: /api/crawl
 * Security-hardened SEO & AI-readiness page crawler (zero external dependencies).
 * Usage: GET /api/crawl?url=https://example.com
 */

import dns from 'node:dns/promises';
import net from 'node:net';

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB cap
const MAX_REDIRECTS = 5;
const REQUEST_TIMEOUT_MS = 9000;

export function setCorsHeaders(req, res) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || '';
  const origin = req.headers?.origin || '';
  if (allowedOrigin) {
    if (origin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
    }
  } else if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function isPrivateOrUnsafeIp(ip) {
  if (!ip) return true;
  const normalized = ip.trim().toLowerCase();

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
    if (a === 169 && b === 254) return true; // link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA fc00::/7
    if (normalized.startsWith('fe80') || normalized.startsWith('feb')) return true; // link-local fe80::/10
    if (normalized.startsWith('ff')) return true; // multicast
    const v4Mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (v4Mapped) return isPrivateOrUnsafeIp(v4Mapped[1]);
    return false;
  }

  return true;
}

export async function assertSafeUrl(rawUrl) {
  let parsed;
  try {
    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawUrl);
    parsed = new URL(hasScheme ? rawUrl : `https://${rawUrl}`);
  } catch {
    throw new Error('Invalid URL format');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http and https URLs are allowed');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Credentials in URL are not allowed');
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Blocked unsafe hostname');
  }

  if (net.isIP(host)) {
    if (isPrivateOrUnsafeIp(host)) {
      throw new Error('Blocked private, loopback, or link-local IP address');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true, verbatim: true });
  if (!records || records.length === 0) {
    throw new Error('Could not resolve hostname');
  }
  for (const rec of records) {
    if (isPrivateOrUnsafeIp(rec.address)) {
      throw new Error('Blocked hostname resolving to private, loopback, or link-local IP');
    }
  }

  return parsed;
}

async function fetchWithSafeRedirects(initialUrl) {
  let currentUrl = await assertSafeUrl(initialUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const response = await fetch(currentUrl.toString(), {
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; SEO-AI-Baseline-Crawler/2.0)',
          'Accept': 'text/html,application/xhtml+xml'
        }
      });

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location');
        if (!location) throw new Error('Redirect response missing Location header');
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = await assertSafeUrl(nextUrl);
        continue;
      }

      return { response, finalUrl: currentUrl.toString() };
    }
    throw new Error(`Exceeded maximum redirects (${MAX_REDIRECTS})`);
  } finally {
    clearTimeout(timer);
  }
}

async function readBodyWithLimit(response, maxBytes) {
  const contentLength = Number(response.headers.get('content-length') || '0');
  if (contentLength > maxBytes) {
    throw new Error(`Response too large (${contentLength} bytes; max ${maxBytes})`);
  }
  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error(`Response exceeds size limit (${maxBytes} bytes)`);
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      reader.cancel();
      throw new Error(`Response exceeds size limit (${maxBytes} bytes)`);
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  setCorsHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!['GET', 'POST'].includes(req.method)) {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const rawUrl = (req.query?.url || req.body?.url || '').toString().trim();
  if (!rawUrl) {
    return res.status(400).json({ ok: false, error: 'Missing required parameter: url' });
  }

  const startedAt = Date.now();
  try {
    const { response, finalUrl } = await fetchWithSafeRedirects(rawUrl);
    const contentType = response.headers.get('content-type') || '';
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      return res.status(415).json({
        ok: false,
        url: finalUrl,
        httpStatus: response.status,
        error: `Unsupported content-type: ${contentType || 'unknown'}`
      });
    }

    const html = await readBodyWithLimit(response, MAX_BYTES);
    const elapsedMs = Date.now() - startedAt;
    const finalParsed = new URL(finalUrl);

    const getMatch = (regex) => {
      const m = html.match(regex);
      return m ? decodeEntities(m[1].replace(/<[^>]+>/g, '').trim()) : null;
    };
    const getAllMatches = (regex, limit = 25) => {
      const items = [];
      let m;
      while ((m = regex.exec(html)) !== null && items.length < limit) {
        const val = decodeEntities(m[1].replace(/<[^>]+>/g, '').trim());
        if (val) items.push(val);
      }
      return items;
    };

    const title = getMatch(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const metaDescription =
      getMatch(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i) ||
      getMatch(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
    const canonical =
      getMatch(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i) ||
      getMatch(/<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["'][^>]*>/i);
    const robots =
      getMatch(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["'][^>]*>/i) ||
      getMatch(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']robots["'][^>]*>/i);
    const ogTitle = getMatch(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["'][^>]*>/i);

    const h1s = getAllMatches(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, 10);
    const h2s = getAllMatches(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, 15);
    const schemas = (html.match(/application\/ld\+json/gi) || []).length;

    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    const imgsWithAlt = imgTags.filter((tag) => /\balt=["'][^"']+["']/i.test(tag)).length;

    const hrefs = [...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)].map((m) => m[1]);
    let internalLinks = 0;
    let externalLinks = 0;
    for (const h of hrefs) {
      if (h.startsWith('/') || h.startsWith('./') || h.startsWith(finalParsed.origin)) {
        internalLinks++;
      } else if (/^https?:\/\//i.test(h)) {
        externalLinks++;
      }
    }

    const bodyText = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const wordCount = bodyText ? bodyText.split(' ').length : 0;

    const host = finalParsed.hostname.toLowerCase();
    const isMajorBrand = /(marriott|hilton|hyatt|ihg|wyndham|accor|choicehotels)\.com$/.test(host);
    const siteTypeHint = isMajorBrand ? 'Brand.com' : 'Independent / Vanity (Verify)';

    const checks = [];
    if (!title) checks.push({ check: 'Title tag', status: 'MISSING', note: 'Add a unique <title> tag.' });
    if (!metaDescription) checks.push({ check: 'Meta description', status: 'MISSING', note: 'Add a meta description.' });
    if (h1s.length === 0) checks.push({ check: 'H1 heading', status: 'MISSING', note: 'Page has no H1 heading.' });
    if (h1s.length > 1) checks.push({ check: 'H1 heading', status: 'REVIEW REQUIRED', note: `Multiple H1 tags found (${h1s.length}).` });
    if (schemas === 0) checks.push({ check: 'Structured Data (JSON-LD)', status: 'REVIEW REQUIRED', note: 'No JSON-LD schema detected (important for AI visibility).' });
    if (robots && /noindex/i.test(robots)) checks.push({ check: 'Robots Meta', status: 'CONFLICT', note: `Page has noindex directive: ${robots}` });

    return res.status(200).json({
      ok: true,
      url: rawUrl,
      finalUrl,
      httpStatus: response.status,
      contentType,
      elapsedMs,
      siteTypeHint,
      seo: {
        title,
        titleLength: title ? title.length : 0,
        metaDescription,
        metaDescriptionLength: metaDescription ? metaDescription.length : 0,
        canonical,
        robots,
        ogTitle,
        h1Count: h1s.length,
        h1s,
        h2Count: h2s.length,
        h2s: h2s.slice(0, 8),
        wordCount,
        imagesTotal: imgTags.length,
        imagesWithAlt: imgsWithAlt,
        altCoveragePct: imgTags.length ? Math.round((imgsWithAlt / imgTags.length) * 100) : null,
        internalLinks,
        externalLinks,
        jsonLdBlocks: schemas
      },
      checks
    });
  } catch (err) {
    const isBlocked = /Blocked|Invalid URL|Only http|Credentials|Unsupported/i.test(err.message);
    return res.status(isBlocked ? 400 : 502).json({
      ok: false,
      error: err.name === 'AbortError' ? 'Crawl timed out after 9s' : err.message
    });
  }
}

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Vercel Serverless Function: /api/crawl
 * Lightweight SEO & AI-Readiness page crawler (zero external dependencies).
 * Usage: GET /api/crawl?url=https://example.com
 */

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const rawUrl = (req.query?.url || req.body?.url || '').toString().trim();
  if (!rawUrl) {
    return res.status(400).json({ ok: false, error: 'Missing required parameter: url' });
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Only http/https URLs are supported');
    }
  } catch (err) {
    return res.status(400).json({ ok: false, error: `Invalid URL: ${err.message}` });
  }

  const startedAt = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(parsed.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SEO-AI-Baseline-Crawler/1.0)',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });
    clearTimeout(timer);

    const contentType = response.headers.get('content-type') || '';
    const html = await response.text();
    const elapsedMs = Date.now() - startedAt;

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

    // Images & alt coverage
    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    const imgsWithAlt = imgTags.filter((tag) => /\balt=["'][^"']+["']/i.test(tag)).length;

    // Links breakdown
    const hrefs = [...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)].map((m) => m[1]);
    let internalLinks = 0;
    let externalLinks = 0;
    for (const h of hrefs) {
      if (h.startsWith('/') || h.startsWith('./') || h.startsWith(parsed.origin)) {
        internalLinks++;
      } else if (/^https?:\/\//i.test(h)) {
        externalLinks++;
      }
    }

    // Plain text word count
    const bodyText = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const wordCount = bodyText ? bodyText.split(' ').length : 0;

    // Heuristic site type detection
    const host = parsed.hostname.toLowerCase();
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
      url: parsed.toString(),
      finalUrl: response.url,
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
    return res.status(502).json({
      ok: false,
      url: parsed.toString(),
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

import { XMLParser } from 'fast-xml-parser';
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';
import { fingerprint, countWords } from './archive.mjs';

export const FEED_SOURCES = [
  { id: 'smithsonian', name: 'Smithsonian', publisher: 'smithsonian', url: 'https://www.smithsonianmag.com/rss/latest_articles/', hosts: ['www.smithsonianmag.com', 'smithsonianmag.com'], categories: ['culture', 'science', 'travel'] },
  { id: 'sciencedaily-psychology', name: 'ScienceDaily · Psychology', publisher: 'sciencedaily', url: 'https://www.sciencedaily.com/rss/mind_brain/psychology.xml', hosts: ['www.sciencedaily.com', 'sciencedaily.com'], categories: ['psychology'] },
  { id: 'sciencedaily-offbeat', name: 'ScienceDaily · Offbeat', publisher: 'sciencedaily', url: 'https://www.sciencedaily.com/rss/strange_offbeat.xml', hosts: ['www.sciencedaily.com', 'sciencedaily.com'], categories: ['science'] },
  { id: 'guardian-travel', name: 'The Guardian · Travel', publisher: 'guardian', url: 'https://www.theguardian.com/travel/rss', hosts: ['www.theguardian.com', 'theguardian.com'], categories: ['travel'] },
  { id: 'guardian-food', name: 'The Guardian · Food', publisher: 'guardian', url: 'https://www.theguardian.com/food/rss', hosts: ['www.theguardian.com', 'theguardian.com'], categories: ['food'] },
  { id: 'nasa', name: 'NASA', publisher: 'nasa', url: 'https://www.nasa.gov/feed/', hosts: ['www.nasa.gov', 'nasa.gov', 'science.nasa.gov'], categories: ['science'] },
  { id: 'ars', name: 'Ars Technica', publisher: 'ars', url: 'https://feeds.arstechnica.com/arstechnica/index', hosts: ['feeds.arstechnica.com', 'arstechnica.com', 'www.arstechnica.com'], categories: ['technology'] },
  // Entertainment and general-interest sources, each checked on 2026-12-10 for a working feed and readable article pages.
  { id: 'variety', name: 'Variety', publisher: 'variety', url: 'https://variety.com/feed/', hosts: ['variety.com', 'www.variety.com'], categories: ['entertainment'] },
  { id: 'npr-tv', name: 'NPR · Television', publisher: 'npr', url: 'https://feeds.npr.org/1138/rss.xml', hosts: ['feeds.npr.org', 'www.npr.org', 'npr.org'], categories: ['entertainment'] },
  { id: 'npr-movies', name: 'NPR · Movies', publisher: 'npr', url: 'https://feeds.npr.org/1045/rss.xml', hosts: ['feeds.npr.org', 'www.npr.org', 'npr.org'], categories: ['entertainment'] },
  { id: 'bbc-entertainment', name: 'BBC · Entertainment', publisher: 'bbc', url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml', hosts: ['feeds.bbci.co.uk', 'www.bbc.com', 'bbc.com', 'www.bbc.co.uk'], categories: ['entertainment'] },
  { id: 'guardian-tv', name: 'The Guardian · TV', publisher: 'guardian', url: 'https://www.theguardian.com/tv-and-radio/rss', hosts: ['www.theguardian.com', 'theguardian.com'], categories: ['entertainment'] },
  { id: 'guardian-film', name: 'The Guardian · Film', publisher: 'guardian', url: 'https://www.theguardian.com/film/rss', hosts: ['www.theguardian.com', 'theguardian.com'], categories: ['entertainment'] },
  { id: 'guardian-music', name: 'The Guardian · Music', publisher: 'guardian', url: 'https://www.theguardian.com/music/rss', hosts: ['www.theguardian.com', 'theguardian.com'], categories: ['entertainment'] },
  { id: 'avclub', name: 'The A.V. Club', publisher: 'avclub', url: 'https://www.avclub.com/rss.xml', hosts: ['www.avclub.com', 'avclub.com'], categories: ['entertainment'] },
  { id: 'soompi', name: 'Soompi', publisher: 'soompi', url: 'https://www.soompi.com/feed', hosts: ['www.soompi.com', 'soompi.com'], categories: ['entertainment'] },
  { id: 'bbc-culture', name: 'BBC · Culture', publisher: 'bbc', url: 'https://www.bbc.com/culture/feed.rss', hosts: ['www.bbc.com', 'bbc.com', 'www.bbc.co.uk'], categories: ['culture'] },
  { id: 'mentalfloss', name: 'Mental Floss', publisher: 'mentalfloss', url: 'https://www.mentalfloss.com/posts.rss', hosts: ['www.mentalfloss.com', 'mentalfloss.com'], categories: ['culture', 'entertainment', 'science', 'psychology', 'food', 'travel', 'life'] }
];
export const PUBLISHERS = [{ id: 'smithsonian', name: 'Smithsonian' }, { id: 'sciencedaily', name: 'ScienceDaily' }, { id: 'guardian', name: 'The Guardian' }, { id: 'nasa', name: 'NASA' }, { id: 'ars', name: 'Ars Technica' }, { id: 'variety', name: 'Variety' }, { id: 'npr', name: 'NPR' }, { id: 'bbc', name: 'BBC' }, { id: 'avclub', name: 'The A.V. Club' }, { id: 'soompi', name: 'Soompi' }, { id: 'mentalfloss', name: 'Mental Floss' }];
export const CATEGORY_RULES = [
  ['technology', /\b(ai|artificial intelligence|robot|software|computer|chatgpt|technology|coding)\b/i],
  ['psychology', /\b(psychology|memory|brain|happiness|creative|creativity|emotion|sleep|mind)\b/i],
  ['food', /\b(food|recipe|cooking|restaurant|chocolate|coffee|meal|dinner)\b/i],
  ['travel', /\b(travel|holiday|tourism|tourist|destination|hotel|journey)\b/i],
  ['entertainment', /\b(tv|television|sitcom|netflix|k-pop|k-drama|celebrity|actor|actress|singer|movies?|films?|album|box office|hollywood)\b/i],
  ['culture', /\b(art|museum|history|ancient|archaeolog\w*|music|film|movie|culture)\b/i],
  ['life', /\b(friendship|relationship|family|habit|workplace|career|community)\b/i]
];
const TAGS = { ai: /\b(ai|artificial intelligence|chatgpt)\b/i, creativity: /\b(creativ\w*|idea|imagination)\b/i, memory: /\b(memory|remember|brain)\b/i, animals: /\b(animal|fish|bird|cat|dog|wildlife|species)\b/i, space: /\b(space|moon|planet|nasa|galaxy|solar|star)\b/i, history: /\b(history|ancient|archaeolog\w*)\b/i, food: /\b(food|cooking|recipe|meal|restaurant)\b/i, travel: /\b(travel|holiday|city|tourism)\b/i, work: /\b(work|job|career|office|productivity)\b/i, nature: /\b(nature|forest|ocean|environment|climate)\b/i, relationships: /\b(friend|family|relationship|community)\b/i };
export const SOURCE_REFRESH_MS = 6 * 60 * 60 * 1000;
const asArray = value => value == null ? [] : Array.isArray(value) ? value : [value];
const scalar = value => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : value?.['#text'] || '';

export function plainText(html) {
  const dom = new JSDOM(`<body>${String(html).slice(0, 50000)}</body>`);
  try {
    dom.window.document.querySelectorAll('script,style,noscript,iframe,nav,header,footer,aside').forEach(node => node.remove());
    dom.window.document.querySelectorAll('p,div,li,br,h1,h2,h3').forEach(node => node.after(' '));
    return dom.window.document.body.textContent.replace(/\s+/g, ' ').trim();
  } finally { dom.window.close(); }
}
export function usableSummary(text) {
  // Some publishers put their navigation and recurring site introduction in RSS descriptions.
  const menuWords = text.slice(0, 400).toLowerCase().match(/\b(?:archive|submissions|index|search|calendar|rss|education|about|discuss|subscribe|login)\b/g) || [];
  return new Set(menuWords).size >= 6 || /skip to (?:main )?content/i.test(text) ? '' : text;
}
export function sourceURL(raw, source) {
  let url;
  try { url = new URL(raw); } catch { throw new Error('source_url_blocked'); }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443') || !source.hosts.includes(url.hostname)) throw new Error('source_url_blocked');
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
  return url.href;
}
export async function fetchSource(raw, source, { headers = {}, fetcher = fetch } = {}) {
  let url = sourceURL(raw, source);
  const signal = AbortSignal.timeout(18000);
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetcher(url, { redirect: 'manual', signal, headers: { 'User-Agent': 'OnePageEnglish/0.2 (personal reading app)', Accept: 'application/rss+xml, application/xml, text/html;q=0.9, */*;q=0.5', ...headers } });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const next = response.headers.get('location');
      await response.body?.cancel();
      if (!next) throw new Error('source_unavailable');
      url = sourceURL(new URL(next, url).href, source);
      continue;
    }
    if (response.status === 304) return { status: 304, headers: response.headers, text: '', url };
    if (!response.ok) { await response.body?.cancel(); throw new Error('source_unavailable'); }
    if (Number(response.headers.get('content-length')) > 2500000) { await response.body?.cancel(); throw new Error('source_too_large'); }
    let bytes = 0;
    const chunks = [];
    for await (const chunk of response.body) {
      bytes += chunk.length;
      if (bytes > 2500000) throw new Error('source_too_large');
      chunks.push(chunk);
    }
    return { status: response.status, headers: response.headers, text: Buffer.concat(chunks).toString('utf8'), url };
  }
  throw new Error('source_unavailable');
}
export function parseFeed(xml, source) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('invalid_feed');
  const parsed = new XMLParser({ ignoreAttributes: false, parseTagValue: false, trimValues: true }).parse(xml);
  const items = asArray(parsed.rss?.channel?.item || parsed.feed?.entry);
  if (!items.length) throw new Error('invalid_feed');
  const found = new Map();
  for (const item of items.slice(0, 100)) {
    try {
      const link = typeof item.link === 'string' ? item.link : asArray(item.link).find(l => l['@_rel'] === 'alternate' || !l['@_rel'])?.['@_href'];
      const url = sourceURL(link, source);
      const title = plainText(scalar(item.title)).slice(0, 350);
      if (!title) continue;
      const summary = usableSummary(plainText(scalar(item.description || item.summary || item['content:encoded'] || item.content)).slice(0, 2000));
      const text = `${title} ${summary}`;
      const tags = Object.entries(TAGS).filter(([, pattern]) => pattern.test(text)).map(([tag]) => tag);
      const category = source.categories.length === 1 ? source.categories[0] : CATEGORY_RULES.find(([, pattern]) => pattern.test(text))?.[0] || source.categories[0];
      const date = Date.parse(scalar(item.pubDate || item.published || item.updated));
      const publishedAt = Number.isFinite(date) && date < Date.now() + 86400000 ? new Date(date).toISOString() : null;
      found.set(url, { id: fingerprint(url).slice(0, 24), url, title, summary, category, tags, publishedAt, sourceId: source.id, publisher: source.publisher });
    } catch { /* Invalid links never leave the configured publishers. */ }
  }
  return [...found.values()];
}
export function extractArticle(html, url) {
  const dom = new JSDOM(html, { url });
  try {
    const document = dom.window.document;
    if (/"isAccessibleForFree"\s*:\s*(?:false|"false")/i.test(html)) throw new Error('article_unavailable');
    document.querySelectorAll('script:not([type="application/ld+json"]),style,noscript,iframe,nav,footer,aside').forEach(node => node.remove());
    const result = new Readability(document, { charThreshold: 450 }).parse();
    const text = result?.textContent?.replace(/\s+/g, ' ').trim();
    if (!text || countWords(text) < 100 || /^(access denied|just a moment|verify you are human)/i.test(result?.title || '')) throw new Error('article_unavailable');
    return text.slice(0, 26000);
  } finally { dom.window.close(); }
}

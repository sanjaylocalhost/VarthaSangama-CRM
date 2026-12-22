const Parser = require("rss-parser");
const { RSS_FEEDS } = require("../config/rssFeeds");

const parser = new Parser({
  timeout: 7000,
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; VarthaSangamaBot/1.0)",
    Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
  },
  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: true }],
      ["media:thumbnail", "mediaThumbnail"],
      ["content:encoded", "contentEncoded"],
    ],
  },
});

const CACHE_TTL_MS = Number(process.env.RSS_CACHE_TTL_MS) || 10 * 60 * 1000; // 10 min

let cache = {
  updatedAt: 0,
  items: [],
  sources: [],
};

let inflight = null;

function stripHtml(input = "") {
  return String(input)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractImage(item) {
  if (item.enclosure && item.enclosure.url) {
    return item.enclosure.url;
  }
  if (item.mediaThumbnail && item.mediaThumbnail.$ && item.mediaThumbnail.$.url) {
    return item.mediaThumbnail.$.url;
  }
  if (Array.isArray(item.mediaContent)) {
    const withUrl = item.mediaContent.find((m) => m && m.$ && m.$.url);
    if (withUrl) return withUrl.$.url;
  }
  const html = `${item.contentEncoded || ""} ${item.content || ""} ${item.description || ""}`;
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1]) {
    return imgMatch[1];
  }
  return "";
}

function makeSlug(link, title) {
  const base = (link || title || "news")
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return base || `item-${Date.now()}`;
}

async function fetchSingleFeed(feed) {
  try {
    const parsed = await parser.parseURL(feed.url);
    const items = (parsed.items || []).slice(0, 8).map((item) => {
      const link = item.link || item.guid || "";
      const summary = stripHtml(item.contentSnippet || item.description || item.content || "").slice(0, 260);
      const publishedAt = item.isoDate || item.pubDate || new Date().toISOString();
      return {
        id: makeSlug(link, item.title),
        title: stripHtml(item.title || ""),
        excerpt: summary,
        link,
        image: extractImage(item),
        category: feed.category,
        language: feed.language || "en",
        sourceId: feed.id,
        sourceLabel: feed.label,
        placement: feed.placement,
        isBreaking: feed.breaking,
        priority: feed.priority,
        publishedAt,
      };
    });
    return { feedId: feed.id, ok: true, count: items.length, items };
  } catch (err) {
    return {
      feedId: feed.id,
      ok: false,
      count: 0,
      error: err.message || "Failed to fetch feed",
      items: [],
    };
  }
}

async function refreshAllFeeds() {
  const results = await Promise.all(RSS_FEEDS.map(fetchSingleFeed));
  const seen = new Set();
  const deduped = [];

  for (const res of results) {
    for (const item of res.items) {
      if (!item.title) continue;
      const key = item.link || item.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(item);
    }
  }

  deduped.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  cache = {
    updatedAt: Date.now(),
    items: deduped,
    sources: results.map((r) => ({
      id: r.feedId,
      ok: r.ok,
      count: r.count,
      ...(r.error ? { error: r.error } : {}),
    })),
  };

  return cache;
}

async function getRssData({ force = false } = {}) {
  const isFresh = cache.items.length > 0 && Date.now() - cache.updatedAt < CACHE_TTL_MS;
  if (!force && isFresh) {
    return cache;
  }
  if (!inflight) {
    inflight = refreshAllFeeds().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

module.exports = { getRssData };

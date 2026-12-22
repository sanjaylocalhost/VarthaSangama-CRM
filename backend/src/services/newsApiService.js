const NEWSAPI_BASE = "https://newsapi.org/v2";
const CACHE_TTL_MS = Number(process.env.NEWSAPI_CACHE_TTL_MS) || 15 * 60 * 1000; // 15 min

// Configured NewsAPI.org feeds (fetched server-side with NEWSAPI_KEY)
const NEWSAPI_FEEDS = [
  {
    id: "india-top",
    path: "/top-headlines?country=in&pageSize=20",
    fallbackPath: "/everything?q=India&language=en&sortBy=publishedAt&pageSize=20",
    category: "desha",
    labelPrefix: "NewsAPI",
    placement: "hero",
  },
  {
    id: "tesla",
    path: "/everything?q=tesla&from=2026-11-22&sortBy=publishedAt&pageSize=12",
    category: "tantrajnana",
    labelPrefix: "Tesla",
    placement: "highlight",
  },
  {
    id: "apple",
    path: "/everything?q=apple&from=2026-12-21&to=2026-12-21&sortBy=popularity&pageSize=12",
    category: "tantrajnana",
    labelPrefix: "Apple",
    placement: "highlight",
  },
  {
    id: "us-business",
    path: "/top-headlines?country=us&category=business&pageSize=12",
    category: "business",
    labelPrefix: "US Business",
    placement: "highlight",
  },
  {
    id: "techcrunch",
    path: "/top-headlines?sources=techcrunch&pageSize=12",
    category: "tantrajnana",
    labelPrefix: "TechCrunch",
    placement: "highlight",
  },
  {
    id: "wsj",
    path: "/everything?domains=wsj.com&pageSize=12",
    category: "business",
    labelPrefix: "WSJ",
    placement: "category",
  },
];

let cache = {
  updatedAt: 0,
  items: [],
  ok: false,
  error: null,
  sources: [],
};

let inflight = null;

function makeSlug(url, title) {
  const base = String(url || title || "newsapi")
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return `na-${base || Date.now()}`;
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status === "error") {
      throw new Error(data.message || `NewsAPI HTTP ${res.status}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeArticles(articles = [], options = {}) {
  const category = options.category || "desha";
  const labelPrefix = options.labelPrefix || "NewsAPI";
  const placement = options.placement || "highlight";

  return articles
    .filter((a) => a && a.title && a.title !== "[Removed]" && a.url)
    .map((a, idx) => ({
      id: makeSlug(a.url, a.title),
      title: String(a.title).trim(),
      excerpt: String(a.description || a.content || "").replace(/\[\+\d+ chars\]$/, "").trim().slice(0, 260),
      link: a.url,
      image: a.urlToImage || "",
      category,
      language: "en",
      sourceId: `newsapi-${options.id || "general"}`,
      sourceLabel: (a.source && a.source.name) ? `${labelPrefix} · ${a.source.name}` : labelPrefix,
      placement: idx < 4 ? placement : "category",
      isBreaking: idx < 5 && placement === "hero",
      priority: 1,
      publishedAt: a.publishedAt || new Date().toISOString(),
    }));
}

async function fetchFeed(feed, apiKey) {
  const sep = feed.path.includes("?") ? "&" : "?";
  try {
    const data = await fetchJson(`${NEWSAPI_BASE}${feed.path}${sep}apiKey=${encodeURIComponent(apiKey)}`);
    let articles = Array.isArray(data.articles) ? data.articles : [];

    if (feed.fallbackPath && articles.length < 5) {
      const fbSep = feed.fallbackPath.includes("?") ? "&" : "?";
      const extra = await fetchJson(`${NEWSAPI_BASE}${feed.fallbackPath}${fbSep}apiKey=${encodeURIComponent(apiKey)}`);
      if (Array.isArray(extra.articles)) {
        articles = articles.concat(extra.articles);
      }
    }

    const items = normalizeArticles(articles, feed);
    return { id: feed.id, ok: true, count: items.length, items };
  } catch (err) {
    return { id: feed.id, ok: false, count: 0, error: err.message || "Failed", items: [] };
  }
}

async function refreshNewsApi() {
  const apiKey = (process.env.NEWSAPI_KEY || "").trim();
  if (!apiKey) {
    cache = { updatedAt: Date.now(), items: [], ok: false, error: "NEWSAPI_KEY not configured", sources: [] };
    return cache;
  }

  const results = await Promise.all(NEWSAPI_FEEDS.map((feed) => fetchFeed(feed, apiKey)));
  const seen = new Set();
  const normalized = [];

  for (const r of results) {
    for (const item of r.items) {
      if (seen.has(item.link)) continue;
      seen.add(item.link);
      normalized.push(item);
    }
  }

  normalized.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const anyOk = results.some((r) => r.ok);
  cache = {
    updatedAt: Date.now(),
    items: normalized,
    ok: anyOk,
    error: anyOk ? null : "All NewsAPI feeds failed",
    sources: results.map((r) => ({ id: r.id, ok: r.ok, count: r.count, ...(r.error ? { error: r.error } : {}) })),
  };

  return cache;
}

async function getNewsApiData({ force = false } = {}) {
  const isFresh = cache.items.length > 0 && Date.now() - cache.updatedAt < CACHE_TTL_MS;
  if (!force && isFresh) {
    return cache;
  }
  if (!inflight) {
    inflight = refreshNewsApi().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

async function searchNewsApi(query, { from = "", pageSize = 15 } = {}) {
  const apiKey = (process.env.NEWSAPI_KEY || "").trim();
  if (!apiKey) {
    return { ok: false, error: "NEWSAPI_KEY not configured", items: [] };
  }
  const q = String(query || "").trim();
  if (!q) {
    return { ok: false, error: "Query parameter 'q' is required", items: [] };
  }
  const params = new URLSearchParams({
    q,
    sortBy: "publishedAt",
    pageSize: String(Math.min(Math.max(Number(pageSize) || 15, 1), 30)),
    apiKey,
  });
  if (from) params.set("from", from);

  try {
    const data = await fetchJson(`${NEWSAPI_BASE}/everything?${params.toString()}`);
    const items = normalizeArticles(data.articles || [], {
      id: "search",
      category: "tantrajnana",
      labelPrefix: q,
      placement: "category",
    });
    return { ok: true, items };
  } catch (err) {
    return { ok: false, error: err.message || "NewsAPI search failed", items: [] };
  }
}

module.exports = { getNewsApiData, searchNewsApi };

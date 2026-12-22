const DEFAULT_ENDPOINT = "https://newsdata.io/api/2/news";
const CACHE_TTL_MS = Number(process.env.NEWSDATA_CACHE_TTL_MS) || 15 * 60 * 1000; // 15 min

let cache = {
  updatedAt: 0,
  items: [],
  ok: false,
  error: null,
};

let inflight = null;

function mapCategory(categories = []) {
  const list = Array.isArray(categories) ? categories.map((c) => String(c).toLowerCase()) : [];
  if (list.includes("sports")) return "kreede";
  if (list.includes("business")) return "business";
  if (list.includes("education")) return "education";
  if (list.includes("entertainment")) return "cinema";
  if (list.includes("technology") || list.includes("science")) return "tantrajnana";
  if (list.includes("health")) return "health";
  if (list.includes("politics")) return "rajakeeya";
  if (list.includes("world")) return "world";
  return "desha";
}

function mapLanguage(lang) {
  const code = String(lang || "").toLowerCase();
  if (code.startsWith("kn") || code === "kannada") return "kn";
  if (code.startsWith("hi") || code === "hindi") return "hi";
  if (code.startsWith("ta") || code === "tamil") return "ta";
  return "en";
}

function makeSlug(link, title) {
  const base = String(link || title || "newsdata")
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return `nd-${base || Date.now()}`;
}

function normalizeResults(results = []) {
  return results
    .filter((item) => item && item.title && item.link)
    .map((item) => {
      const cats = Array.isArray(item.category) ? item.category.map((c) => String(c).toLowerCase()) : [];
      const isBreaking = cats.includes("breaking") || cats.includes("top");
      return {
        id: makeSlug(item.link, item.title),
        title: String(item.title).trim(),
        excerpt: String(item.description || "").trim().slice(0, 260),
        link: item.link,
        image: item.image_url || "",
        category: mapCategory(cats),
        language: mapLanguage(item.language),
        sourceId: "newsdata",
        sourceLabel: item.source_name || item.source_id || "NewsData",
        placement: isBreaking ? "breaking" : "highlight",
        isBreaking,
        priority: 1,
        publishedAt: item.pubDate || new Date().toISOString(),
      };
    });
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status === "error") {
      const msg = (data.results && data.results.message) || data.message || `NewsData HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function refreshNewsData() {
  const apiKey = (process.env.NEWSDATA_API_KEY || "").trim();
  if (!apiKey) {
    cache = { updatedAt: Date.now(), items: [], ok: false, error: "NEWSDATA_API_KEY not configured" };
    return cache;
  }

  const endpoint = (process.env.NEWSDATA_ENDPOINT || DEFAULT_ENDPOINT).trim();
  const params = new URLSearchParams({
    apikey: apiKey,
    country: process.env.NEWSDATA_COUNTRY || "in",
    language: process.env.NEWSDATA_LANGUAGES || "kn,en,hi",
    category: process.env.NEWSDATA_CATEGORIES || "breaking,business,domestic,education,sports",
    size: String(Math.min(Math.max(Number(process.env.NEWSDATA_SIZE) || 10, 1), 10)),
  });

  try {
    const data = await fetchJson(`${endpoint}?${params.toString()}`);
    const seen = new Set();
    const items = normalizeResults(data.results || []).filter((item) => {
      if (seen.has(item.link)) return false;
      seen.add(item.link);
      return true;
    });

    cache = {
      updatedAt: Date.now(),
      items,
      ok: true,
      error: null,
    };
  } catch (err) {
    cache = {
      ...cache,
      updatedAt: cache.items.length ? cache.updatedAt : Date.now(),
      ok: false,
      error: err.message || "Failed to fetch NewsData.io",
    };
  }

  return cache;
}

async function getNewsData({ force = false } = {}) {
  const isFresh = cache.items.length > 0 && Date.now() - cache.updatedAt < CACHE_TTL_MS;
  if (!force && isFresh) {
    return cache;
  }
  if (!inflight) {
    inflight = refreshNewsData().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

module.exports = { getNewsData };

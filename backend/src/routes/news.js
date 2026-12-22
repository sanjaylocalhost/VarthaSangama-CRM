const express = require("express");
const { RSS_FEEDS } = require("../config/rssFeeds");
const { getRssData } = require("../services/rssService");
const { getNewsApiData, searchNewsApi } = require("../services/newsApiService");
const { getNewsData } = require("../services/newsDataService");
const Post = require("../models/Post");

const router = express.Router();

async function getPublishedAdminPosts() {
  try {
    const docs = await Post.find({ status: "published" })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(30)
      .lean();
    return docs.map((p) => ({
      id: `post-${p._id}`,
      title: p.title,
      excerpt: p.excerpt || "",
      link: `/live`,
      image: p.image || "",
      category: p.category || "karnataka",
      language: p.language || "kn",
      sourceId: "admin-crm",
      sourceLabel: "ವಾರ್ತಾ ಸಂಗಮ",
      placement: p.isFeatured ? "hero" : p.isBreaking ? "breaking" : "highlight",
      isBreaking: Boolean(p.isBreaking),
      priority: 0,
      publishedAt: (p.publishedAt || p.createdAt || new Date()).toISOString(),
    }));
  } catch {
    return [];
  }
}

function mergeAndDedupe(primary = [], secondary = []) {
  const seen = new Set();
  const merged = [];
  for (const item of [...primary, ...secondary]) {
    if (!item || !item.title) continue;
    const key = item.link || item.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  merged.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return merged;
}

// GET /api/news?category=...&language=en|ta&placement=...&limit=40&refresh=false
router.get("/", async (req, res, next) => {
  try {
    const category = String(req.query.category || "").trim().toLowerCase();
    const language = String(req.query.language || "").trim().toLowerCase();
    const placement = String(req.query.placement || "").trim().toLowerCase();
    const limit = Math.min(Math.max(Number(req.query.limit) || 40, 1), 250);
    const force = req.query.refresh === "true";

    const [rssData, newsApiData, newsDataIo, adminPosts] = await Promise.all([
      getRssData({ force }),
      getNewsApiData({ force }),
      getNewsData({ force }),
      getPublishedAdminPosts(),
    ]);

    let items = mergeAndDedupe(
      [...adminPosts, ...newsDataIo.items],
      mergeAndDedupe(newsApiData.items, rssData.items)
    );

    if (category) {
      items = items.filter((item) => item.category === category);
    }
    if (language) {
      items = items.filter((item) => item.language === language);
    }
    if (placement) {
      items = items.filter((item) => item.placement === placement);
    }

    return res.json({
      updatedAt: new Date(Math.max(rssData.updatedAt || 0, newsApiData.updatedAt || 0)).toISOString(),
      total: items.length,
      items: items.slice(0, limit),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/news/latest?limit=20 (NewsAPI.org latest headlines)
router.get("/latest", async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const force = req.query.refresh === "true";
    const data = await getNewsApiData({ force });

    return res.json({
      updatedAt: new Date(data.updatedAt || Date.now()).toISOString(),
      ok: data.ok,
      ...(data.error ? { error: data.error } : {}),
      total: data.items.length,
      items: data.items.slice(0, limit),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/news/breaking?limit=10
router.get("/breaking", async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 25);
    const [rssData, newsApiData, newsDataIo, adminPosts] = await Promise.all([
      getRssData(),
      getNewsApiData(),
      getNewsData(),
      getPublishedAdminPosts(),
    ]);
    const items = mergeAndDedupe(
      [...adminPosts, ...newsDataIo.items],
      mergeAndDedupe(newsApiData.items, rssData.items)
    )
      .filter((item) => item.isBreaking)
      .slice(0, limit);

    return res.json({
      updatedAt: new Date(Math.max(rssData.updatedAt || 0, newsApiData.updatedAt || 0)).toISOString(),
      total: items.length,
      items,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/news/highlights?limit=6
router.get("/highlights", async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 20);
    const [rssData, newsApiData, newsDataIo, adminPosts] = await Promise.all([
      getRssData(),
      getNewsApiData(),
      getNewsData(),
      getPublishedAdminPosts(),
    ]);
    const items = mergeAndDedupe(
      [...adminPosts, ...newsDataIo.items],
      mergeAndDedupe(newsApiData.items, rssData.items)
    )
      .filter((item) => item.placement === "hero" || item.placement === "highlight")
      .slice(0, limit);

    return res.json({
      updatedAt: new Date(Math.max(rssData.updatedAt || 0, newsApiData.updatedAt || 0)).toISOString(),
      total: items.length,
      items,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/news/search?q=tesla&from=2026-11-22
router.get("/search", async (req, res, next) => {
  try {
    const q = String(req.query.q || "tesla").trim();
    const from = String(req.query.from || "").trim();
    const result = await searchNewsApi(q, { from });
    return res.json({
      query: q,
      ok: result.ok,
      ...(result.error ? { error: result.error } : {}),
      total: result.items.length,
      items: result.items,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/news/sources
router.get("/sources", async (_req, res, next) => {
  try {
    const [rssData, newsApiData, newsDataIo] = await Promise.all([
      getRssData(),
      getNewsApiData(),
      getNewsData(),
    ]);
    return res.json({
      updatedAt: new Date(
        Math.max(rssData.updatedAt || 0, newsApiData.updatedAt || 0, newsDataIo.updatedAt || 0)
      ).toISOString(),
      newsData: {
        ok: newsDataIo.ok,
        count: newsDataIo.items.length,
        ...(newsDataIo.error ? { error: newsDataIo.error } : {}),
      },
      newsApi: {
        ok: newsApiData.ok,
        count: newsApiData.items.length,
        ...(newsApiData.error ? { error: newsApiData.error } : {}),
      },
      feeds: RSS_FEEDS,
      status: rssData.sources,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

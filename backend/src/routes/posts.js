const express = require("express");
const Post = require("../models/Post");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

function makeSlug(input) {
  const base = String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
  return base || `news-${Date.now()}`;
}

async function ensureUniqueSlug(desiredSlug, excludeId = null) {
  let slug = makeSlug(desiredSlug);
  let counter = 1;
  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Post.exists(query);
    if (!exists) return slug;
    slug = `${makeSlug(desiredSlug)}-${counter++}`;
  }
}

// Public: GET /api/posts?category=&breaking=true&featured=true&limit=30
router.get("/", async (req, res, next) => {
  try {
    const filter = { status: "published" };
    if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
    if (req.query.breaking === "true") filter.isBreaking = true;
    if (req.query.featured === "true") filter.isFeatured = true;
    if (req.query.language) filter.language = String(req.query.language).trim().toLowerCase();

    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const items = await Post.find(filter).sort({ publishedAt: -1, createdAt: -1 }).limit(limit);
    return res.json({ total: items.length, items });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: GET /api/posts/admin/all?search=&category=&status=&breaking=
router.get("/admin/all", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
    if (req.query.status) filter.status = String(req.query.status).trim().toLowerCase();
    if (req.query.breaking === "true") filter.isBreaking = true;
    if (req.query.featured === "true") filter.isFeatured = true;
    if (req.query.search) {
      const rx = new RegExp(String(req.query.search).trim(), "i");
      filter.$or = [{ title: rx }, { excerpt: rx }, { author: rx }];
    }

    const items = await Post.find(filter).sort({ createdAt: -1 }).limit(200);
    const [total, published, drafts, breaking] = await Promise.all([
      Post.countDocuments(),
      Post.countDocuments({ status: "published" }),
      Post.countDocuments({ status: "draft" }),
      Post.countDocuments({ isBreaking: true }),
    ]);

    return res.json({
      stats: { total, published, drafts, breaking },
      items,
    });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: POST /api/posts
router.post("/", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    if (!title) {
      return res.status(400).json({ message: "Title is required." });
    }

    const slug = await ensureUniqueSlug(req.body?.slug || title);
    const post = await Post.create({
      title,
      slug,
      excerpt: String(req.body?.excerpt || "").trim(),
      content: String(req.body?.content || ""),
      image: String(req.body?.image || "").trim(),
      category: String(req.body?.category || "karnataka").trim().toLowerCase(),
      language: ["kn", "en", "ta"].includes(req.body?.language) ? req.body.language : "kn",
      author: String(req.body?.author || req.user?.name || "ಸುದ್ದಿ ವಿಭಾಗ").trim(),
      status: req.body?.status === "draft" ? "draft" : "published",
      isBreaking: Boolean(req.body?.isBreaking),
      isFeatured: Boolean(req.body?.isFeatured),
      publishedAt: req.body?.publishedAt ? new Date(req.body.publishedAt) : new Date(),
      createdBy: req.user._id,
    });

    return res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: PUT /api/posts/:id
router.put("/:id", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ message: "Title cannot be empty." });
      post.title = title;
    }
    if (req.body.slug !== undefined) {
      post.slug = await ensureUniqueSlug(req.body.slug || post.title, post._id);
    }
    if (req.body.excerpt !== undefined) post.excerpt = String(req.body.excerpt).trim();
    if (req.body.content !== undefined) post.content = String(req.body.content);
    if (req.body.image !== undefined) post.image = String(req.body.image).trim();
    if (req.body.category !== undefined) post.category = String(req.body.category).trim().toLowerCase();
    if (req.body.language !== undefined && ["kn", "en", "ta"].includes(req.body.language)) {
      post.language = req.body.language;
    }
    if (req.body.author !== undefined) post.author = String(req.body.author).trim();
    if (req.body.status === "draft" || req.body.status === "published") post.status = req.body.status;
    if (req.body.isBreaking !== undefined) post.isBreaking = Boolean(req.body.isBreaking);
    if (req.body.isFeatured !== undefined) post.isFeatured = Boolean(req.body.isFeatured);
    if (req.body.publishedAt) post.publishedAt = new Date(req.body.publishedAt);

    await post.save();
    return res.json({ post });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: DELETE /api/posts/:id
router.delete("/:id", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const deleted = await Post.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Post not found." });
    }
    return res.json({ message: "Post deleted.", id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

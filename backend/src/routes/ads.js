const express = require("express");
const Ad = require("../models/Ad");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

function isSafeHttpUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

// Public: GET /api/ads?placement=sidebar|top-banner|in-feed
router.get("/", async (req, res, next) => {
  try {
    const now = new Date();
    const filter = {
      status: "active",
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    };
    if (req.query.placement) {
      filter.placement = String(req.query.placement).trim().toLowerCase();
    }
    const items = await Ad.find(filter).sort({ createdAt: -1 }).limit(20).lean();
    return res.json({ total: items.length, items });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: GET /api/ads/admin/all
router.get("/admin/all", protect, authorize("admin", "editor"), async (_req, res, next) => {
  try {
    const items = await Ad.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ total: items.length, items });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: POST /api/ads
router.post("/", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    const imageUrl = String(req.body?.imageUrl || "").trim();
    const targetUrl = String(req.body?.targetUrl || "").trim();
    const placement = ["top-banner", "sidebar", "in-feed"].includes(req.body?.placement)
      ? req.body.placement
      : "sidebar";

    if (!title) return res.status(400).json({ message: "Ad title is required." });
    if (!imageUrl || !isSafeHttpUrl(imageUrl)) {
      return res.status(400).json({ message: "A valid http(s) image URL is required." });
    }
    if (!isSafeHttpUrl(targetUrl)) {
      return res.status(400).json({ message: "Target URL must start with http:// or https://." });
    }

    const ad = await Ad.create({
      title,
      imageUrl,
      targetUrl,
      placement,
      status: req.body?.status === "paused" ? "paused" : "active",
      expiresAt: req.body?.expiresAt ? new Date(req.body.expiresAt) : null,
      createdBy: req.user._id,
    });

    return res.status(201).json({ ad });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: PUT /api/ads/:id
router.put("/:id", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const ad = await Ad.findById(req.params.id);
    if (!ad) return res.status(404).json({ message: "Ad not found." });

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ message: "Ad title cannot be empty." });
      ad.title = title;
    }
    if (req.body.imageUrl !== undefined) {
      const imageUrl = String(req.body.imageUrl).trim();
      if (!imageUrl || !isSafeHttpUrl(imageUrl)) {
        return res.status(400).json({ message: "Invalid image URL." });
      }
      ad.imageUrl = imageUrl;
    }
    if (req.body.targetUrl !== undefined) {
      const targetUrl = String(req.body.targetUrl).trim();
      if (!isSafeHttpUrl(targetUrl)) {
        return res.status(400).json({ message: "Invalid target URL." });
      }
      ad.targetUrl = targetUrl;
    }
    if (["top-banner", "sidebar", "in-feed"].includes(req.body.placement)) {
      ad.placement = req.body.placement;
    }
    if (req.body.status === "active" || req.body.status === "paused") {
      ad.status = req.body.status;
    }
    if (req.body.expiresAt !== undefined) {
      ad.expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : null;
    }

    await ad.save();
    return res.json({ ad });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: DELETE /api/ads/:id
router.delete("/:id", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const deleted = await Ad.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Ad not found." });
    return res.json({ message: "Ad deleted.", id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

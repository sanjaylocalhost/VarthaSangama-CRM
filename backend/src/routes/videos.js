const express = require("express");
const Video = require("../models/Video");
const { protect, authorize } = require("../middleware/auth");
const { extractYouTubeId } = require("../utils/security");

const router = express.Router();

// Public: GET /api/videos?category=&limit=20
router.get("/", async (req, res, next) => {
  try {
    const filter = { status: "published" };
    if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 60);
    const items = await Video.find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(limit)
      .lean();
    return res.json({ total: items.length, items });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: GET /api/videos/admin/all
router.get("/admin/all", protect, authorize("admin", "editor"), async (_req, res, next) => {
  try {
    const items = await Video.find().sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ total: items.length, items });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: POST /api/videos
router.post("/", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    const youtubeUrl = String(req.body?.youtubeUrl || "").trim();
    const youtubeId = extractYouTubeId(youtubeUrl);

    if (!title) {
      return res.status(400).json({ message: "Video title is required." });
    }
    if (!youtubeId) {
      return res.status(400).json({ message: "Please paste a valid YouTube link." });
    }

    const video = await Video.create({
      title,
      youtubeUrl,
      youtubeId,
      thumbnail: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      category: String(req.body?.category || "karnataka").trim().toLowerCase(),
      description: String(req.body?.description || "").trim(),
      status: req.body?.status === "draft" ? "draft" : "published",
      publishedAt: new Date(),
      createdBy: req.user._id,
    });

    return res.status(201).json({ video });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: PUT /api/videos/:id
router.put("/:id", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found." });

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ message: "Title cannot be empty." });
      video.title = title;
    }
    if (req.body.youtubeUrl !== undefined) {
      const youtubeId = extractYouTubeId(req.body.youtubeUrl);
      if (!youtubeId) return res.status(400).json({ message: "Invalid YouTube link." });
      video.youtubeUrl = String(req.body.youtubeUrl).trim();
      video.youtubeId = youtubeId;
      video.thumbnail = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
    }
    if (req.body.category !== undefined) {
      video.category = String(req.body.category).trim().toLowerCase();
    }
    if (req.body.description !== undefined) {
      video.description = String(req.body.description).trim();
    }
    if (req.body.status === "draft" || req.body.status === "published") {
      video.status = req.body.status;
    }

    await video.save();
    return res.json({ video });
  } catch (err) {
    next(err);
  }
});

// Admin/Editor: DELETE /api/videos/:id
router.delete("/:id", protect, authorize("admin", "editor"), async (req, res, next) => {
  try {
    const deleted = await Video.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Video not found." });
    return res.json({ message: "Video deleted.", id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

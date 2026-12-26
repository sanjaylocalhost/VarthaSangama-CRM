const mongoose = require("mongoose");

const adSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Ad title is required"],
      trim: true,
      maxlength: 140,
    },
    imageUrl: {
      type: String,
      required: [true, "Ad image URL is required"],
      trim: true,
    },
    targetUrl: {
      type: String,
      default: "",
      trim: true,
    },
    placement: {
      type: String,
      enum: ["top-banner", "sidebar", "in-feed"],
      default: "sidebar",
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ad", adSchema);

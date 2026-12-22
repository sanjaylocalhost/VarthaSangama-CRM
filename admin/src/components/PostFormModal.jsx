import { useEffect, useState } from "react";
import { CATEGORIES } from "../constants/categories";
import { api } from "../lib/api";

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export default function PostFormModal({
  open,
  onClose,
  onSaved,
  initialPost = null,
  defaultBreaking = false,
  defaultFeatured = false,
}) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("karnataka");
  const [language, setLanguage] = useState("kn");
  const [author, setAuthor] = useState("ಸುದ್ದಿ ವಿಭಾಗ");
  const [image, setImage] = useState("");
  const [status, setStatus] = useState("published");
  const [isBreaking, setIsBreaking] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialPost) {
      setTitle(initialPost.title || "");
      setSlug(initialPost.slug || "");
      setSlugEdited(true);
      setExcerpt(initialPost.excerpt || "");
      setContent(initialPost.content || "");
      setCategory(initialPost.category || "karnataka");
      setLanguage(initialPost.language || "kn");
      setAuthor(initialPost.author || "ಸುದ್ದಿ ವಿಭಾಗ");
      setImage(initialPost.image || "");
      setStatus(initialPost.status || "published");
      setIsBreaking(Boolean(initialPost.isBreaking));
      setIsFeatured(Boolean(initialPost.isFeatured));
    } else {
      setTitle("");
      setSlug("");
      setSlugEdited(false);
      setExcerpt("");
      setContent("");
      setCategory("karnataka");
      setLanguage("kn");
      setAuthor("ಸುದ್ದಿ ವಿಭಾಗ");
      setImage("");
      setStatus("published");
      setIsBreaking(defaultBreaking);
      setIsFeatured(defaultFeatured);
    }
  }, [open, initialPost, defaultBreaking, defaultFeatured]);

  if (!open) return null;

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const res = await api.uploadImage(file);
      setImage(res.url);
    } catch (err) {
      setError(err.message || "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Please enter a headline / title.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        excerpt: excerpt.trim(),
        content,
        category,
        language,
        author: author.trim() || "ಸುದ್ದಿ ವಿಭಾಗ",
        image: image.trim(),
        status,
        isBreaking,
        isFeatured,
      };

      if (initialPost?._id) {
        await api.updatePost(initialPost._id, payload);
      } else {
        await api.createPost(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save post.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4 sm:py-8">
      <div className="w-full max-w-2xl bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#111827] dark:text-white">
              {initialPost ? "Edit News Post" : defaultBreaking ? "Upload Breaking News" : "Upload Latest News"}
            </h2>
            <p className="text-xs text-[#4B5563] dark:text-slate-400">
              Published posts appear automatically on the website breaking ticker &amp; /live feed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-lg flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Headline / Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugEdited) setSlug(slugify(e.target.value));
              }}
              placeholder="ಬ್ರೇಕಿಂಗ್: ಇಂದಿನ ಪ್ರಮುಖ ಸುದ್ದಿ..."
              className="w-full min-h-[42px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">URL Slug (optional)</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value);
                }}
                placeholder="auto-generated-from-title"
                className="w-full min-h-[42px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Short Summary / Excerpt</label>
            <textarea
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="ಸುದ್ದಿಯ ಸಂಕ್ಷಿಪ್ತ ವಿವರ..."
              className="w-full rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Full Article Content</label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="ಪೂರ್ಣ ಸುದ್ದಿಯ ವಿವರವನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ..."
              className="w-full rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          {/* Image Upload or URL */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Featured Image (Upload or paste URL)</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://... or upload below"
                className="flex-1 min-h-[42px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <label className="min-h-[42px] px-4 rounded-xl border border-brand text-brand hover:bg-brand hover:text-white text-sm font-semibold inline-flex items-center justify-center cursor-pointer transition shrink-0">
                {uploading ? "Uploading..." : "Upload Image"}
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" disabled={uploading} />
              </label>
            </div>
            {image && (
              <img
                src={image}
                alt="Preview"
                className="mt-2 h-36 w-full object-cover rounded-xl border border-gray-200 dark:border-slate-700"
              />
            )}
          </div>

          {/* Placement & Status Flags */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-gray-100 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isBreaking}
                onChange={(e) => setIsBreaking(e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
              <span>Breaking News</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
              <span>Latest Highlight / Featured</span>
            </label>

            <div className="ml-auto flex items-center gap-2 text-sm">
              <span className="font-medium">Status:</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="min-h-[36px] rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 text-sm"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-gray-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl border border-gray-300 dark:border-slate-600 text-sm font-medium hover:bg-gray-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="min-h-[42px] px-6 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-60 text-white text-sm font-semibold transition"
            >
              {saving ? "Saving..." : initialPost ? "Update Post" : "Publish News"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

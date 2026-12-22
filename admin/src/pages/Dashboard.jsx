import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../hooks/useTheme";
import { api } from "../lib/api";
import { CATEGORIES, getCategoryLabel } from "../constants/categories";
import PostFormModal from "../components/PostFormModal";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "breaking", label: "Breaking News" },
  { id: "latest", label: "Latest / All News" },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [apiStatus, setApiStatus] = useState("checking");
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ total: 0, published: 0, drafts: 0, breaking: 0 });
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [defaultBreaking, setDefaultBreaking] = useState(false);
  const [defaultFeatured, setDefaultFeatured] = useState(false);

  function showToast(message) {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  }

  useEffect(() => {
    let active = true;
    api
      .health()
      .then(() => active && setApiStatus("online"))
      .catch(() => active && setApiStatus("offline"));
    return () => {
      active = false;
    };
  }, []);

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    setError("");
    try {
      const data = await api.getAdminPosts({
        search: search.trim() || undefined,
        category: categoryFilter || undefined,
        status: statusFilter || undefined,
        breaking: activeTab === "breaking",
      });
      setPosts(Array.isArray(data.items) ? data.items : []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(err.message || "Failed to load posts.");
    } finally {
      setLoadingPosts(false);
    }
  }, [search, categoryFilter, statusFilter, activeTab]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  function openNewPost({ breaking = false, featured = false } = {}) {
    setEditingPost(null);
    setDefaultBreaking(breaking);
    setDefaultFeatured(featured);
    setModalOpen(true);
  }

  function openEditPost(post) {
    setEditingPost(post);
    setDefaultBreaking(false);
    setDefaultFeatured(false);
    setModalOpen(true);
  }

  async function handleDelete(post) {
    const ok = window.confirm(`Delete "${post.title}"?`);
    if (!ok) return;
    try {
      await api.deletePost(post._id);
      showToast("Post deleted.");
      loadPosts();
    } catch (err) {
      showToast(err.message || "Delete failed.");
    }
  }

  async function toggleFlag(post, field) {
    try {
      await api.updatePost(post._id, { [field]: !post[field] });
      showToast("Updated successfully.");
      loadPosts();
    } catch (err) {
      showToast(err.message || "Update failed.");
    }
  }

  async function toggleStatus(post) {
    const next = post.status === "published" ? "draft" : "published";
    try {
      await api.updatePost(post._id, { status: next });
      showToast(`Moved to ${next}.`);
      loadPosts();
    } catch (err) {
      showToast(err.message || "Status update failed.");
    }
  }

  const statCards = [
    { label: "Total Posts", value: stats.total, color: "text-[#111827] dark:text-white" },
    { label: "Breaking News", value: stats.breaking, color: "text-brand" },
    { label: "Published", value: stats.published, color: "text-emerald-600 dark:text-emerald-400" },
    { label: "Drafts", value: stats.drafts, color: "text-amber-600 dark:text-amber-400" },
  ];

  return (
    <div className="min-h-screen flex bg-[#F9FAFB] dark:bg-[#0F172A]">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white dark:bg-[#1E293B] border-r border-gray-200 dark:border-slate-700 flex flex-col transform transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-5 border-b border-gray-200 dark:border-slate-700 flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-brand text-white font-bold flex items-center justify-center">
            ವ
          </span>
          <div className="min-w-0">
            <p className="font-bold text-sm truncate text-[#111827] dark:text-white">ವಾರ್ತಾ ಸಂಗಮ</p>
            <p className="text-[11px] text-[#4B5563] dark:text-slate-400">Newsroom CRM</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-brand text-white"
                    : "text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800"
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-gray-100 dark:border-slate-800 space-y-2">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Quick Upload
            </p>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                openNewPost({ breaking: true, featured: true });
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-red-50 dark:bg-red-950/40 text-brand hover:bg-red-100 dark:hover:bg-red-950/70 transition"
            >
              + Upload Breaking News
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                openNewPost({ breaking: false, featured: true });
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 dark:bg-slate-800 text-[#111827] dark:text-slate-100 hover:bg-gray-200 dark:hover:bg-slate-700 transition"
            >
              + Upload Latest News
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-slate-400">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                apiStatus === "online"
                  ? "bg-emerald-500"
                  : apiStatus === "offline"
                    ? "bg-red-500"
                    : "bg-amber-400"
              }`}
            />
            API {apiStatus === "online" ? "Connected" : apiStatus === "offline" ? "Offline" : "Checking..."}
          </div>
          <div className="text-xs">
            <p className="font-semibold text-[#111827] dark:text-white truncate">{user?.name}</p>
            <p className="text-[#4B5563] dark:text-slate-400 truncate capitalize">{user?.role}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full min-h-[38px] rounded-xl text-sm font-semibold border border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="h-16 px-4 sm:px-6 border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl border border-gray-200 dark:border-slate-700 flex items-center justify-center"
            >
              ☰
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-[#111827] dark:text-white">
              {activeTab === "dashboard"
                ? "Dashboard"
                : activeTab === "breaking"
                  ? "Breaking News"
                  : "Latest / All News"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggle}
              className="min-h-[38px] px-3 rounded-xl text-xs font-semibold border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800"
            >
              {dark ? "Light" : "Dark"}
            </button>
            <button
              type="button"
              onClick={() => openNewPost({ breaking: activeTab === "breaking", featured: true })}
              className="min-h-[38px] px-4 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-semibold transition"
            >
              + Add News
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {toast && (
            <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#111827] text-white px-4 py-2.5 text-sm shadow-lg">
              {toast}
            </div>
          )}

          {/* Stats Cards */}
          {activeTab === "dashboard" && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {statCards.map((card) => (
                <div
                  key={card.label}
                  className="bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-slate-700 rounded-xl p-5 shadow-sm"
                >
                  <p className="text-xs uppercase tracking-wider text-[#4B5563] dark:text-slate-400">
                    {card.label}
                  </p>
                  <p className={`mt-2 text-3xl font-bold ${card.color}`}>{card.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Filters */}
          <div className="bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-slate-700 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search headline or author..."
              className="flex-1 min-h-[40px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm"
            >
              <option value="">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Posts Table */}
          <div className="bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F9FAFB] dark:bg-slate-900 text-xs uppercase tracking-wider text-[#4B5563] dark:text-slate-400 border-b border-gray-200 dark:border-slate-700">
                  <tr>
                    <th className="py-3 px-4">Article</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Flags</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {loadingPosts ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#4B5563] dark:text-slate-400">
                        Loading news posts...
                      </td>
                    </tr>
                  ) : posts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#4B5563] dark:text-slate-400">
                        No posts yet. Click <strong>+ Add News</strong> to upload your first breaking or latest news!
                      </td>
                    </tr>
                  ) : (
                    posts.map((post) => (
                      <tr key={post._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 max-w-md">
                            {post.image ? (
                              <img
                                src={post.image}
                                alt=""
                                className="w-14 h-10 rounded-lg object-cover shrink-0 bg-gray-100 dark:bg-slate-800"
                              />
                            ) : (
                              <div className="w-14 h-10 rounded-lg bg-gray-100 dark:bg-slate-800 shrink-0 flex items-center justify-center text-[10px] text-gray-400">
                                No img
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-[#111827] dark:text-white line-clamp-1">
                                {post.title}
                              </p>
                              <p className="text-xs text-[#4B5563] dark:text-slate-400">
                                {post.author} · {new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                          {getCategoryLabel(post.category)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleFlag(post, "isBreaking")}
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                post.isBreaking
                                  ? "bg-brand text-white"
                                  : "bg-gray-100 dark:bg-slate-800 text-gray-500"
                              }`}
                            >
                              Breaking
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFlag(post, "isFeatured")}
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                post.isFeatured
                                  ? "bg-accent text-ink"
                                  : "bg-gray-100 dark:bg-slate-800 text-gray-500"
                              }`}
                            >
                              Latest
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleStatus(post)}
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              post.status === "published"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {post.status}
                          </button>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditPost(post)}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(post)}
                            className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <PostFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          showToast(editingPost ? "Post updated." : "News uploaded successfully!");
          loadPosts();
        }}
        initialPost={editingPost}
        defaultBreaking={defaultBreaking}
        defaultFeatured={defaultFeatured}
      />
    </div>
  );
}

const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");
const TOKEN_KEY = "kn_crm_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed. Please try again.");
  }

  return data;
}

export const api = {
  health: () => request("/health"),
  login: (email, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request("/auth/me"),

  // Posts CRUD
  getAdminPosts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.category) qs.set("category", params.category);
    if (params.status) qs.set("status", params.status);
    if (params.breaking) qs.set("breaking", "true");
    const query = qs.toString();
    return request(`/posts/admin/all${query ? `?${query}` : ""}`);
  },
  createPost: (payload) =>
    request("/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updatePost: (id, payload) =>
    request(`/posts/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deletePost: (id) =>
    request(`/posts/${id}`, {
      method: "DELETE",
    }),

  // Image Upload
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return request("/upload", {
      method: "POST",
      body: formData,
    });
  },
};

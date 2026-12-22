import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../hooks/useTheme";

export default function Login() {
  const { login } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#F9FAFB] dark:bg-[#0F172A]">
      <div className="w-full max-w-md">
        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={toggle}
            aria-label="Toggle color theme"
            className="min-h-[40px] px-3 rounded-xl text-sm font-medium border border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            {dark ? "Light Mode" : "Dark Mode"}
          </button>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm p-8">
          <div className="mb-6">
            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-brand text-white">
              CRM Admin
            </span>
            <h1 className="mt-3 text-2xl font-bold text-[#111827] dark:text-white">
              Sign in to Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-400">
              ವಾರ್ತಾ ಸಂಗಮ — Newsroom &amp; Backend Login
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-1.5"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kannadanews.local"
                className="w-full min-h-[44px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand"
                required
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-60 text-white text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-gray-500 dark:text-slate-400">
          Basic CRM authentication scaffold. Ready to expand with Posts, Categories, Videos &amp; Messages.
        </p>
      </div>
    </div>
  );
}

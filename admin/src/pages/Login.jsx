import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../hooks/useTheme";

export default function Login() {
  const { login, verifyTwoFactor } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Two-step verification state
  const [step, setStep] = useState("credentials"); // "credentials" | "2fa" | "2fa-setup"
  const [preAuthToken, setPreAuthToken] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [otpauthUri, setOtpauthUri] = useState("");

  async function handleCredentialsSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(email.trim(), password);
      if (res.requiresTwoFactorSetup) {
        setPreAuthToken(res.preAuthToken);
        setSetupSecret(res.secret || "");
        setOtpauthUri(res.otpauthUri || "");
        setStep("2fa-setup");
      } else if (res.requiresTwoFactor) {
        setPreAuthToken(res.preAuthToken);
        setStep("2fa");
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTwoFactorSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanCode = totpCode.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setSubmitting(true);
    try {
      await verifyTwoFactor(preAuthToken, cleanCode);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Invalid verification code.");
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
            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-[#0B3B6B] text-white">
              Protected CRM
            </span>
            <h1 className="mt-3 text-2xl font-bold text-[#111827] dark:text-white">
              {step === "credentials"
                ? "Sign in to Dashboard"
                : step === "2fa-setup"
                  ? "Set up Two-Step Login"
                  : "Two-Step Verification"}
            </h1>
            <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-400">
              ವಾರ್ತಾ ಸಂಗಮ — Newsroom Administration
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

          {step === "credentials" ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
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
                  placeholder="admin@example.com"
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
                  placeholder="••••••••••••"
                  className="w-full min-h-[44px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-60 text-white text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand"
              >
                {submitting ? "Verifying..." : "Continue"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleTwoFactorSubmit} className="space-y-4">
              {step === "2fa-setup" && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                  <p className="font-semibold">
                    Add this key to Google Authenticator, Authy, or Microsoft Authenticator:
                  </p>
                  <code className="block break-all font-mono text-sm font-bold bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-800">
                    {setupSecret}
                  </code>
                  {otpauthUri && (
                    <a
                      href={otpauthUri}
                      className="inline-block underline font-semibold text-[#0B3B6B] dark:text-amber-300"
                    >
                      Open in authenticator app
                    </a>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="totp"
                  className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-1.5"
                >
                  6-digit verification code
                </label>
                <input
                  id="totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="w-full min-h-[44px] rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 text-center text-lg font-mono tracking-[0.4em] text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-60 text-white text-sm font-semibold transition"
              >
                {submitting ? "Checking code..." : "Verify & Sign in"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("credentials");
                  setTotpCode("");
                  setPreAuthToken("");
                  setError("");
                }}
                className="w-full text-xs font-medium text-[#4B5563] dark:text-slate-400 hover:underline"
              >
                ← Back to password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

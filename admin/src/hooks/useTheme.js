import { useEffect, useState } from "react";

export function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = localStorage.getItem("kn_crm_theme");
    if (saved) return saved === "dark";
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      localStorage.setItem("kn_crm_theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("kn_crm_theme", "light");
    }
  }, [dark]);

  return { dark, toggle: () => setDark((prev) => !prev) };
}

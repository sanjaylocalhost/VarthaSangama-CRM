/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#D32F2F",
          dark: "#B71C1C",
        },
        ink: "#111827",
        accent: "#FACC15",
      },
      fontFamily: {
        sans: ['"Noto Sans Kannada"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

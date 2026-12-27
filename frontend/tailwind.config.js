/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0f172a",
          dark: "#0b1220",
        },
        paper: {
          DEFAULT: "#ffffff",
          dark: "#111a2b",
        },
        accent: {
          DEFAULT: "#0d9488",
          dark: "#14b8a6",
        },
        primary: {
          DEFAULT: "#6366f1",
          dark: "#818cf8",
        },
        danger: {
          DEFAULT: "#e11d48",
          dark: "#fb7185",
        },
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 23, 42, 0.04), 0 10px 30px -12px rgba(15, 23, 42, 0.14)",
        lift: "0 2px 4px rgba(15, 23, 42, 0.05), 0 22px 44px -18px rgba(13, 148, 136, 0.35)",
        glow: "0 0 0 1px rgba(20, 184, 166, 0.25), 0 18px 50px -12px rgba(20, 184, 166, 0.45)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-12px) rotate(2deg)" },
        },
        drift: {
          "0%, 100%": { transform: "translateX(0px)" },
          "50%": { transform: "translateX(10px)" },
        },
        dash: {
          to: { strokeDashoffset: "-24" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.06)" },
        },
        spinSlow: {
          to: { transform: "rotate(360deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        drawLine: {
          from: { strokeDashoffset: "600" },
          to: { strokeDashoffset: "0" },
        },
      },
      animation: {
        float: "float 5s ease-in-out infinite",
        "float-slow": "floatSlow 7s ease-in-out infinite",
        drift: "drift 6s ease-in-out infinite",
        dash: "dash 1.4s linear infinite",
        "pulse-soft": "pulseSoft 3.2s ease-in-out infinite",
        "spin-slow": "spinSlow 40s linear infinite",
        shimmer: "shimmer 2.4s linear infinite",
        "draw-line": "drawLine 2.4s ease-out forwards",
      },
    },
  },
  plugins: [],
};

module.exports = config;

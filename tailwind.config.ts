import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        wl: {
          primary: "var(--wl-primary)",
          "primary-fg": "var(--wl-primary-fg)",
          "primary-hover": "var(--wl-primary-hover)",
          "primary-soft": "var(--wl-primary-soft)",
          "primary-border": "var(--wl-primary-border)",
          secondary: "var(--wl-secondary)",
          bg: "var(--wl-bg)",
          surface: "var(--wl-surface)",
          elevated: "var(--wl-surface-elevated)",
          subtle: "var(--wl-surface-subtle)",
          text: "var(--wl-text)",
          muted: "var(--wl-muted)",
          border: "var(--wl-border)",
          "border-strong": "var(--wl-border-strong)",
        },
      },
      fontFamily: {
        heading: ["var(--wl-font-heading)", "sans-serif"],
        body: ["var(--wl-font-body)", "sans-serif"],
      },
      boxShadow: {
        "soft-sm": "0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06)",
        "soft-md": "0 8px 24px -6px rgba(15, 23, 42, 0.08), 0 2px 8px -2px rgba(15, 23, 42, 0.04)",
        "soft-lg": "0 20px 44px -12px rgba(15, 23, 42, 0.14), 0 4px 14px -4px rgba(15, 23, 42, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;

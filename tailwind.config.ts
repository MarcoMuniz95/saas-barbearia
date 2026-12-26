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
          secondary: "var(--wl-secondary)",
          bg: "var(--wl-bg)",
          surface: "var(--wl-surface)",
          text: "var(--wl-text)",
          muted: "var(--wl-muted)",
          border: "var(--wl-border)",
        },
      },
      fontFamily: {
        heading: ["var(--wl-font-heading)", "sans-serif"],
        body: ["var(--wl-font-body)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

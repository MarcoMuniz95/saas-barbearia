import * as React from "react";
import type { FontPreset } from "@/lib/db/schema";

export interface WhiteLabelThemeConfig {
  themeMode: "dark" | "light";
  primaryColor: string;
  secondaryColor: string;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  fontPreset: FontPreset;
}

function getContrastForeground(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#0C0B09";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? "#0C0B09" : "#FFFFFF";
}

function getFontVariables(preset: FontPreset): { heading: string; body: string } {
  switch (preset) {
    case "vintage":
      return {
        heading: "var(--font-playfair), Georgia, serif",
        body: "var(--font-jakarta), sans-serif",
      };
    case "modern":
      return {
        heading: "var(--font-space), sans-serif",
        body: "var(--font-inter), sans-serif",
      };
    case "minimal":
    default:
      return {
        heading: "var(--font-inter), sans-serif",
        body: "var(--font-inter), sans-serif",
      };
  }
}

export function computeThemeCssVars(
  config: WhiteLabelThemeConfig
): React.CSSProperties {
  const fonts = getFontVariables(config.fontPreset);
  const isDark = config.themeMode === "dark";

  return {
    "--wl-primary": config.primaryColor,
    "--wl-primary-fg": getContrastForeground(config.primaryColor),
    "--wl-secondary": config.secondaryColor,
    "--wl-bg": config.bgColor,
    "--wl-surface": config.surfaceColor,
    "--wl-text": config.textColor,
    "--wl-muted": isDark ? "rgba(250, 250, 249, 0.65)" : "rgba(15, 23, 42, 0.65)",
    "--wl-border": isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.12)",
    "--wl-font-heading": fonts.heading,
    "--wl-font-body": fonts.body,
  } as React.CSSProperties;
}

export function TenantThemeProvider({
  theme,
  children,
  className = "",
}: {
  theme: WhiteLabelThemeConfig;
  children: React.ReactNode;
  className?: string;
}) {
  const style = computeThemeCssVars(theme);

  return (
    <div
      style={style}
      data-theme-mode={theme.themeMode}
      data-font-preset={theme.fontPreset}
      className={`min-h-screen bg-wl-bg text-wl-text font-body transition-colors duration-200 ${className}`}
    >
      {children}
    </div>
  );
}

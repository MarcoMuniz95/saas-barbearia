import * as React from "react";
import type { FontPreset } from "@/lib/db/schema";
import {
  adjustHexBrightness,
  getAccessibleForeground,
  hexToRgba,
} from "@/lib/theme/colors";

export interface WhiteLabelThemeConfig {
  themeMode: "dark" | "light";
  primaryColor: string;
  secondaryColor: string;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  fontPreset: FontPreset;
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
        heading: "var(--font-jakarta), var(--font-inter), sans-serif",
        body: "var(--font-inter), sans-serif",
      };
  }
}

export function computeThemeCssVars(
  config: WhiteLabelThemeConfig
): React.CSSProperties {
  const fonts = getFontVariables(config.fontPreset);
  const isDark = config.themeMode === "dark";
  const primaryFg = getAccessibleForeground(config.primaryColor);
  const primaryHover = adjustHexBrightness(
    config.primaryColor,
    isDark ? 10 : -10
  );
  const elevatedSurface = isDark
    ? adjustHexBrightness(config.surfaceColor, 6)
    : config.surfaceColor;

  return {
    "--wl-primary": config.primaryColor,
    "--wl-primary-fg": primaryFg,
    "--wl-primary-hover": primaryHover,
    "--wl-primary-soft": hexToRgba(config.primaryColor, isDark ? 0.15 : 0.1),
    "--wl-primary-border": hexToRgba(config.primaryColor, isDark ? 0.42 : 0.32),
    "--wl-secondary": config.secondaryColor,
    "--wl-bg": config.bgColor,
    "--wl-surface": config.surfaceColor,
    "--wl-surface-elevated": elevatedSurface,
    "--wl-surface-subtle": isDark
      ? "rgba(255, 255, 255, 0.04)"
      : "rgba(15, 23, 42, 0.03)",
    "--wl-text": config.textColor,
    "--wl-muted": isDark
      ? "rgba(250, 250, 249, 0.64)"
      : "rgba(15, 23, 42, 0.62)",
    "--wl-border": isDark
      ? "rgba(255, 255, 255, 0.1)"
      : "rgba(15, 23, 42, 0.1)",
    "--wl-border-strong": isDark
      ? "rgba(255, 255, 255, 0.2)"
      : "rgba(15, 23, 42, 0.2)",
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

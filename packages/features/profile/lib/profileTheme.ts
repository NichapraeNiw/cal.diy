import type { ProfileThemeData } from "@calcom/prisma/zod-utils";

export type ProfileThemeLayout = "grid" | "list";
export type ProfileHeadingFont = "unbounded" | "playfair" | "inter" | "system";
export type ProfileThemePreset = "cream" | "sage" | "classic" | "midnight";
export type ProfileThemeSelection = ProfileThemePreset | "custom";

type ProfileThemePresetDefinition = {
  background: string;
  hero: string;
  card: string;
  accent: string;
  text: string;
  headingFont: ProfileHeadingFont;
};

export const PROFILE_THEME_PRESETS: Record<ProfileThemePreset, ProfileThemePresetDefinition> = {
  cream: {
    background: "#faf7f4",
    hero: "#efe1db",
    card: "#ffffff",
    accent: "#5b3b33",
    text: "#171717",
    headingFont: "unbounded",
  },
  sage: {
    background: "#f4f7f2",
    hero: "#e0ebe3",
    card: "#ffffff",
    accent: "#3f5f4b",
    text: "#1c2a22",
    headingFont: "playfair",
  },
  classic: {
    background: "#f5f5f5",
    hero: "#ffffff",
    card: "#ffffff",
    accent: "#111827",
    text: "#111827",
    headingFont: "inter",
  },
  midnight: {
    background: "#111111",
    hero: "#1c1917",
    card: "#1c1917",
    accent: "#d6b48c",
    text: "#f5f5f4",
    headingFont: "playfair",
  },
};

export const PROFILE_THEME_PRESET_ORDER: ProfileThemePreset[] = ["cream", "sage", "classic", "midnight"];

export const DEFAULT_PROFILE_THEME_PRESET: ProfileThemePreset = "cream";

export const PROFILE_HEADING_FONTS: ProfileHeadingFont[] = ["unbounded", "playfair", "inter", "system"];

export type ResolvedProfileTheme = ProfileThemePresetDefinition & {
  preset: ProfileThemeSelection;
  layout: ProfileThemeLayout;
};

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function safeColor(value: string | undefined, fallback: string) {
  return value && HEX_COLOR_PATTERN.test(value) ? value : fallback;
}

function isProfileThemePreset(value: string | undefined): value is ProfileThemePreset {
  return !!value && value in PROFILE_THEME_PRESETS;
}

function isHeadingFont(value: string | undefined): value is ProfileHeadingFont {
  return !!value && PROFILE_HEADING_FONTS.includes(value as ProfileHeadingFont);
}

export function resolveProfileTheme(theme?: ProfileThemeData | null): ResolvedProfileTheme {
  let preset: ProfileThemeSelection = DEFAULT_PROFILE_THEME_PRESET;
  if (theme?.preset === "custom") {
    preset = "custom";
  } else if (isProfileThemePreset(theme?.preset)) {
    preset = theme.preset;
  }
  const basePreset: ProfileThemePreset = preset === "custom" ? DEFAULT_PROFILE_THEME_PRESET : preset;
  const base = PROFILE_THEME_PRESETS[basePreset];

  return {
    preset,
    layout: theme?.layout === "list" ? "list" : "grid",
    background: safeColor(theme?.background, base.background),
    hero: safeColor(theme?.hero, base.hero),
    card: safeColor(theme?.card, base.card),
    accent: safeColor(theme?.accent, base.accent),
    text: safeColor(theme?.text, base.text),
    headingFont: isHeadingFont(theme?.headingFont) ? theme.headingFont : base.headingFont,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const value = HEX_COLOR_PATTERN.test(hex) ? hex : "#000000";
  const r = Number.parseInt(value.slice(1, 3), 16);
  const g = Number.parseInt(value.slice(3, 5), 16);
  const b = Number.parseInt(value.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getProfileHeadingFontFamily(font: ProfileHeadingFont): string {
  switch (font) {
    case "unbounded":
      return "var(--font-profile-unbounded, Unbounded), Unbounded, ui-sans-serif, system-ui, sans-serif";
    case "playfair":
      return "var(--font-profile-playfair, 'Playfair Display'), 'Playfair Display', Georgia, serif";
    case "inter":
      return "var(--font-sans, Inter), Inter, ui-sans-serif, system-ui, sans-serif";
    case "system":
      return "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
  }
}

export function getProfileSubheadingFontFamily(): string {
  return "var(--font-profile-montserrat, Montserrat), Montserrat, ui-sans-serif, system-ui, sans-serif";
}

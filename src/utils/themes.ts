// The theme tables and the theme application.
//
// Two gradient tables:
//
// - `colors` — what the settings page's color swatches show.
// - `clipperBg` — the shell's actual background, per `${color}-${lighting}`.
//
// The gradients are drawn as inline CSS (a `linear-gradient` over the
// Tailwind palette's hex values) so they render the same whatever the
// class resolver supports.

import { setTheme, setColorScheme, token } from "nsh";

export type ColorPreference = "default" | "azure" | "yellow" | "cyan";
export type LightingPreference = "system" | "light" | "dark";

export interface ColorDuo {
  from: string;
  to: string;
}

export interface Color {
  name: ColorPreference;
  light: ColorDuo;
  dark: ColorDuo;
  /**
   * The body text's colour on this theme's gradient, per lighting — the
   * gradients' luminance decides it, not the lighting alone (the yellow
   * gradient is bright in both, so its text stays dark in both).
   */
  text: { light: string; dark: string };
}

/** The Tailwind palette hex values the two gradient tables use. */
const HEX: Record<string, string> = {
  "gray-300": "#d1d5db",
  "gray-400": "#9ca3af",
  "gray-500": "#6b7280",
  "gray-700": "#374151",
  "gray-800": "#1f2937",
  "blue-400": "#60a5fa",
  "blue-500": "#3b82f6",
  "blue-700": "#1d4ed8",
  "blue-800": "#1e40af",
  "cyan-300": "#67e8f9",
  "cyan-400": "#22d3ee",
  "cyan-500": "#06b6d4",
  "cyan-700": "#0e7490",
  "cyan-800": "#155e75",
  "yellow-300": "#fde047",
  "yellow-400": "#facc15",
  "yellow-500": "#eab308",
  "yellow-600": "#ca8a04",
  "yellow-700": "#a16207",
  "yellow-800": "#854d0e",
};

const duo = (from: string, to: string): ColorDuo => ({
  from: HEX[from],
  to: HEX[to],
});

/** The settings page's color swatches. */
export const colors: Color[] = [
  {
    name: "default",
    light: duo("gray-400", "gray-500"),
    dark: duo("gray-700", "gray-800"),
    text: { light: "#0f172a", dark: "#ffffff" },
  },
  {
    name: "azure",
    light: duo("blue-400", "blue-500"),
    dark: duo("blue-700", "blue-800"),
    text: { light: "#0f172a", dark: "#ffffff" },
  },
  {
    name: "yellow",
    light: duo("yellow-400", "yellow-500"),
    dark: duo("yellow-700", "yellow-800"),
    text: { light: "#0f172a", dark: "#0f172a" },
  },
  {
    name: "cyan",
    light: duo("cyan-400", "cyan-500"),
    dark: duo("cyan-700", "cyan-800"),
    text: { light: "#0f172a", dark: "#ffffff" },
  },
];

/**
 * The widget shell's background, per `${color}-${lighting}`. (Kept
 * separate from `colors` because the two tables disagree here.)
 */
export const clipperBg: Record<string, ColorDuo> = {
  "default-light": duo("gray-400", "gray-500"),
  "default-dark": duo("gray-700", "gray-800"),
  "azure-light": duo("blue-400", "blue-500"),
  "azure-dark": duo("blue-700", "blue-800"),
  "cyan-light": duo("cyan-300", "cyan-400"),
  "cyan-dark": duo("cyan-700", "cyan-800"),
  "yellow-light": duo("yellow-300", "yellow-400"),
  "yellow-dark": duo("yellow-500", "yellow-600"),
};

/**
 * The shell gradient's style: the two colors are theme tokens (the
 * `clipper-from`/`clipper-to` cssVars, restyled live by `setTheme`), and
 * reading a token is reactive — every component body that reads one runs
 * again when the theme changes — so every surface wearing this gradient
 * follows theme switches without any body-read luck.
 */
export const clipperBgStyle = (): { backgroundImage: string } => ({
  backgroundImage: `linear-gradient(to bottom right, ${token("clipper-from")}, ${token("clipper-to")})`,
});

/** A hex colour's relative luminance (the WCAG 2.x formula). */
const luminanceOf = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  const channel = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = channel((n >> 16) & 255);
  const g = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * The ink that reads on a swatch gradient: near-black on the light halves and
 * white on the dark ones, chosen by the duo's average WCAG luminance, so the
 * sun/moon glyphs stay pronounced on every theme.
 */
export const inkOn = (
  color: ColorPreference,
  lighting: "light" | "dark",
): string => {
  const entry = colors.find((c) => c.name === color) ?? colors[0];
  const duoColors = lighting === "dark" ? entry.dark : entry.light;
  const avg = (luminanceOf(duoColors.from) + luminanceOf(duoColors.to)) / 2;
  return avg > 0.3 ? "#0f172a" : "#ffffff";
};

/** The swatch gradient the settings page shows for a color + lighting. */
export const swatchStyle = (
  color: ColorPreference,
  lighting: "light" | "dark",
): { backgroundImage: string } => {
  const entry = colors.find((c) => c.name === color) ?? colors[0];
  const duoColors = lighting === "dark" ? entry.dark : entry.light;
  return {
    backgroundImage: `linear-gradient(to bottom right, ${duoColors.from}, ${duoColors.to})`,
  };
};

/** The `setTheme` cssVars of each color preference (theme.json's shape). */
const PALETTES: Record<
  ColorPreference,
  {
    primary: { light: string; dark: string };
    accent: { light: string; dark: string };
  }
> = {
  default: {
    primary: { light: "#4f46e5", dark: "#818cf8" },
    accent: { light: "#eef2ff", dark: "#312e81" },
  },
  azure: {
    primary: { light: "#3b82f6", dark: "#60a5fa" },
    accent: { light: "#eff6ff", dark: "#1e3a8a" },
  },
  cyan: {
    primary: { light: "#06b6d4", dark: "#22d3ee" },
    accent: { light: "#ecfeff", dark: "#164e63" },
  },
  yellow: {
    primary: { light: "#eab308", dark: "#facc15" },
    accent: { light: "#fefce8", dark: "#713f12" },
  },
};

/**
 * The palette's primary for a color + lighting — what the settings page's
 * swatch icons wore (the app's `mat-icon-color(..., primary)` mixin on the
 * `${color}-${lighting}` body class).
 */
export const primaryOf = (
  color: ColorPreference,
  lighting: "light" | "dark",
): string => (PALETTES[color] ?? PALETTES.default).primary[lighting];

/** Swaps the app's theme to a color preference. */
export const applyColorPreference = (color: ColorPreference): void => {
  const palette = PALETTES[color] ?? PALETTES.default;
  const entry = colors.find((c) => c.name === color) ?? colors[0];
  const lightDuo = clipperBg[`${color}-light`] ?? clipperBg["default-light"];
  const darkDuo = clipperBg[`${color}-dark`] ?? clipperBg["default-dark"];
  setTheme({
    cssVars: {
      theme: {
        radius: "0.625rem",
      },
      light: {
        primary: palette.primary.light,
        "primary-foreground": "#ffffff",
        accent: palette.accent.light,
        "accent-foreground": "#1e1b4b",
        foreground: entry.text.light,
        "clipper-from": lightDuo.from,
        "clipper-to": lightDuo.to,
        ring: "var(--primary)",
      },
      dark: {
        primary: palette.primary.dark,
        "primary-foreground": "#1e1b4b",
        accent: palette.accent.dark,
        "accent-foreground": "#e0e7ff",
        foreground: entry.text.dark,
        "clipper-from": darkDuo.from,
        "clipper-to": darkDuo.to,
        ring: "var(--primary)",
      },
    },
  });
};

/**
 * Applies the lighting preference. `"system"` goes to the framework as-is:
 * `setColorScheme` then shows the app in the system's appearance and keeps
 * following it, so the theme's light/dark cssVars resolve per the OS — the
 * app's surfaces follow the system theme with no app-side watching.
 */
export const applyLighting = (lighting: LightingPreference): void => {
  setColorScheme(lighting);
};

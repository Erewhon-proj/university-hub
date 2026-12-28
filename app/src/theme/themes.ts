import type { ThemeChoice } from "../settings/settings";

/** The colours of one theme. */
export type Theme = {
  name: "mattina" | "notte";
  colors: {
    background: string;
    surface: string;
    ink: string;
    muted: string;
    line: string;
    tabBar: string;
    activeTint: string;
    activeBackground: string;
    shadow: string;
  };
};

// The values come from the UI prototype. The active colours stand in for the accent of the
// university until one is chosen.

/** The light theme, and the default one. */
export const mattina: Theme = {
  name: "mattina",
  colors: {
    background: "#ffffff",
    surface: "#f1f7f9",
    ink: "#12303a",
    muted: "#4b656e",
    line: "#d9e6ea",
    tabBar: "#ffffff",
    activeTint: "#00697f",
    activeBackground: "#bfe8f5",
    shadow: "#0000003d",
  },
};

/** The dark theme. */
export const notte: Theme = {
  name: "notte",
  colors: {
    background: "#0f1330",
    surface: "#1c2147",
    ink: "#f0f1ff",
    muted: "#a9aed3",
    line: "#2d3360",
    tabBar: "#363a5d",
    activeTint: "#ff8a66",
    activeBackground: "#4a3a52",
    shadow: "#0000003d",
  },
};

/**
 * The theme for the theme choice. Mattina and Notte are fixed. Automatico follows the device
 * colour scheme: dark gives Notte, anything else Mattina.
 */
export function selectTheme(choice: ThemeChoice, colorScheme: string | null | undefined): Theme {
  if (choice === "mattina") {
    return mattina;
  }
  if (choice === "notte") {
    return notte;
  }
  return colorScheme === "dark" ? notte : mattina;
}

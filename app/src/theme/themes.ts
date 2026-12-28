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
    /** A translucent page colour, for text and buttons laid over the cover. */
    overlay: string;
  };
  /**
   * The colours of the illustrated covers, by role in the scene, so every illustration takes the
   * light of the theme: day for Mattina, night with lit windows for Notte.
   */
  cover: {
    skyTop: string;
    skyBottom: string;
    sun: string;
    cloud: string;
    far: string;
    mid: string;
    near: string;
    tree: string;
    treeLight: string;
    building: string;
    buildingShade: string;
    roof: string;
    window: string;
    water: string;
    waterLight: string;
    ground: string;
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
    overlay: "#ffffffd9",
  },
  cover: {
    skyTop: "#bfe8f5",
    skyBottom: "#fff3d0",
    sun: "#ffd84d",
    cloud: "#ffffff",
    far: "#a9d3df",
    mid: "#86bccd",
    near: "#a5cf8f",
    tree: "#4d9168",
    treeLight: "#7fb87a",
    building: "#f6e2bd",
    buildingShade: "#e9c38f",
    roof: "#ee6d45",
    window: "#7aa9b8",
    water: "#69a6ba",
    waterLight: "#b9e0f0",
    ground: "#f3dcae",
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
    overlay: "#0f1330d9",
  },
  cover: {
    skyTop: "#0f1330",
    skyBottom: "#3a3f6b",
    sun: "#fff3d0",
    cloud: "#363a5d",
    far: "#2d3360",
    mid: "#363a5d",
    near: "#263552",
    tree: "#1f3b3a",
    treeLight: "#2f5a4c",
    building: "#3a3f6b",
    buildingShade: "#2d3360",
    roof: "#4a3a52",
    window: "#ffd84d",
    water: "#1c2147",
    waterLight: "#4a4f7d",
    ground: "#1c2147",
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

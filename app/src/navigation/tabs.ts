import type { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import type { ComponentProps } from "react";

import type { Texts } from "../texts";

type IconName = ComponentProps<typeof Ionicons>["name"];

/**
 * One tab of the tab bar: its route, its address, its label and its icon.
 * The label is a key of the texts, read when the tab is drawn, so it follows the language.
 */
export type Tab = {
  route: string;
  href: Href;
  labelKey: keyof Texts["tabs"];
  icon: IconName;
};

/** The tabs, in the order of the tab bar. */
export const tabs: readonly Tab[] = [
  { route: "index", href: "/", labelKey: "home", icon: "home-outline" },
  { route: "services", href: "/services", labelKey: "services", icon: "grid-outline" },
  { route: "news", href: "/news", labelKey: "news", icon: "newspaper-outline" },
  { route: "maps", href: "/maps", labelKey: "maps", icon: "location-outline" },
  { route: "booklet", href: "/booklet", labelKey: "booklet", icon: "book-outline" },
];

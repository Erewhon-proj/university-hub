import type { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import type { ComponentProps } from "react";

import { MODULE_HREFS, type AppModule } from "../features/services/catalogueRules";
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

/** The tabs that are always first in the bar. */
export const fixedTabs: readonly Tab[] = [
  { route: "index", href: "/", labelKey: "home", icon: "home-outline" },
  { route: "services", href: "/services", labelKey: "services", icon: "grid-outline" },
];

/** The tab of each module, drawn when the bar has its place. The route is the module's name. */
export const moduleTabs: Record<AppModule, Tab> = {
  news: { route: "news", href: MODULE_HREFS.news, labelKey: "news", icon: "newspaper-outline" },
  maps: { route: "maps", href: MODULE_HREFS.maps, labelKey: "maps", icon: "location-outline" },
  booklet: {
    route: "booklet",
    href: MODULE_HREFS.booklet,
    labelKey: "booklet",
    icon: "book-outline",
  },
  channels: {
    route: "channels",
    href: MODULE_HREFS.channels,
    labelKey: "channels",
    icon: "chatbubbles-outline",
  },
  spotted: {
    route: "spotted",
    href: MODULE_HREFS.spotted,
    labelKey: "spotted",
    icon: "eye-outline",
  },
};

/**
 * Every route of the tabs, in a fixed order. `Tabs` reads its routes from triggers written in the
 * layout, so each has one there, never drawn. The buttons of the bar are drawn apart, and change
 * with the places the user chose, while the routes stay the same.
 * The profile and the contacts open from Home, and no tab is selected on them.
 */
export const tabRoutes: readonly { name: string; href: Href }[] = [
  ...fixedTabs.map(({ route, href }) => ({ name: route, href })),
  ...Object.values(moduleTabs).map(({ route, href }) => ({ name: route, href })),
  { name: "profile", href: "/profile" },
  { name: "info", href: "/info" },
  // The detail of a news item, opened from the News list.
  { name: "news-item", href: "/news-item" },
];

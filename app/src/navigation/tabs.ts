import type { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import type { ComponentProps } from "react";

import { texts } from "../texts";

type IconName = ComponentProps<typeof Ionicons>["name"];

/** One tab of the tab bar: its route, its address, its label and its icon. */
export type Tab = {
  route: string;
  href: Href;
  label: string;
  icon: IconName;
};

/** The tabs, in the order of the tab bar. */
export const tabs: readonly Tab[] = [
  { route: "index", href: "/", label: texts.tabs.home, icon: "home-outline" },
  { route: "services", href: "/services", label: texts.tabs.services, icon: "grid-outline" },
  { route: "news", href: "/news", label: texts.tabs.news, icon: "newspaper-outline" },
  { route: "maps", href: "/maps", label: texts.tabs.maps, icon: "location-outline" },
  { route: "booklet", href: "/booklet", label: texts.tabs.booklet, icon: "book-outline" },
];

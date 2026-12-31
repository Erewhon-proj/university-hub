import type { Href } from "expo-router";

import { BarPlaces } from "./BarPlaces";
import { TabBar } from "./TabBar";

type BrowserAppBarProps = {
  openTab: (href: Href) => void;
  /** The service the browser shows, which the bar shows open when it holds it. */
  serviceId: string | null;
};

/**
 * The bar of the app at the foot of the in-app browser: the same places as the tab bar, whose
 * tabs leave the browser for their page.
 */
export function BrowserAppBar({ openTab, serviceId }: BrowserAppBarProps) {
  return (
    <TabBar>
      <BarPlaces onTab={openTab} shownPlace={serviceId === null ? null : `service:${serviceId}`} />
    </TabBar>
  );
}

/**
 * How a service or a link opens: a module of the app, the in-app browser, or, after a
 * confirmation, an app outside the hub.
 */
import type { Href } from "expo-router";
import { Platform } from "react-native";

import type { Channel, Service } from "../../lib/api/catalogue";
import { isAppModule, MODULE_HREFS } from "../services/catalogueRules";

/** Telegram, a service with its own app, or any other app outside the hub. */
export type LeavingTarget = "telegram" | "app" | "outside";

export type Opening =
  | { kind: "module"; href: Href }
  /** `serviceId` names the service the page belongs to, when it is one, so the bar can show it. */
  | { kind: "browser"; url: string; serviceId?: string }
  /** `app` is the app of the service, which opens in place of `url`, its site. */
  | { kind: "confirm"; target: LeavingTarget; url: string; app?: StoreApp; serviceId?: string };

/** How an entry opens, as the info sheet says it. */
export type OpeningWay = "module" | "browser" | LeavingTarget;

export function openingWay(opening: Opening): OpeningWay {
  return opening.kind === "confirm" ? opening.target : opening.kind;
}

/**
 * How a service opens. A native service opens its module; every other kind has an address,
 * which the backend checks. A native service of an unknown module, or a service without an
 * address, opens nothing.
 */
export function serviceOpening(
  service: Service,
  os: typeof Platform.OS = Platform.OS,
): Opening | null {
  if (service.kind === "native") {
    return isAppModule(service.module)
      ? { kind: "module", href: MODULE_HREFS[service.module] }
      : null;
  }
  if (service.url === null) {
    return null;
  }
  const app = phoneApp(service.app, os);
  switch (service.kind) {
    case "web":
      // A site with its own app lets the user choose between the two.
      return app === null
        ? { kind: "browser", url: service.url, serviceId: service.id }
        : { kind: "confirm", target: "app", url: service.url, app, serviceId: service.id };
    case "telegram":
      return { kind: "confirm", target: "telegram", url: service.url, serviceId: service.id };
    case "external":
      return {
        kind: "confirm",
        target: "outside",
        url: service.url,
        serviceId: service.id,
        ...(app === null ? {} : { app }),
      };
  }
}

/** The identifiers of a service's app in the two stores. */
export type StoreApp = NonNullable<Service["app"]>;

/**
 * The app of a service when this phone can open it: one published for Android or iOS, on that
 * system. The web has no apps, so there it is `null`, as for a service without one.
 */
export function phoneApp(app: Service["app"], os: typeof Platform.OS): StoreApp | null {
  if (os === "android" && app?.android != null) {
    return app;
  }
  if (os === "ios" && app?.ios != null) {
    return app;
  }
  return null;
}

/**
 * The addresses that lead to an app when it cannot be started directly, tried in order: its page
 * in the store, where "Open" starts it once installed, then the site of the service.
 */
export function appFallbacks(app: StoreApp, site: string, os: typeof Platform.OS): string[] {
  if (os === "android" && app.android !== null) {
    return [`https://play.google.com/store/apps/details?id=${app.android}`, site];
  }
  if (os === "ios" && app.ios !== null) {
    return [`https://apps.apple.com/app/id${app.ios}`, site];
  }
  return [site];
}

/** How a link opens: a website in the in-app browser, any other platform after a confirmation. */
export function channelOpening(channel: Channel): Opening {
  switch (channel.platform) {
    case "website":
      return { kind: "browser", url: channel.url };
    case "telegram":
      return telegramOpening(channel.url);
    default:
      return { kind: "confirm", target: "outside", url: channel.url };
  }
}

/** How a Telegram address opens, such as a post or a bot: in Telegram, after a confirmation. */
export function telegramOpening(url: string): Opening {
  return { kind: "confirm", target: "telegram", url };
}

/** The host of an address, shown in the bar of the in-app browser. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** What the back gesture of the phone does in the in-app browser. */
export type BrowserBack = "previous page" | "close";

/**
 * The back gesture goes to the previous page of the site while there is one, and closes the
 * browser only from the page it opened at.
 */
export function browserBack(canGoBack: boolean): BrowserBack {
  return canGoBack ? "previous page" : "close";
}

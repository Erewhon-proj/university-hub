import type { ChannelPlatform } from "../../lib/api/catalogue";
import { makeChannel, makeModuleService, makeService } from "../../testing/sampleCatalogue";
import { BOOKLET_SERVICE } from "../services/catalogueRules";
import {
  appFallbacks,
  channelOpening,
  hostOf,
  openingWay,
  phoneApp,
  serviceOpening,
  type Opening,
  telegramOpening,
} from "./opening";

const URL_OF_SERVICE = "https://app.example.test";

describe("serviceOpening", () => {
  it.each<[string, Parameters<typeof serviceOpening>[0], Opening | null]>([
    [
      "a native service opens its module",
      makeModuleService("news"),
      { kind: "module", href: "/news" },
    ],
    [
      "the booklet of the app opens its page",
      BOOKLET_SERVICE,
      { kind: "module", href: "/booklet" },
    ],
    ["a native service of an unknown module opens nothing", makeModuleService("radio"), null],
    [
      "a web app opens in the in-app browser",
      makeService({ kind: "web", url: URL_OF_SERVICE }),
      { kind: "browser", url: URL_OF_SERVICE, serviceId: "study-room" },
    ],
    [
      "a Telegram service asks first",
      makeService({ kind: "telegram", url: URL_OF_SERVICE }),
      { kind: "confirm", target: "telegram", url: URL_OF_SERVICE, serviceId: "study-room" },
    ],
    [
      "an external app asks first",
      makeService({ kind: "external", url: URL_OF_SERVICE }),
      { kind: "confirm", target: "outside", url: URL_OF_SERVICE, serviceId: "study-room" },
    ],
    ["a service without an address opens nothing", makeService({ url: null }), null],
  ])("%s", (_case, service, expected) => {
    // act
    const opening = serviceOpening(service);

    // assert
    expect(opening).toEqual(expected);
  });
});

describe("serviceOpening of a service with its own app", () => {
  const app = { android: "org.example.campus", ios: "123" };

  it.each<[string, Parameters<typeof serviceOpening>[0], "android" | "ios" | "web", Opening]>([
    [
      "a site with an app asks which to open, on Android",
      makeService({ kind: "web", url: URL_OF_SERVICE, app }),
      "android",
      {
        kind: "confirm",
        target: "app",
        url: URL_OF_SERVICE,
        app,
        serviceId: "study-room",
      },
    ],
    [
      "a site with an app opens in the browser on the web",
      makeService({ kind: "web", url: URL_OF_SERVICE, app }),
      "web",
      { kind: "browser", url: URL_OF_SERVICE, serviceId: "study-room" },
    ],
    [
      "an external app opens its app, on iOS",
      makeService({ kind: "external", url: URL_OF_SERVICE, app }),
      "ios",
      {
        kind: "confirm",
        target: "outside",
        url: URL_OF_SERVICE,
        app,
        serviceId: "study-room",
      },
    ],
  ])("%s", (_case, service, os, expected) => {
    // act
    const opening = serviceOpening(service, os);

    // assert
    expect(opening).toEqual(expected);
  });
});

describe("phoneApp", () => {
  it.each<[string, Parameters<typeof phoneApp>[0], "android" | "ios" | "web", boolean]>([
    ["an app on Android", { android: "org.example.campus", ios: null }, "android", true],
    ["an app only on Android, on iOS", { android: "org.example.campus", ios: null }, "ios", false],
    ["an app on iOS", { android: null, ios: "123" }, "ios", true],
    ["an app on the web", { android: "org.example.campus", ios: "123" }, "web", false],
    ["a service with no app", null, "android", false],
  ])("finds %s: %s", (_case, app, os, found) => {
    // act
    const result = phoneApp(app, os);

    // assert
    expect(result).toBe(found ? app : null);
  });
});

describe("appFallbacks", () => {
  const site = "https://campus.example.org/";

  it.each<[string, Parameters<typeof appFallbacks>[0], "android" | "ios" | "web", string[]]>([
    [
      "the Play Store page, then the site, on Android",
      { android: "org.example.campus", ios: "123" },
      "android",
      ["https://play.google.com/store/apps/details?id=org.example.campus", site],
    ],
    [
      "the App Store page, then the site, on iOS",
      { android: "org.example.campus", ios: "123" },
      "ios",
      ["https://apps.apple.com/app/id123", site],
    ],
    ["only the site, for an app not on Android", { android: null, ios: "123" }, "android", [site]],
    [
      "only the site, for an app not on iOS",
      { android: "org.example.campus", ios: null },
      "ios",
      [site],
    ],
  ])("gives %s", (_case, app, os, expected) => {
    // act
    const addresses = appFallbacks(app, site, os);

    // assert
    expect(addresses).toEqual(expected);
  });
});

describe("channelOpening", () => {
  it.each<[ChannelPlatform, Opening["kind"], string | undefined]>([
    ["website", "browser", undefined],
    ["telegram", "confirm", "telegram"],
    ["instagram", "confirm", "outside"],
    ["github", "confirm", "outside"],
    ["other", "confirm", "outside"],
  ])("a link on %s opens as %s %s", (platform, kind, target) => {
    // arrange
    const channel = makeChannel({ platform });

    // act
    const opening = channelOpening(channel);

    // assert
    expect(opening).toEqual(
      target === undefined ? { kind, url: channel.url } : { kind, target, url: channel.url },
    );
  });
});

describe("telegramOpening", () => {
  it("opens a Telegram address in Telegram, after a confirmation", () => {
    // act
    const opening = telegramOpening("https://t.me/Spotted_Test/5");

    // assert
    expect(opening).toEqual({
      kind: "confirm",
      target: "telegram",
      url: "https://t.me/Spotted_Test/5",
    });
  });
});

describe("hostOf", () => {
  it.each([
    ["https://site.example.test/page?x=1", "site.example.test"],
    ["not an address", "not an address"],
  ])("gives the host of %p", (url, expected) => {
    // act
    const host = hostOf(url);

    // assert
    expect(host).toBe(expected);
  });
});

describe("openingWay", () => {
  it.each<[Opening, string]>([
    [{ kind: "module", href: "/news" }, "module"],
    [{ kind: "browser", url: URL_OF_SERVICE }, "browser"],
    [{ kind: "confirm", target: "telegram", url: URL_OF_SERVICE }, "telegram"],
    [{ kind: "confirm", target: "outside", url: URL_OF_SERVICE }, "outside"],
    [{ kind: "confirm", target: "app", url: URL_OF_SERVICE }, "app"],
  ])("says how %p opens", (opening, expected) => {
    // act
    const way = openingWay(opening);

    // assert
    expect(way).toBe(expected);
  });
});

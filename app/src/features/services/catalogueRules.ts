/**
 * What Services and Channels and links show, without React: icons, which entries exist, the
 * filters and the access levels.
 */
import type { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import type { ComponentProps } from "react";

import type {
  AccessLevel,
  Channel,
  ChannelCategory,
  ChannelPlatform,
  Service,
  ServiceCategory,
  ServiceKind,
} from "../../lib/api/catalogue";
import type { DataResult } from "../../lib/api/dataSource";
import { normalized } from "../../lib/text/normalized";
import { ACCESS_LEVELS } from "../../settings/settings";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/** The data of a load, or `null` while it loads or after an error. */
export function loadedData<T>(result: DataResult<T> | "loading"): T | null {
  return result === "loading" || result.source === "error" ? null : result.data;
}

/** The services the catalogue has loaded, or none while it loads or after an error. */
export function loadedServices(services: DataResult<Service[]> | "loading"): Service[] {
  return loadedData(services) ?? [];
}

/** The modules of the app and the route each opens. A native service names one of them. */
export const MODULE_HREFS = {
  news: "/news",
  maps: "/maps",
  booklet: "/booklet",
  channels: "/channels",
  spotted: "/spotted",
} as const satisfies Record<string, Href>;

export type AppModule = keyof typeof MODULE_HREFS;

/** The modules that are on the phone, whatever the catalogue lists. */
const ALWAYS_AVAILABLE: readonly AppModule[] = ["booklet"];

export const SERVICE_CATEGORIES = [
  "study",
  "information",
  "canteen",
  "community",
  "work",
  "sport",
  "representation",
  "transport",
] as const satisfies readonly ServiceCategory[];

export const CHANNEL_CATEGORIES = [
  "university",
  "department",
  "subjects",
  "activities",
] as const satisfies readonly ChannelCategory[];

export const CATEGORY_ICONS: Record<ServiceCategory, IconName> = {
  study: "school-outline",
  information: "information-circle-outline",
  canteen: "restaurant-outline",
  community: "people-outline",
  work: "briefcase-outline",
  sport: "football-outline",
  representation: "megaphone-outline",
  transport: "bus-outline",
};

/** The icon names the catalogue uses, and the icon of the app for each. */
const SERVICE_ICONS: Record<string, IconName> = {
  news: "newspaper-outline",
  chat: "chatbubbles-outline",
  map: "map-outline",
  web: "globe-outline",
  book: "book-outline",
  school: "school-outline",
  card: "id-card-outline",
  video: "videocam-outline",
  bus: "bus-outline",
  train: "train-outline",
  restaurant: "restaurant-outline",
  car: "car-outline",
  eye: "eye-outline",
};

export const KIND_BADGES: Record<ServiceKind, IconName> = {
  native: "phone-portrait-outline",
  web: "globe-outline",
  telegram: "paper-plane-outline",
  external: "open-outline",
};

/**
 * A colour for each category, behind the icon of its services and beside its name in the filter.
 * They are light, with dark ink on them, and the same in both themes: the text always names the
 * category as well.
 */
export const CATEGORY_COLORS: Record<ServiceCategory, string> = {
  study: "#d4f1e4",
  information: "#cdeefa",
  canteen: "#ffe0c7",
  community: "#e3dcff",
  work: "#fff3b0",
  sport: "#ffd6e0",
  representation: "#e8eaed",
  transport: "#d6e4ff",
};

/** The symbol of each platform, the logo where the icon set has one. */
export const PLATFORM_ICONS: Record<ChannelPlatform, IconName> = {
  website: "globe-outline",
  telegram: "paper-plane",
  instagram: "logo-instagram",
  facebook: "logo-facebook",
  youtube: "logo-youtube",
  linkedin: "logo-linkedin",
  github: "logo-github",
  teams: "people",
  other: "link-outline",
};

export const CHANNEL_CATEGORY_COLORS: Record<ChannelCategory, string> = {
  university: "#cdeefa",
  department: "#d4f1e4",
  subjects: "#fff3b0",
  activities: "#e3dcff",
};

/** The ink on a category colour. */
export const CATEGORY_INK = "#1b2a33";

/** What Services lists: only the favourites or every service, and of which categories. */
export type ServiceFilters = {
  favouritesOnly: boolean;
  officialOnly: boolean;
  categories: readonly ServiceCategory[];
};

export const NO_SERVICE_FILTER: ServiceFilters = {
  favouritesOnly: false,
  officialOnly: false,
  categories: SERVICE_CATEGORIES,
};

export type ChannelFilters = {
  favouritesOnly: boolean;
  officialOnly: boolean;
  categories: readonly ChannelCategory[];
};

export const NO_CHANNEL_FILTER: ChannelFilters = {
  favouritesOnly: false,
  officialOnly: false,
  categories: CHANNEL_CATEGORIES,
};

export function isAppModule(module: string | null): module is AppModule {
  return module !== null && Object.hasOwn(MODULE_HREFS, module);
}

/** The icon of a service: its own when the app knows it, else the icon of its category. */
export function serviceIcon(service: Service): IconName {
  const own = service.icon === null ? undefined : SERVICE_ICONS[service.icon];
  return own ?? CATEGORY_ICONS[service.category];
}

/** The booklet, a module of the app on every phone, listed in Services even when no catalogue has it. */
export const BOOKLET_SERVICE: Service = {
  id: "booklet",
  department: null,
  name: { it: "Libretto", en: "Booklet" },
  description: {
    it: "I tuoi esami, i voti e la media, salvati solo sul telefono.",
    en: "Your exams, grades and average, kept only on the phone.",
  },
  category: "study",
  tags: [
    { it: "Voti", en: "Grades" },
    { it: "Esami", en: "Exams" },
  ],
  kind: "native",
  author: "University Hub",
  code: null,
  icon: "book",
  access: "guest",
  url: null,
  module: "booklet",
  official: false,
  app: null,
  logo: null,
};

/** The services of a catalogue with the booklet added at the end, unless the catalogue lists it. */
export function withAppServices(services: readonly Service[]): Service[] {
  const listed = moduleService(services, "booklet") !== null;
  return listed ? [...services] : [...services, BOOKLET_SERVICE];
}

/** The services the app can show: a native service of a module the app does not have is left out. */
export function visibleServices(services: readonly Service[]): Service[] {
  return services.filter((service) => service.kind !== "native" || isAppModule(service.module));
}

export function filterServices(
  services: readonly Service[],
  filters: ServiceFilters,
  favourites: ReadonlySet<string>,
): Service[] {
  return services.filter(
    (service) =>
      filters.categories.includes(service.category) &&
      (!filters.favouritesOnly || favourites.has(service.id)) &&
      (!filters.officialOnly || service.official),
  );
}

/**
 * Whether a service holds the searched text: in its name, description or tags in any language,
 * or in its author, without case or accents. An empty search matches every service.
 */
export function matchesServiceSearch(service: Service, query: string): boolean {
  const wanted = normalized(query.trim());
  if (wanted === "") {
    return true;
  }
  const texts = [
    ...Object.values(service.name),
    ...Object.values(service.description),
    ...service.tags.flatMap((tag) => Object.values(tag)),
    service.author,
  ];
  return texts.some((text) => normalized(text).includes(wanted));
}

/**
 * Whether a channel holds the searched text: in its name in any language, its maintainer or its
 * platform, without case or accents. An empty search matches every channel.
 */
export function matchesChannelSearch(channel: Channel, query: string): boolean {
  const wanted = normalized(query.trim());
  if (wanted === "") {
    return true;
  }
  const texts = [...Object.values(channel.name), channel.maintainer, channel.platform];
  return texts.some((text) => normalized(text).includes(wanted));
}

/** The links of the chosen categories, only the starred or the official ones when asked. */
export function filterChannels(
  channels: readonly Channel[],
  filters: ChannelFilters,
  favourites: ReadonlySet<string>,
): Channel[] {
  return channels.filter(
    (channel) =>
      filters.categories.includes(channel.category) &&
      (!filters.favouritesOnly || favourites.has(channel.id)) &&
      (!filters.officialOnly || channel.official),
  );
}

/**
 * Adds a category to the chosen ones, or takes it away. The chosen ones keep the order of `all`,
 * so the result does not depend on the order of the taps.
 */
export function toggleCategory<T extends string>(
  chosen: readonly T[],
  category: T,
  all: readonly T[],
): T[] {
  const next = chosen.includes(category)
    ? chosen.filter((item) => item !== category)
    : [...chosen, category];
  return all.filter((item) => next.includes(item));
}

/** Every category when some are missing, none when all are chosen: the "select all" of a sheet. */
export function toggleAllCategories<T extends string>(
  chosen: readonly T[],
  all: readonly T[],
): T[] {
  return chosen.length === all.length ? [] : [...all];
}

/** Whether a user at `user` level may open what needs `required`: guest < verified < official. */
export function canOpen(required: AccessLevel, user: AccessLevel): boolean {
  return ACCESS_LEVELS.indexOf(user) >= ACCESS_LEVELS.indexOf(required);
}

const GITHUB_REPOSITORY = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+?\/?$/;

/** Where to report a problem: the issues of a GitHub repository, else nowhere. */
export function issuesUrl(code: string | null): string | null {
  if (code === null || !GITHUB_REPOSITORY.test(code)) {
    return null;
  }
  return `${code.replace(/\/$/, "")}/issues`;
}

/** The modules the department has: those its catalogue lists, and those always on the phone. */
export function availableModules(services: readonly Service[]): ReadonlySet<AppModule> {
  const listed = services
    .filter((service) => service.kind === "native")
    .map((service) => service.module)
    .filter(isAppModule);
  return new Set([...listed, ...ALWAYS_AVAILABLE]);
}

/** The native service of a module, for its info sheet. */
export function moduleService(services: readonly Service[], module: AppModule): Service | null {
  return services.find((service) => service.kind === "native" && service.module === module) ?? null;
}

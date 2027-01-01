/**
 * The places of the bottom bar, after Home and Services: which ones it shows, which ones the user
 * can add, and how they are split into pages.
 */
import type { Service } from "../../lib/api/catalogue";
import { isAppModule, MODULE_HREFS, type AppModule } from "./catalogueRules";

/** A module of the app, or a favourite service that is not native. */
export type PlaceId = `module:${AppModule}` | `service:${string}`;

/** The last place of every bar, which opens the bar panel. */
export const EDIT_PLACE = "edit";

export type BarEntry = PlaceId | typeof EDIT_PLACE;

/** How many places a page of the bar holds. */
export const PAGE_SIZE = 3;

/** The places of the first page, in order, when the department has them. */
const DEFAULT_MODULES: readonly AppModule[] = ["news", "maps", "booklet"];

/**
 * The modules the bar assumes while the catalogue is loading or cannot be loaded, so the bar keeps
 * its usual places instead of shrinking to the booklet.
 */
export const FALLBACK_MODULES: ReadonlySet<AppModule> = new Set(DEFAULT_MODULES);

export function modulePlace(module: AppModule): PlaceId {
  return `module:${module}`;
}

/** The place of a service: its module when native, else the service itself. */
export function placeOf(service: Service): PlaceId | null {
  if (service.kind === "native") {
    return isAppModule(service.module) ? modulePlace(service.module) : null;
  }
  return `service:${service.id}`;
}

/** The module of a place, or `null` for the place of a service. */
export function placeModule(place: PlaceId): AppModule | null {
  const [kind, name] = place.split(":");
  return kind === "module" && isAppModule(name) ? name : null;
}

/** The id of the service of a place, or `null` for the place of a module. */
export function placeServiceId(place: PlaceId): string | null {
  return place.startsWith("service:") ? place.slice("service:".length) : null;
}

export function defaultPlaces(modules: ReadonlySet<AppModule>): PlaceId[] {
  return DEFAULT_MODULES.filter((module) => modules.has(module)).map(modulePlace);
}

function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

function isPlaceId(place: string): place is PlaceId {
  return place.startsWith("module:") || place.startsWith("service:");
}

/**
 * The places the bar shows: the stored ones, or the defaults when the bar was never edited.
 * A place that no longer applies is left out: a module the department does not have, or a service
 * that is not a favourite any more or not in the catalogue.
 */
export function barPlaces(
  stored: readonly string[] | null,
  favourites: ReadonlySet<string>,
  services: readonly Service[],
  modules: ReadonlySet<AppModule>,
): PlaceId[] {
  const places = stored ?? defaultPlaces(modules);
  const valid = places.filter(isPlaceId).filter((place) => {
    const module = placeModule(place);
    if (module !== null) {
      return modules.has(module);
    }
    const id = placeServiceId(place);
    return (
      id !== null &&
      favourites.has(id) &&
      services.some((service) => service.id === id && service.kind !== "native")
    );
  });
  return unique(valid);
}

/** The places the bar panel offers: those of the bar, the defaults and every favourite. */
export function candidatePlaces(
  bar: readonly PlaceId[],
  favourites: ReadonlySet<string>,
  services: readonly Service[],
  modules: ReadonlySet<AppModule>,
): PlaceId[] {
  const favouritePlaces = services
    .filter((service) => favourites.has(service.id))
    .map(placeOf)
    .filter((place): place is PlaceId => place !== null)
    .filter((place) => {
      const module = placeModule(place);
      return module === null || modules.has(module);
    });
  return unique([...bar, ...defaultPlaces(modules), ...favouritePlaces]);
}

/** The bar split into pages of `PAGE_SIZE`, with "edit" as the last place. */
export function pages(places: readonly PlaceId[]): BarEntry[][] {
  const entries: BarEntry[] = [...places, EDIT_PLACE];
  const result: BarEntry[][] = [];
  for (let start = 0; start < entries.length; start += PAGE_SIZE) {
    result.push(entries.slice(start, start + PAGE_SIZE));
  }
  return result;
}

/**
 * The stored bar without the place of a service that left the favourites. A default module stays:
 * it was in the bar before it was starred.
 */
export function withoutService(
  bar: readonly string[] | null,
  service: Service,
  modules: ReadonlySet<AppModule>,
): string[] | null {
  const place = placeOf(service);
  if (bar === null || place === null || defaultPlaces(modules).includes(place)) {
    return bar === null ? null : [...bar];
  }
  return bar.filter((entry) => entry !== place);
}

/**
 * The bar to store after an edit. `shown` is what the bar showed and `edited` what the user made
 * of it; the stored places it did not show, such as a service of another department, keep their
 * slots, and the slots of the shown places take the edited ones in order. So a place hidden in one
 * department is still there when its department is chosen again.
 */
export function storedAfterEdit(
  stored: readonly string[] | null,
  shown: readonly PlaceId[],
  edited: readonly PlaceId[],
): string[] {
  const shownPlaces = new Set<string>(shown);
  const editedPlaces = new Set<string>(edited);
  const remaining = [...edited];
  const kept = (stored ?? []).flatMap((entry): string[] => {
    if (!shownPlaces.has(entry)) {
      return editedPlaces.has(entry) ? [] : [entry];
    }
    const next = remaining.shift();
    return next === undefined ? [] : [next];
  });
  return unique([...kept, ...remaining]);
}

/** Adds a place at the end of the bar, or takes it away. */
export function togglePlace(bar: readonly PlaceId[], place: PlaceId): PlaceId[] {
  return bar.includes(place) ? bar.filter((entry) => entry !== place) : [...bar, place];
}

function swap(bar: readonly PlaceId[], index: number, other: number): PlaceId[] {
  if (index < 0 || other < 0 || index >= bar.length || other >= bar.length) {
    return [...bar];
  }
  const next = [...bar];
  [next[index], next[other]] = [next[other], next[index]];
  return next;
}

export function moveUp(bar: readonly PlaceId[], place: PlaceId): PlaceId[] {
  const index = bar.indexOf(place);
  return swap(bar, index, index - 1);
}

export function moveDown(bar: readonly PlaceId[], place: PlaceId): PlaceId[] {
  const index = bar.indexOf(place);
  return index < 0 ? [...bar] : swap(bar, index, index + 1);
}

/** How far a finger must swipe the bar sideways before it changes page. */
export const SWIPE_THRESHOLD = 40;

/**
 * The page after a sideways swipe of `dx` points: to the left shows the next page, to the right
 * the one before. The first and the last page stay where they are.
 */
export function nextPage(page: number, total: number, dx: number): number {
  if (dx < -SWIPE_THRESHOLD) {
    return Math.min(page + 1, total - 1);
  }
  if (dx > SWIPE_THRESHOLD) {
    return Math.max(page - 1, 0);
  }
  return page;
}

/** Where the strip of pages sits to show `page`, when each page is `width` points wide. */
export function pageLeft(page: number, width: number): number {
  return -page * (width + BAR_GAP);
}

/** How much of a drag past the first or the last page the places follow. */
const EDGE_RESISTANCE = 0.3;

/**
 * Where the places sit while a finger drags them by `dx` points: with the finger, but only a
 * little past the first and the last page, where there is no page to show.
 */
export function dragOffset(page: number, total: number, dx: number): number {
  const pastFirst = page === 0 && dx > 0;
  const pastLast = page === total - 1 && dx < 0;
  return pastFirst || pastLast ? dx * EDGE_RESISTANCE : dx;
}

/**
 * The page the bar shows after the app moved to `pathname`: the page that holds the place of the
 * module open there, so its tab is in sight, or `current` when no place of the bar is open.
 */
export function pageShowing(
  split: readonly (readonly BarEntry[])[],
  pathname: string,
  current: number,
): number {
  const open = openButton([], split, pathname);
  return open?.zone === "places" ? open.page : current;
}

/** The space between two buttons of the bar, in points. */
export const BAR_GAP = 2;

/** The button of the bar that is open: a fixed tab, or a place on a page of the strip. */
export type OpenButton =
  { zone: "fixed"; index: number } | { zone: "places"; page: number; index: number };

/**
 * The button of the bar whose page is open at `pathname`: one of the fixed tabs, whose addresses
 * are `fixedHrefs`, or the place of the module open there, on any page. `null` when no button of
 * the bar is open.
 */
export function openButton(
  fixedHrefs: readonly string[],
  split: readonly (readonly BarEntry[])[],
  pathname: string,
): OpenButton | null {
  const fixed = fixedHrefs.indexOf(pathname);
  if (fixed !== -1) {
    return { zone: "fixed", index: fixed };
  }
  for (const [page, entries] of split.entries()) {
    const index = entries.findIndex((entry) => {
      const module = entry === EDIT_PLACE ? null : placeModule(entry);
      return module !== null && MODULE_HREFS[module] === pathname;
    });
    if (index !== -1) {
      return { zone: "places", page, index };
    }
  }
  return null;
}

/** Where `place` sits in the bar, as an open button, or `null` when the bar does not hold it. */
export function placeButton(
  split: readonly (readonly BarEntry[])[],
  place: PlaceId,
): Extract<OpenButton, { zone: "places" }> | null {
  for (const [page, entries] of split.entries()) {
    const index = entries.indexOf(place);
    if (index !== -1) {
      return { zone: "places", page, index };
    }
  }
  return null;
}

/** The width of each of `count` buttons sharing a zone `zoneWidth` wide, `BAR_GAP` apart. */
export function buttonWidth(zoneWidth: number, count: number): number {
  return (zoneWidth - (count - 1) * BAR_GAP) / count;
}

/** Where the button `index` of `count` starts in a zone `zoneWidth` wide. */
export function buttonLeft(zoneWidth: number, count: number, index: number): number {
  return index * (buttonWidth(zoneWidth, count) + BAR_GAP);
}

/** Where a place starts in the strip of pages, each page `pageWidth` wide. */
export function placeLeft(pageWidth: number, page: number, index: number): number {
  return page * (pageWidth + BAR_GAP) + buttonLeft(pageWidth, PAGE_SIZE, index);
}

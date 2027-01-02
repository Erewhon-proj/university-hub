import { createContext, use, useMemo, useState, type ReactNode } from "react";

import { loadChannels, loadServices, type Channel, type Service } from "../../lib/api/catalogue";
import type { DataResult, FetchFunction } from "../../lib/api/dataSource";
import {
  saveBar,
  saveFavouriteChannels,
  saveFavourites,
  saveServiceView,
  type ServiceView,
  type StoredCatalogue,
} from "../../lib/storage/catalogueStorage";
import type { KeyValueStore } from "../../lib/storage/keyValueStore";
import {
  availableModules,
  loadedData,
  visibleServices,
  withAppServices,
  type AppModule,
} from "./catalogueRules";
import {
  barPlaces,
  defaultPlaces,
  FALLBACK_MODULES,
  storedAfterEdit,
  withoutService,
  type PlaceId,
} from "./bar";
import { useDepartmentData } from "./useDepartmentData";

type CatalogueContextValue = {
  /** The services of the chosen department that the app can show. */
  services: DataResult<Service[]> | "loading";
  /** Asks again for the services, after an error. */
  reload: () => void;
  /** The sites, channels and profiles of the chosen department. */
  channels: DataResult<Channel[]> | "loading";
  /** Asks again for the channels, after an error. */
  reloadChannels: () => void;
  favourites: ReadonlySet<string>;
  toggleFavourite: (service: Service) => void;
  /** The links of Channels and links the user starred. */
  favouriteChannels: ReadonlySet<string>;
  toggleFavouriteChannel: (channel: Channel) => void;
  view: ServiceView;
  setView: (view: ServiceView) => void;
  /** The modules the department has. */
  modules: ReadonlySet<AppModule>;
  /** The places the bar shows now, after Home and Services. */
  bar: PlaceId[];
  /** Stores the places of the bar, in order. */
  setBar: (bar: PlaceId[]) => void;
};

// Without a provider, as in the tests of single components, the catalogue is loading, the bar has
// its usual places and changes are ignored.
const CatalogueContext = createContext<CatalogueContextValue>({
  services: "loading",
  reload: () => {},
  channels: "loading",
  reloadChannels: () => {},
  favourites: new Set(),
  toggleFavourite: () => {},
  favouriteChannels: new Set(),
  toggleFavouriteChannel: () => {},
  view: "list",
  setView: () => {},
  modules: FALLBACK_MODULES,
  bar: defaultPlaces(FALLBACK_MODULES),
  setBar: () => {},
});

type CatalogueProviderProps = {
  /** What was read from the store at start. */
  initial: StoredCatalogue;
  store: KeyValueStore;
  /** Replaces the global `fetch`, so tests never reach the network. */
  fetchFunction?: FetchFunction;
  children: ReactNode;
};

/** Loads the services of a department that the app can show. */
async function loadVisibleServices(
  backend: string | null,
  departmentId: string,
  fetchFunction?: FetchFunction,
): Promise<DataResult<Service[]>> {
  const result = await loadServices(backend, departmentId, fetchFunction);
  return result.source === "error" ? result : { ...result, data: visibleServices(result.data) };
}

/** The loaded services with those of the app, or the load itself while it loads or failed. */
function withAppServicesIn(
  result: DataResult<Service[]> | "loading",
): DataResult<Service[]> | "loading" {
  return result === "loading" || result.source === "error"
    ? result
    : { ...result, data: withAppServices(result.data) };
}

/** Adds an id to a list of favourites, or takes it away. */
function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

/**
 * Shares the services and the channels of the chosen department, and what the user keeps of them
 * on the device: the favourite services and links, the view of Services and the bottom bar. Each
 * change is stored at once. Both lists are loaded at start and kept on the device too, so a
 * backend that does not answer later still leaves them to use, as a saved copy.
 */
export function CatalogueProvider({
  initial,
  store,
  fetchFunction,
  children,
}: CatalogueProviderProps) {
  const { result: catalogue, reload } = useDepartmentData(loadVisibleServices, fetchFunction, {
    store,
    kind: "services",
  });
  // The services of the app are added here rather than when loading, so a copy saved by an older
  // version of the app lists them too.
  const services = useMemo(() => withAppServicesIn(catalogue), [catalogue]);
  const { result: channels, reload: reloadChannels } = useDepartmentData(
    loadChannels,
    fetchFunction,
    { store, kind: "channels" },
  );
  const [favourites, setFavourites] = useState(initial.favourites);
  const [favouriteChannels, setFavouriteChannels] = useState(initial.favouriteChannels);
  const [view, setViewState] = useState(initial.view);
  const [storedBar, setStoredBar] = useState(initial.bar);
  const loaded = loadedData(services);
  const modules = loaded === null ? FALLBACK_MODULES : availableModules(loaded);
  const favouriteSet = new Set(favourites);
  const bar = barPlaces(storedBar, favouriteSet, loaded ?? [], modules);

  function storeBar(next: string[] | null) {
    setStoredBar(next);
    if (next !== null) {
      // A failed save is not shown: the choice still applies until the app is closed.
      saveBar(store, next).catch(() => {});
    }
  }

  function toggleFavourite(service: Service) {
    const removing = favourites.includes(service.id);
    const next = toggleId(favourites, service.id);
    setFavourites(next);
    saveFavourites(store, next).catch(() => {});
    if (removing) {
      storeBar(withoutService(storedBar, service, modules));
    }
  }

  function toggleFavouriteChannel(channel: Channel) {
    const next = toggleId(favouriteChannels, channel.id);
    setFavouriteChannels(next);
    saveFavouriteChannels(store, next).catch(() => {});
  }

  function setView(next: ServiceView) {
    setViewState(next);
    saveServiceView(store, next).catch(() => {});
  }

  return (
    <CatalogueContext
      value={{
        services,
        reload,
        channels,
        reloadChannels,
        favourites: favouriteSet,
        toggleFavourite,
        favouriteChannels: new Set(favouriteChannels),
        toggleFavouriteChannel,
        view,
        setView,
        modules,
        bar,
        setBar: (edited) => storeBar(storedAfterEdit(storedBar, bar, edited)),
      }}
    >
      {children}
    </CatalogueContext>
  );
}

/** The services of the chosen department, the favourites, the view and the bottom bar. */
export function useCatalogue(): CatalogueContextValue {
  return use(CatalogueContext);
}

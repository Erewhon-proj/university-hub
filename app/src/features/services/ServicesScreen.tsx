import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Service } from "../../lib/api/catalogue";
import type { ServiceView } from "../../lib/storage/catalogueStorage";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { CategorySheet } from "../../ui/CategorySheet";
import { FilterButton, FilterRow, IconToggle, SearchBox, StarToggle } from "../../ui/FilterRow";
import { FadeIn } from "../../ui/FadeIn";
import { InfoSheet } from "../../ui/InfoSheet";
import { LoadedData } from "../../ui/LoadedData";
import { Screen } from "../../ui/Screen";
import { InfoShortcut } from "../info/InfoShortcut";
import { BarPanel } from "./BarPanel";
import { useCatalogue } from "./CatalogueContext";
import {
  CATEGORY_COLORS,
  filterServices,
  type IconName,
  loadedData,
  loadedServices,
  matchesServiceSearch,
  NO_SERVICE_FILTER,
  SERVICE_CATEGORIES,
  type ServiceFilters,
  toggleAllCategories,
  toggleCategory,
} from "./catalogueRules";
import { ServiceEntry } from "./ServiceEntry";
import { ServiceDetails, ServiceSummary } from "./ServiceInfo";
import { useServiceOpener } from "./useServiceOpener";
import { ViewSwitch } from "./ViewSwitch";

type OpenSheet = "category" | "bar" | null;

const SERVICE_VIEWS = ["list", "grid"] as const satisfies readonly ServiceView[];

const SERVICE_VIEW_ICONS: Record<ServiceView, IconName> = {
  list: "list-outline",
  grid: "grid-outline",
};

/**
 * The services of the chosen department. The search, the filters, the button that edits the bar,
 * the count and the switch between list and grid stay in place at the top; under them scroll the
 * contacts card and the services.
 */
export function ServicesScreen() {
  const texts = useTexts();
  const { services, reload, favourites, view, setView } = useCatalogue();
  // The search and the filters are not stored: they start empty each time the screen opens.
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ServiceFilters>(NO_SERVICE_FILTER);
  const [open, setOpen] = useState<OpenSheet>(null);
  const [shown, setShown] = useState<Service | null>(null);
  const close = () => setOpen(null);

  const found = filterServices(loadedServices(services), filters, favourites).filter((service) =>
    matchesServiceSearch(service, query),
  );
  const someCategories =
    filters.categories.length === SERVICE_CATEGORIES.length
      ? null
      : String(filters.categories.length);

  const header = (
    <>
      <SearchBox label={texts.services.search} query={query} onChange={setQuery} />
      <FilterRow>
        <StarToggle
          label={texts.services.favouritesOnly}
          on={filters.favouritesOnly}
          onPress={() => setFilters({ ...filters, favouritesOnly: !filters.favouritesOnly })}
        />
        <IconToggle
          label={texts.services.officialOnly}
          on={filters.officialOnly}
          icons={{ on: "checkmark-circle", off: "checkmark-circle-outline" }}
          onPress={() => setFilters({ ...filters, officialOnly: !filters.officialOnly })}
        />
        <FilterButton
          name={texts.services.category}
          value={someCategories}
          onPress={() => setOpen("category")}
        />
        <FilterButton
          name={texts.services.bar}
          value={null}
          icon="options-outline"
          label={texts.services.editBar}
          onPress={() => setOpen("bar")}
        />
      </FilterRow>
      {loadedData(services) !== null && (
        <Toolbar count={found.length} view={view} onViewChange={setView} />
      )}
    </>
  );

  return (
    <Screen
      title={texts.tabs.services}
      header={header}
      overlay={
        shown !== null && (
          <InfoSheet
            visible
            onClose={() => setShown(null)}
            summary={<ServiceSummary service={shown} />}
            details={<ServiceDetails service={shown} />}
          />
        )
      }
    >
      <View style={styles.page}>
        <InfoShortcut />
        <LoadedData result={services} onRetry={reload}>
          {() => (
            // The list fades in again when the view or a filter changes, not at each letter typed.
            <FadeIn key={`${view}|${String(filters.favouritesOnly)}|${filters.categories.join()}`}>
              <ServiceList services={found} onInfo={setShown} />
            </FadeIn>
          )}
        </LoadedData>
      </View>
      <CategorySheet
        visible={open === "category"}
        onClose={close}
        title={texts.services.category}
        categories={SERVICE_CATEGORIES}
        labels={texts.services.categories}
        colors={CATEGORY_COLORS}
        chosen={filters.categories}
        onToggle={(category) =>
          setFilters({
            ...filters,
            categories: toggleCategory(filters.categories, category, SERVICE_CATEGORIES),
          })
        }
        onToggleAll={() =>
          setFilters({
            ...filters,
            categories: toggleAllCategories(filters.categories, SERVICE_CATEGORIES),
          })
        }
        texts={texts.services}
      />
      <BarPanel visible={open === "bar"} onClose={close} />
    </Screen>
  );
}

/** The number of services found, and the switch between list and grid. */
function Toolbar({
  count,
  view,
  onViewChange,
}: {
  count: number;
  view: ServiceView;
  onViewChange: (view: ServiceView) => void;
}) {
  const texts = useTexts();
  const { colors } = useTheme();
  return (
    <View style={styles.toolbar}>
      <Text role="status" style={[styles.count, { color: colors.muted }]}>
        {texts.services.count(count)}
      </Text>
      <ViewSwitch
        views={SERVICE_VIEWS}
        icons={SERVICE_VIEW_ICONS}
        labels={texts.services.views}
        label={texts.services.view}
        view={view}
        onChange={onViewChange}
      />
    </View>
  );
}

/** The services found, as a list or as a grid. */
function ServiceList({
  services,
  onInfo,
}: {
  services: Service[];
  onInfo: (service: Service) => void;
}) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { favourites, toggleFavourite, view } = useCatalogue();
  const { openService, isLocked, accessSheet } = useServiceOpener();
  return (
    <>
      {services.length === 0 ? (
        <Text style={[styles.empty, { color: colors.muted }]}>{texts.services.empty}</Text>
      ) : (
        <View style={view === "grid" ? styles.grid : styles.list}>
          {services.map((service) => (
            <ServiceEntry
              key={service.id}
              service={service}
              layout={view}
              starred={favourites.has(service.id)}
              locked={isLocked(service)}
              onOpen={() => openService(service)}
              onStar={() => toggleFavourite(service)}
              onInfo={() => onInfo(service)}
            />
          ))}
        </View>
      )}
      {accessSheet}
    </>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12, marginTop: 4 },
  toolbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  count: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  list: { gap: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  empty: { fontFamily: fontFamily.regular, fontSize: 15 },
});

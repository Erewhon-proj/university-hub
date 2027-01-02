import { Ionicons } from "@expo/vector-icons";
import { usePathname, type Href } from "expo-router";
import { TabTrigger } from "expo-router/ui";
import { useEffect, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";

import {
  BAR_GAP,
  dragOffset,
  EDIT_PLACE,
  nextPage,
  openButton,
  placeButton,
  type PlaceId,
  pageLeft,
  PAGE_SIZE,
  pages,
  pageShowing,
  placeModule,
  placeServiceId,
  type BarEntry,
} from "../features/services/bar";
import { BarPanel, usePlaceName } from "../features/services/BarPanel";
import {
  CATEGORY_COLORS,
  loadedServices,
  moduleService,
} from "../features/services/catalogueRules";
import { useCatalogue } from "../features/services/CatalogueContext";
import { useServiceOpener } from "../features/services/useServiceOpener";
import type { Service } from "../lib/api/catalogue";
import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { useNativeDriver } from "../ui/animation";
import { PressableScale } from "../ui/PressableScale";
import { BAR_GLYPH_SIZE, BAR_ICON_SIZE, PlaceButton } from "./PlaceButton";
import { TabButton } from "./TabButton";
import { fixedTabs, moduleTabs, type Tab } from "./tabs";
import { useBarHighlight } from "./useBarHighlight";

/**
 * The buttons of the bottom bar: Home and Services, then one page of the places the user chose,
 * three at a time, and the dots of the pages. The pages sit side by side in a strip: a sideways
 * swipe drags it with the finger, so the next page comes into sight beside the one leaving.
 * The last place is "Edit", which opens the bar panel. A pill slides under the tab that is open.
 *
 * Outside the tabs, as in the in-app browser, `onTab` opens the page of a tab in their place,
 * and `shownPlace`, the place on screen if the bar holds it, is shown open in place of a tab.
 */
export function BarPlaces({ onTab, shownPlace = null }: BarPlacesProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { bar, services } = useCatalogue();
  // Outside the tabs the bar opens on the page of the place on screen.
  const [chosenPage, setPage] = useState(() =>
    shownPlace === null ? 0 : (placeButton(pages(bar), shownPlace)?.page ?? 0),
  );
  const [panelOpen, setPanelOpen] = useState(false);
  const split = pages(bar);
  // The bar may have fewer pages than before, after a place was taken away.
  const page = Math.min(chosenPage, split.length - 1);

  // Where the strip of pages sits: the page shown, moved by the finger during a swipe.
  const [position] = useState(() => new Animated.Value(0));
  const [width, setWidth] = useState(0);

  // The strip slides to the page shown whenever it changes, or the places are laid out again.
  useEffect(() => {
    Animated.spring(position, {
      toValue: pageLeft(page, width),
      useNativeDriver,
      bounciness: 4,
      speed: 14,
    }).start();
  }, [position, page, width]);

  function settle() {
    Animated.spring(position, {
      toValue: pageLeft(page, width),
      useNativeDriver,
      bounciness: 4,
    }).start();
  }

  function goTo(next: number) {
    if (next === page) {
      settle();
    } else {
      setPage(next);
    }
  }

  // A module opened from elsewhere, such as Services, brings its page of the bar into sight. The
  // page changes while rendering, as React advises for state that follows a value it is given.
  const pathname = usePathname();
  const [followedPath, setFollowedPath] = useState(pathname);
  if (pathname !== followedPath) {
    setFollowedPath(pathname);
    setPage(pageShowing(split, pathname, page));
  }

  // Made again at each render, so it reads the current page. Nothing renders during a swipe.
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) =>
      Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderMove: (_event, gesture) =>
      position.setValue(pageLeft(page, width) + dragOffset(page, split.length, gesture.dx)),
    onPanResponderRelease: (_event, gesture) => goTo(nextPage(page, split.length, gesture.dx)),
    // Another view took the touch, such as a scroll: the places go back in place.
    onPanResponderTerminate: settle,
  });

  const [fixedWidth, setFixedWidth] = useState(0);
  // Outside the tabs no tab is open: the place on screen is, if any.
  const fixedHrefs = fixedTabs.map((tab) => String(tab.href));
  const open =
    onTab === undefined
      ? openButton(fixedHrefs, split, pathname)
      : shownPlace === null
        ? null
        : placeButton(split, shownPlace);
  const openEntry = open?.zone === "places" ? split[open.page][open.index] : null;
  const openModule = openEntry === null || openEntry === EDIT_PLACE ? null : placeModule(openEntry);
  const openService =
    openModule === null ? null : moduleService(loadedServices(services), openModule);
  const { pill } = useBarHighlight(
    open,
    { fixedCount: fixedTabs.length, fixedWidth, pageWidth: width, position },
    openService === null ? colors.activeBackground : CATEGORY_COLORS[openService.category],
  );

  return (
    <View style={styles.root}>
      <View style={styles.buttons}>
        {pill}
        <View
          onLayout={(event) => setFixedWidth(event.nativeEvent.layout.width)}
          style={[styles.fixed, { flex: fixedTabs.length }]}
        >
          {fixedTabs.map((tab) => (
            <TabLink key={tab.route} tab={tab} onTab={onTab} />
          ))}
        </View>
        <View
          {...swipe.panHandlers}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={styles.places}
        >
          {/* Every page sits in one strip, each beside the next, as far apart as two places. */}
          <Animated.View style={[styles.strip, { transform: [{ translateX: position }] }]}>
            {split.map((entries, index) => (
              <View
                key={index}
                // A page out of sight is out of reach of screen readers too.
                aria-hidden={index !== page}
                importantForAccessibility={index === page ? "auto" : "no-hide-descendants"}
                style={[styles.page, { width }]}
              >
                {entries.map((entry) => (
                  <BarEntryButton
                    key={entry}
                    entry={entry}
                    onTab={onTab}
                    open={entry === openEntry}
                    onEdit={() => setPanelOpen(true)}
                  />
                ))}
                {/* A short last page keeps the width of each place. */}
                {Array.from({ length: PAGE_SIZE - entries.length }, (_space, spaceIndex) => (
                  <View key={`space-${spaceIndex}`} style={styles.space} />
                ))}
              </View>
            ))}
          </Animated.View>
        </View>
      </View>
      {split.length > 1 && (
        <View style={styles.dots}>
          {split.map((_entries, index) => (
            <PageDot
              key={index}
              label={texts.bar.page(index + 1, split.length)}
              current={index === page}
              onPress={() => goTo(index)}
            />
          ))}
        </View>
      )}
      <BarPanel visible={panelOpen} onClose={() => setPanelOpen(false)} />
    </View>
  );
}

type TabLinkProps = { tab: Tab; service?: Service | null; onTab?: (href: Href) => void };

/** A tab of the bar: it switches tabs, or calls `onTab` outside them. */
function TabLink({ tab, service = null, onTab }: TabLinkProps) {
  if (onTab !== undefined) {
    return <TabButton tab={tab} service={service} onPress={() => onTab(tab.href)} />;
  }
  return (
    // Coming back to a tab opens its first page: a page left open could hold a search or a form
    // that belongs to the degree course chosen before.
    <TabTrigger name={tab.route} resetOnFocus asChild>
      <TabButton tab={tab} service={service} />
    </TabTrigger>
  );
}

type BarEntryButtonProps = {
  entry: BarEntry;
  onTab?: (href: Href) => void;
  /** Whether the place is on screen, as a service in the in-app browser. */
  open: boolean;
  onEdit: () => void;
};

type BarPlacesProps = {
  onTab?: (href: Href) => void;
  shownPlace?: PlaceId | null;
};

/** One place of the bar: the tab of a module, a favourite service, or "Edit". */
function BarEntryButton({ entry, onTab, open, onEdit }: BarEntryButtonProps) {
  const { services } = useCatalogue();
  const loaded = loadedServices(services);
  const name = usePlaceName();
  const { openService, isLocked, accessSheet } = useServiceOpener();
  if (entry === EDIT_PLACE) {
    return <EditButton onPress={onEdit} />;
  }
  const module = placeModule(entry);
  if (module !== null) {
    return (
      <TabLink tab={moduleTabs[module]} service={moduleService(loaded, module)} onTab={onTab} />
    );
  }
  const service = loaded.find((item) => item.id === placeServiceId(entry));
  // The bar holds only services of the catalogue, so this is a catalogue that changed meanwhile.
  if (service === undefined) {
    return null;
  }
  return (
    <>
      <PlaceButton
        service={service}
        name={name(entry)}
        locked={isLocked(service)}
        open={open}
        onPress={() => openService(service)}
      />
      {accessSheet}
    </>
  );
}

function EditButton({ onPress }: { onPress: () => void }) {
  const texts = useTexts();
  const { colors } = useTheme();
  return (
    <PressableScale role="button" aria-label={texts.bar.edit} onPress={onPress} style={styles.edit}>
      <View style={styles.editGlyph}>
        <Ionicons
          name="add-circle-outline"
          size={BAR_GLYPH_SIZE}
          color={colors.muted}
          aria-hidden
        />
      </View>
      <Text style={[styles.editLabel, { color: colors.muted }]}>{texts.bar.edit}</Text>
    </PressableScale>
  );
}

type PageDotProps = { label: string; current: boolean; onPress: () => void };

function PageDot({ label, current, onPress }: PageDotProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-selected={current}
      onPress={onPress}
      hitSlop={8}
      style={[styles.dot, { backgroundColor: current ? colors.activeTint : colors.line }]}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: 4 },
  // It clips the pill when its place scrolls past the end of the bar.
  buttons: { flexDirection: "row", gap: BAR_GAP, overflow: "hidden" },
  // The pages slide inside it, so a page on its way out is not drawn over Home and Services.
  fixed: { flexDirection: "row", gap: BAR_GAP },
  places: { flex: PAGE_SIZE, overflow: "hidden" },
  strip: { flex: 1, flexDirection: "row", gap: BAR_GAP },
  page: { flexDirection: "row", gap: BAR_GAP },
  space: { flex: 1 },
  edit: { flex: 1, alignItems: "center", paddingVertical: 4, gap: 2, borderRadius: 22 },
  editGlyph: { height: BAR_ICON_SIZE, justifyContent: "center" },
  editLabel: { fontFamily: fontFamily.semiBold, fontSize: 12 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, paddingBottom: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});

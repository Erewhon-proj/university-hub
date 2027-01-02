import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Channel, ChannelCategory } from "../../lib/api/catalogue";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { CategorySheet } from "../../ui/CategorySheet";
import { FilterButton, FilterRow, IconToggle, SearchBox, StarToggle } from "../../ui/FilterRow";
import { InfoButton, InfoSheet } from "../../ui/InfoSheet";
import { LoadedData } from "../../ui/LoadedData";
import { PressableScale } from "../../ui/PressableScale";
import { Screen } from "../../ui/Screen";
import { useOpener } from "../opening/OpenerContext";
import { channelOpening } from "../opening/opening";
import {
  CHANNEL_CATEGORIES,
  CHANNEL_CATEGORY_COLORS,
  filterChannels,
  matchesChannelSearch,
  NO_CHANNEL_FILTER,
  type ChannelFilters,
  toggleAllCategories,
  toggleCategory,
} from "../services/catalogueRules";
import { useCatalogue } from "../services/CatalogueContext";
import { FavouriteStar } from "../services/FavouriteStar";
import { ChannelDetails, ChannelSummary, OfficialMark } from "../services/ServiceInfo";
import { useCatalogueText } from "../services/useCatalogueText";
import { useModuleInfo } from "../services/useModuleInfo";
import { ChannelIcon } from "./ChannelIcon";

/** The sites, channels and profiles of the department and the university, by category. */
export function ChannelsScreen() {
  const texts = useTexts();
  const { channels, reloadChannels: reload, favouriteChannels } = useCatalogue();
  const info = useModuleInfo("channels");
  // The search and the filter are not stored: they start empty each time the screen opens.
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ChannelFilters>(NO_CHANNEL_FILTER);
  const { categories } = filters;
  const setCategories = (next: readonly ChannelCategory[]) =>
    setFilters({ ...filters, categories: next });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shown, setShown] = useState<Channel | null>(null);
  const someCategories =
    categories.length === CHANNEL_CATEGORIES.length ? null : String(categories.length);
  return (
    <Screen
      title={texts.channels.title}
      info={info}
      header={
        <>
          <SearchBox label={texts.channels.search} query={query} onChange={setQuery} />
          <FilterRow>
            <StarToggle
              label={texts.services.favouritesOnly}
              on={filters.favouritesOnly}
              onPress={() => setFilters({ ...filters, favouritesOnly: !filters.favouritesOnly })}
            />
            <IconToggle
              label={texts.channels.officialOnly}
              on={filters.officialOnly}
              icons={{ on: "checkmark-circle", off: "checkmark-circle-outline" }}
              onPress={() => setFilters({ ...filters, officialOnly: !filters.officialOnly })}
            />
            <FilterButton
              name={texts.services.category}
              value={someCategories}
              onPress={() => setSheetOpen(true)}
            />
          </FilterRow>
        </>
      }
      overlay={
        shown !== null && (
          <InfoSheet
            visible
            onClose={() => setShown(null)}
            summary={<ChannelSummary channel={shown} />}
            details={<ChannelDetails channel={shown} />}
          />
        )
      }
    >
      <View style={styles.page}>
        <LoadedData result={channels} onRetry={reload}>
          {(data) => (
            <ChannelList
              channels={filterChannels(data, filters, favouriteChannels).filter((channel) =>
                matchesChannelSearch(channel, query),
              )}
              onInfo={setShown}
            />
          )}
        </LoadedData>
      </View>
      <CategorySheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={texts.services.category}
        categories={CHANNEL_CATEGORIES}
        labels={texts.channels.categories}
        colors={CHANNEL_CATEGORY_COLORS}
        chosen={categories}
        onToggle={(category) =>
          setCategories(toggleCategory(categories, category, CHANNEL_CATEGORIES))
        }
        onToggleAll={() => setCategories(toggleAllCategories(categories, CHANNEL_CATEGORIES))}
        texts={texts.services}
      />
    </Screen>
  );
}

function ChannelList({
  channels,
  onInfo,
}: {
  channels: Channel[];
  onInfo: (channel: Channel) => void;
}) {
  const texts = useTexts();
  const { colors } = useTheme();
  return channels.length === 0 ? (
    <Text style={[styles.empty, { color: colors.muted }]}>{texts.channels.empty}</Text>
  ) : (
    <View style={styles.list}>
      {channels.map((channel) => (
        <ChannelRow key={channel.id} channel={channel} onInfo={() => onInfo(channel)} />
      ))}
    </View>
  );
}

function ChannelRow({ channel, onInfo }: { channel: Channel; onInfo: () => void }) {
  const texts = useTexts();
  const { colors } = useTheme();
  const read = useCatalogueText();
  const { open } = useOpener();
  const { favouriteChannels, toggleFavouriteChannel } = useCatalogue();
  const name = read(channel.name);
  const platform = texts.channels.platforms[channel.platform];
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <PressableScale
        role="button"
        aria-label={`${name}, ${platform}`}
        onPress={() =>
          open(channelOpening(channel), {
            summary: <ChannelSummary channel={channel} />,
            details: <ChannelDetails channel={channel} />,
          })
        }
        style={styles.open}
      >
        <ChannelIcon channel={channel} />
        <View style={styles.text}>
          <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
          <Text style={[styles.meta, { color: colors.muted }]}>
            {`${platform} · ${texts.channels.runBy(channel.maintainer)}`}
          </Text>
          {channel.official && <OfficialMark />}
        </View>
      </PressableScale>
      <FavouriteStar
        starred={favouriteChannels.has(channel.id)}
        onPress={() => toggleFavouriteChannel(channel)}
        name={name}
      />
      <InfoButton onPress={onInfo} name={name} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12, marginTop: 4 },
  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  open: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  text: { flex: 1, gap: 4, alignItems: "flex-start" },
  name: { flexShrink: 1, fontFamily: fontFamily.semiBold, fontSize: 16 },
  meta: { fontFamily: fontFamily.regular, fontSize: 13 },
  empty: { fontFamily: fontFamily.regular, fontSize: 15 },
});

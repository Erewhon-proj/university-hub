import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Platform, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { NewsFeed, NewsItem } from "../../lib/api/news";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { DemoLabel } from "../../ui/DemoLabel";
import { ErrorBox } from "../../ui/ErrorBox";
import { ListScreen } from "../../ui/ListScreen";
import { LoadingText } from "../../ui/LoadingText";
import { TAB_BAR_SPACE } from "../../ui/Screen";
import { dayUnlessToday, timeOfDay } from "./dates";
import { visibleNews } from "./filters";
import { useNews } from "./NewsContext";
import { NewsFilterBar } from "./NewsFilterBar";
import { NewsRow } from "./NewsRow";
import { PressableScale } from "../../ui/PressableScale";

/**
 * The news of the chosen department, under a search bar and filters that stay in place. With
 * "★ Salvate" on, the saved news are listed from the phone, also while the backend fails.
 */
export function NewsScreen() {
  const texts = useTexts();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { result, failed, reload, filters, resetFilters, saved } = useNews();
  // The search is not stored: it starts empty each time the screen opens.
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);

  const header = (
    <>
      <NewsFilterBar
        query={query}
        onQueryChange={setQuery}
        savedOnly={savedOnly}
        onSavedOnlyChange={setSavedOnly}
      />
      {!savedOnly && result !== undefined && result.source !== "error" && (
        <CollectedLine feed={result.data} demo={result.source === "demo"} onRefresh={reload} />
      )}
      {!savedOnly && failed.length > 0 && (
        <View style={styles.collected}>
          <Text role="alert" style={[styles.collectedText, { color: colors.ink }]}>
            {texts.news.notLoaded(failed.map(({ shortName }) => shortName).join(", "))}
          </Text>
          <PressableScale
            role="button"
            onPress={reload}
            style={[styles.clear, { backgroundColor: colors.activeBackground }]}
          >
            <Text style={[styles.clearText, { color: colors.activeTint }]}>
              {texts.dataSource.retry}
            </Text>
          </PressableScale>
        </View>
      )}
    </>
  );

  const loaded = result !== undefined && result.source !== "error" ? result.data.news : null;
  const items = savedOnly ? saved : loaded;

  return (
    <ListScreen title={texts.tabs.news} header={header}>
      {items === null ? (
        <View style={styles.list}>
          {result === undefined ? <LoadingText /> : <ErrorBox onRetry={reload} />}
        </View>
      ) : (
        <FlatList
          data={visibleNews({ items, filters, query, savedOnly, now: new Date() })}
          keyExtractor={(item) => item.url}
          renderItem={({ item }) => <NewsRow item={item} onOpen={open} />}
          contentContainerStyle={[styles.list, { paddingBottom: TAB_BAR_SPACE + insets.bottom }]}
          // Pull to refresh does not work on web, where the ↻ button reloads.
          refreshControl={
            Platform.OS === "web" || savedOnly ? undefined : (
              <RefreshControl refreshing={false} onRefresh={reload} />
            )
          }
          ListEmptyComponent={
            savedOnly && saved.length === 0 ? (
              <Text style={[styles.message, { color: colors.muted }]}>{texts.news.noSaved}</Text>
            ) : (
              <View style={styles.empty}>
                <Text style={[styles.message, { color: colors.muted }]}>
                  {texts.news.noResults}
                </Text>
                <PressableScale
                  role="button"
                  onPress={() => {
                    setQuery("");
                    resetFilters();
                  }}
                  style={[styles.clear, { backgroundColor: colors.activeBackground }]}
                >
                  <Text style={[styles.clearText, { color: colors.activeTint }]}>
                    {texts.news.clearAll}
                  </Text>
                </PressableScale>
              </View>
            )
          }
        />
      )}
    </ListScreen>
  );
}

function open(item: NewsItem) {
  router.push({ pathname: "/news-item", params: { url: item.url } });
}

type CollectedLineProps = { feed: NewsFeed; demo: boolean; onRefresh: () => void };

/** How many news were loaded and when the backend last read the sources, with a button that
 * loads the news again. */
function CollectedLine({ feed, demo, onRefresh }: CollectedLineProps) {
  const texts = useTexts();
  const { language } = useSettings();
  const { colors } = useTheme();
  return (
    <View style={styles.collected}>
      {demo && <DemoLabel />}
      <Text style={[styles.collectedText, { color: colors.muted }]}>
        {feed.collectedAt === null
          ? texts.news.collecting
          : texts.news.collected(
              feed.news.length,
              timeOfDay(feed.collectedAt, language),
              dayUnlessToday(feed.collectedAt, new Date(), language),
            )}
      </Text>
      <PressableScale
        role="button"
        aria-label={texts.news.refresh}
        hitSlop={8}
        onPress={onRefresh}
        style={styles.refresh}
      >
        <Text style={[styles.refreshText, { color: colors.activeTint }]}>↻</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  empty: { gap: 12 },
  message: { fontFamily: fontFamily.regular, fontSize: 15 },
  clear: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  clearText: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  collected: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 4 },
  collectedText: { flex: 1, fontFamily: fontFamily.regular, fontSize: 13 },
  refresh: { paddingHorizontal: 6 },
  refreshText: { fontFamily: fontFamily.bold, fontSize: 20 },
});

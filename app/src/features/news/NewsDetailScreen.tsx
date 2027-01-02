import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { BackHandler, Linking, StyleSheet, Text, View } from "react-native";

import type { NewsItem } from "../../lib/api/news";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Screen } from "../../ui/Screen";
import { SheetButton } from "../../ui/Sheet";
import { useNews } from "./NewsContext";
import { NewsMeta, StarButton } from "./NewsParts";
import { PressableScale } from "../../ui/PressableScale";

/** One news item whole, found by its address among the loaded and the saved news. */
export function NewsDetailScreen() {
  const texts = useTexts();
  const { colors } = useTheme();
  const { url } = useLocalSearchParams<{ url?: string }>();
  const item = useNews().find(url ?? "");

  // The back gesture of Android too goes to the list, but only while this page is shown: the
  // pages of the tabs stay mounted when another tab is opened.
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener("hardwareBackPress", () => {
        backToList();
        return true;
      });
      return () => listener.remove();
    }, []),
  );

  return (
    <Screen title={texts.tabs.news} onBack={backToList}>
      {item === null ? (
        <Text style={[styles.text, { color: colors.muted }]}>{texts.news.notFound}</Text>
      ) : (
        <NewsDetail item={item} />
      )}
    </Screen>
  );
}

/**
 * The detail is a page of the tabs, where going back would open the first tab, Home: it goes back
 * to the list it opens from.
 */
function backToList() {
  router.navigate("/news");
}

/**
 * Opens a link of a news item. A phone with no app for it, such as a `mailto:` link without a
 * mail app, does nothing, and the page stays as it is.
 */
function openLink(url: string) {
  Linking.openURL(url).catch(() => {});
}

function NewsDetail({ item }: { item: NewsItem }) {
  const texts = useTexts();
  const { colors } = useTheme();
  return (
    <View style={styles.detail}>
      <View style={styles.top}>
        <View style={styles.topText}>
          <NewsMeta item={item} />
          {item.author !== null && (
            <Text style={[styles.author, { color: colors.muted }]}>
              {texts.news.signedBy(item.author)}
            </Text>
          )}
        </View>
        <StarButton item={item} />
      </View>
      <Text role="heading" style={[styles.title, { color: colors.ink }]}>
        {item.title}
      </Text>
      {item.paragraphs.length === 0 && (
        // A teacher notice comes without its text, which may list students with their marks.
        <Text style={[styles.text, { color: colors.muted }]}>{texts.news.onlyOnTheSite}</Text>
      )}
      {item.paragraphs.map((paragraph, index) => (
        <Text key={index} style={[styles.text, { color: colors.ink }]}>
          {paragraph}
        </Text>
      ))}
      {item.links.length > 0 && (
        <View style={[styles.links, { backgroundColor: colors.surface }]}>
          {item.links.map((link) => (
            <PressableScale
              key={link.url}
              role="link"
              onPress={() => openLink(link.url)}
              style={styles.link}
            >
              <Text style={[styles.linkText, { color: colors.activeTint }]}>{link.text}</Text>
            </PressableScale>
          ))}
        </View>
      )}
      <SheetButton primary label={texts.news.openOriginal} onPress={() => openLink(item.url)} />
    </View>
  );
}

const styles = StyleSheet.create({
  detail: { gap: 12 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  topText: { flex: 1, gap: 2 },
  author: { fontFamily: fontFamily.regular, fontSize: 13 },
  title: { fontFamily: fontFamily.bold, fontSize: 22 },
  text: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 23 },
  links: { borderRadius: 16, paddingVertical: 4 },
  link: { paddingHorizontal: 14, paddingVertical: 12 },
  linkText: { fontFamily: fontFamily.semiBold, fontSize: 15 },
});

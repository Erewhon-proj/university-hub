import { StyleSheet, Text, View } from "react-native";

import type { NewsItem, NewsType } from "../../lib/api/news";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { useUniversity } from "../../university/UniversityContext";
import { dayAndMonth, publishedDay } from "./dates";
import { useNews } from "./NewsContext";
import { isSaved } from "./saved";
import { sourceLabel } from "./sources";
import { TYPE_COLORS, TYPE_INK } from "./typeColors";
import { PressableScale } from "../../ui/PressableScale";

type NewsMetaProps = {
  item: NewsItem;
  /** Off in the list, where the day is in the badge of the row. */
  withDay?: boolean;
};

/** The type on its colour, then the source and the day of a news item, on one small line. */
export function NewsMeta({ item, withDay = true }: NewsMetaProps) {
  const { language } = useSettings();
  const { colors } = useTheme();
  const { university } = useUniversity();
  const parts = [
    university && sourceLabel(item, university, language),
    withDay ? publishedDay(item.publishedAt, language) : null,
  ];
  return (
    <View style={styles.metaRow}>
      <TypeLabel type={item.type} />
      <Text style={[styles.meta, { color: colors.muted }]}>
        {parts.filter((part) => part !== null).join(" · ")}
      </Text>
    </View>
  );
}

/** The type of a news item on its colour. */
export function TypeLabel({ type }: { type: NewsType }) {
  const texts = useTexts();
  return (
    <Text style={[styles.type, { backgroundColor: TYPE_COLORS[type], color: TYPE_INK }]}>
      {texts.news.types[type]}
    </Text>
  );
}

/** The day of a news item, large, on the colour of its type, as the list starts each row. */
export function DayBadge({ item }: { item: NewsItem }) {
  const { language } = useSettings();
  const [day, month] = dayAndMonth(item.publishedAt, language);
  return (
    <View aria-hidden style={[styles.badge, { backgroundColor: TYPE_COLORS[item.type] }]}>
      <Text style={[styles.badgeDay, { color: TYPE_INK }]}>{day}</Text>
      <Text style={[styles.badgeMonth, { color: TYPE_INK }]}>{month}</Text>
    </View>
  );
}

/** The star that saves a news item on the phone, or removes it from the saved ones. */
export function StarButton({ item }: { item: NewsItem }) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { saved, toggle } = useNews();
  const on = isSaved(saved, item.url);
  return (
    <PressableScale
      role="button"
      aria-label={on ? texts.news.unsave : texts.news.save}
      hitSlop={8}
      onPress={() => toggle(item)}
      style={styles.star}
    >
      <Text style={[styles.starText, { color: on ? colors.activeTint : colors.muted }]}>
        {on ? "★" : "☆"}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  meta: { flexShrink: 1, fontFamily: fontFamily.regular, fontSize: 13 },
  type: {
    borderRadius: 999,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeDay: { fontFamily: fontFamily.bold, fontSize: 19, lineHeight: 22 },
  badgeMonth: { fontFamily: fontFamily.semiBold, fontSize: 12 },
  star: { alignItems: "center", justifyContent: "center", width: 40, height: 40 },
  starText: { fontSize: 24 },
});

import { StyleSheet, Text, View } from "react-native";

import type { NewsItem } from "../../lib/api/news";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { useUniversity } from "../../university/UniversityContext";
import { fullDay, localDayOf } from "./dates";
import { DayBadge, NewsMeta, StarButton } from "./NewsParts";
import { sourceLabel } from "./sources";
import { PressableScale } from "../../ui/PressableScale";

type NewsRowProps = {
  item: NewsItem;
  onOpen: (item: NewsItem) => void;
};

/**
 * One news item of the list: its day on the colour of its type, the type and the source, the
 * title, the start of the text and the star.
 */
export function NewsRow({ item, onOpen }: NewsRowProps) {
  const texts = useTexts();
  const { language } = useSettings();
  const { colors } = useTheme();
  const { university } = useUniversity();
  // A screen reader reads the label of the button, not what is drawn in it.
  const label = [
    item.title,
    texts.news.types[item.type],
    university && sourceLabel(item, university, language),
    fullDay(localDayOf(item.publishedAt), language),
  ]
    .filter((part) => part !== null)
    .join(", ");
  return (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <PressableScale
        role="button"
        aria-label={label}
        onPress={() => onOpen(item)}
        style={styles.button}
      >
        <DayBadge item={item} />
        <View style={styles.body}>
          <NewsMeta item={item} withDay={false} />
          <Text style={[styles.title, { color: colors.ink }]}>{item.title}</Text>
          {item.paragraphs.length > 0 && (
            <Text numberOfLines={2} style={[styles.text, { color: colors.muted }]}>
              {item.paragraphs.join(" ")}
            </Text>
          )}
        </View>
      </PressableScale>
      <StarButton item={item} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", borderRadius: 16, padding: 12, gap: 4 },
  button: { flex: 1, flexDirection: "row", alignItems: "flex-start", gap: 12 },
  body: { flex: 1, gap: 4 },
  title: { fontFamily: fontFamily.bold, fontSize: 16 },
  text: { fontFamily: fontFamily.regular, fontSize: 14 },
});

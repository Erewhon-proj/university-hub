import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { periodSummary } from "./dates";
import { ALL_TYPES } from "./filters";
import { useNews } from "./NewsContext";
import { PeriodSheet } from "./PeriodSheet";
import { SourceSheet } from "./SourceSheet";
import { TypeSheet } from "./TypeSheet";
import { PressableScale } from "../../ui/PressableScale";

type NewsFilterBarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  savedOnly: boolean;
  onSavedOnlyChange: (savedOnly: boolean) => void;
};

type OpenSheet = "source" | "type" | "period" | null;

/**
 * The search bar and, under it, one row: the star that lists only the saved news, then the
 * three filter buttons, each opening its sheet. The row never scrolls.
 */
export function NewsFilterBar({
  query,
  onQueryChange,
  savedOnly,
  onSavedOnlyChange,
}: NewsFilterBarProps) {
  const texts = useTexts();
  const { language } = useSettings();
  const { colors } = useTheme();
  const { filters } = useNews();
  const [open, setOpen] = useState<OpenSheet>(null);
  const close = () => setOpen(null);

  const names = texts.news.filters;
  const typeCount = filters.types.length === ALL_TYPES.length ? null : filters.types.length;
  const period = periodSummary(filters.period, texts.news, language);

  return (
    <View style={styles.bar}>
      <TextInput
        role="searchbox"
        aria-label={texts.news.search}
        placeholder={texts.news.search}
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={onQueryChange}
        autoCorrect={false}
        style={[
          styles.search,
          { color: colors.ink, borderColor: colors.line, backgroundColor: colors.surface },
        ]}
      />
      <View style={styles.row}>
        <SavedToggle on={savedOnly} onPress={() => onSavedOnlyChange(!savedOnly)} />
        <FilterButton
          name={names.source}
          value={String(filters.sources.length)}
          onPress={() => setOpen("source")}
        />
        <FilterButton
          name={names.type}
          value={typeCount === null ? null : String(typeCount)}
          onPress={() => setOpen("type")}
        />
        <FilterButton name={names.period} value={period} onPress={() => setOpen("period")} />
      </View>
      <SourceSheet visible={open === "source"} onClose={close} />
      <TypeSheet visible={open === "type"} onClose={close} />
      <PeriodSheet visible={open === "period"} onClose={close} />
    </View>
  );
}

type FilterButtonProps = {
  name: string;
  /** What is chosen, in short, or `null` when the filter lets every news item through. */
  value: string | null;
  onPress: () => void;
};

/**
 * A button that opens the sheet of a filter. The three share one row, so a long text is cut on
 * screen, while a screen reader reads it whole.
 */
function FilterButton({ name, value, onPress }: FilterButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      role="button"
      aria-label={value === null ? name : `${name}: ${value}`}
      onPress={onPress}
      style={[styles.button, { borderColor: colors.line, backgroundColor: colors.surface }]}
    >
      <Text numberOfLines={1} style={[styles.buttonText, { color: colors.ink }]}>
        {value === null ? `${name} ▾` : `${name} ${value} ▾`}
      </Text>
    </PressableScale>
  );
}

/** The star at the start of the row: when on, only the saved news are listed. */
function SavedToggle({ on, onPress }: { on: boolean; onPress: () => void }) {
  const texts = useTexts();
  const { colors } = useTheme();
  return (
    <PressableScale
      role="button"
      aria-label={texts.news.filters.saved}
      aria-selected={on}
      onPress={onPress}
      style={[
        styles.star,
        { borderColor: colors.line },
        { backgroundColor: on ? colors.activeBackground : colors.surface },
      ]}
    >
      <Text style={[styles.starText, { color: on ? colors.activeTint : colors.muted }]}>
        {on ? "★" : "☆"}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  bar: { gap: 10, paddingBottom: 8 },
  search: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fontFamily.regular,
    fontSize: 16,
  },
  row: { flexDirection: "row", gap: 6 },
  button: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  buttonText: { fontFamily: fontFamily.semiBold, fontSize: 13 },
  star: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 18,
  },
  starText: { fontSize: 20 },
});

import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Animated, StyleSheet, Text, TextInput, View } from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { usePop } from "./animation";
import { PressableScale } from "./PressableScale";

type SearchBoxProps = { label: string; query: string; onChange: (query: string) => void };

/** The search field over a list. */
export function SearchBox({ label, query, onChange }: SearchBoxProps) {
  const { colors } = useTheme();
  return (
    <TextInput
      role="searchbox"
      aria-label={label}
      placeholder={label}
      placeholderTextColor={colors.muted}
      value={query}
      onChangeText={onChange}
      autoCorrect={false}
      style={[
        styles.search,
        { color: colors.ink, borderColor: colors.line, backgroundColor: colors.surface },
      ]}
    />
  );
}

/** One row of filter buttons that never scrolls: each button shares its width. */
export function FilterRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

type FilterButtonProps = {
  name: string;
  /** What is chosen, in short, or `null` when the filter lets everything through. */
  value: string | null;
  /** Shown before the name in place of the arrow after it, for a button that is not a filter. */
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** The name for screen readers, when it says more than the button shows. */
  label?: string;
  onPress: () => void;
};

/**
 * A button of the filter row, which opens a sheet. A long text is cut on screen, while a screen
 * reader reads it whole.
 */
export function FilterButton({ name, value, icon, label, onPress }: FilterButtonProps) {
  const { colors } = useTheme();
  const shown = value === null ? name : `${name} ${value}`;
  return (
    <PressableScale
      role="button"
      aria-label={label ?? (value === null ? name : `${name}: ${value}`)}
      onPress={onPress}
      style={[styles.button, { borderColor: colors.line, backgroundColor: colors.surface }]}
    >
      {icon !== undefined && <Ionicons name={icon} size={16} color={colors.ink} aria-hidden />}
      <Text numberOfLines={1} style={[styles.buttonText, { color: colors.ink }]}>
        {icon === undefined ? `${shown} ▾` : shown}
      </Text>
    </PressableScale>
  );
}

type IconName = ComponentProps<typeof Ionicons>["name"];

type ToggleProps = { label: string; on: boolean; onPress: () => void };

/** The star at the start of the row: when on, only the favourites are listed. */
export function StarToggle(props: ToggleProps) {
  return <IconToggle {...props} icons={{ on: "star", off: "star-outline" }} />;
}

/** A square toggle of the filter row, as the star: its icon is filled when it is on. */
export function IconToggle({
  label,
  on,
  onPress,
  icons,
}: ToggleProps & { icons: { on: IconName; off: IconName } }) {
  const { colors } = useTheme();
  const { scale, pop } = usePop();
  return (
    <PressableScale
      role="button"
      aria-label={label}
      aria-selected={on}
      onPress={() => {
        pop();
        onPress();
      }}
      style={[
        styles.star,
        {
          borderColor: colors.line,
          backgroundColor: on ? colors.activeBackground : colors.surface,
        },
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={on ? icons.on : icons.off}
          size={20}
          color={on ? colors.activeTint : colors.muted}
          aria-hidden
        />
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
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
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  buttonText: { flexShrink: 1, fontFamily: fontFamily.semiBold, fontSize: 13 },
  star: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 18,
  },
});

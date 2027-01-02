import { StyleSheet, Text, View } from "react-native";

import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";

type CheckRowProps = {
  label: string;
  /** `"mixed"` when only some of the entries it groups are chosen. */
  checked: boolean | "mixed";
  /** How many levels the row sits under its group. */
  depth?: number;
  /** A colour shown before the label, such as that of a type of news. */
  swatch?: string;
  onPress: () => void;
};

/** A row with a check box, as the source and type sheets list their choices. */
export function CheckRow({ label, checked, depth = 0, swatch, onPress }: CheckRowProps) {
  const { colors } = useTheme();
  const filled = checked !== false;
  return (
    <PressableScale
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onPress={onPress}
      style={[styles.row, { marginLeft: depth * 24, backgroundColor: colors.surface }]}
    >
      <View
        style={[
          styles.box,
          { borderColor: colors.activeBackground },
          filled && { backgroundColor: colors.activeBackground },
        ]}
      >
        <Text style={[styles.mark, { color: colors.activeTint }]}>
          {checked === "mixed" ? "–" : checked ? "✓" : ""}
        </Text>
      </View>
      {swatch !== undefined && <View style={[styles.swatch, { backgroundColor: swatch }]} />}
      <Text style={[styles.label, { color: colors.ink }]}>{label}</Text>
    </PressableScale>
  );
}

type RadioRowProps = {
  label: string;
  checked: boolean;
  onPress: () => void;
};

/** A row with a round mark, one of a group where a single row is chosen. */
export function RadioRow({ label, checked, onPress }: RadioRowProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      role="radio"
      aria-checked={checked}
      aria-label={label}
      onPress={onPress}
      style={[styles.row, { backgroundColor: colors.surface }]}
    >
      <View style={[styles.box, styles.round, { borderColor: colors.activeBackground }]}>
        {checked && <View style={[styles.dot, { backgroundColor: colors.activeBackground }]} />}
      </View>
      <Text style={[styles.label, { color: colors.ink }]}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  round: { borderRadius: 11 },
  swatch: { width: 14, height: 14, borderRadius: 7 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  mark: { fontFamily: fontFamily.bold, fontSize: 14, lineHeight: 16 },
  label: { flex: 1, fontFamily: fontFamily.regular, fontSize: 16 },
});

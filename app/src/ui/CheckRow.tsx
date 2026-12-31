import { StyleSheet, Text, View } from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { PressableScale } from "./PressableScale";

type CheckRowProps = {
  label: string;
  checked: boolean;
  /** A colour shown before the label, such as that of a category. */
  swatch?: string;
  onPress: () => void;
};

/** A row with a check box, as the sheets of the filters list their choices. */
export function CheckRow({ label, checked, swatch, onPress }: CheckRowProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onPress={onPress}
      style={[styles.row, { backgroundColor: colors.surface }]}
    >
      <View
        style={[
          styles.box,
          { borderColor: colors.activeBackground },
          checked && { backgroundColor: colors.activeBackground },
        ]}
      >
        <Text style={[styles.mark, { color: colors.activeTint }]}>{checked ? "✓" : ""}</Text>
      </View>
      {swatch !== undefined && <View style={[styles.swatch, { backgroundColor: swatch }]} />}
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
  swatch: { width: 14, height: 14, borderRadius: 7 },
  mark: { fontFamily: fontFamily.bold, fontSize: 14, lineHeight: 16 },
  label: { flex: 1, fontFamily: fontFamily.regular, fontSize: 16 },
});

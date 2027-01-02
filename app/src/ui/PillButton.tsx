import { Pressable, StyleSheet, Text } from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

type PillButtonProps = {
  label: string;
  /** What screen readers say, when the label alone is not clear. It starts with the label. */
  name?: string;
  onPress: () => void;
};

/** A small button as wide as its label, for an action beside other content. */
export function PillButton({ label, name = label, onPress }: PillButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      aria-label={name}
      // The button is low: a press just above or below it counts too.
      hitSlop={6}
      onPress={onPress}
      style={[styles.button, { backgroundColor: colors.activeBackground }]}
    >
      <Text style={[styles.label, { color: colors.activeTint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  label: { fontFamily: fontFamily.semiBold, fontSize: 14 },
});

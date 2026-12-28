import { Ionicons } from "@expo/vector-icons";
import type { TabTriggerSlotProps } from "expo-router/ui";
import { Pressable, StyleSheet, Text } from "react-native";

import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import type { Tab } from "./tabs";

// The library types `ref` with the View component type, which Pressable does not accept,
// so it is left out.
type TabButtonProps = Omit<TabTriggerSlotProps, "ref"> & { tab: Tab };

/** One tab of the tab bar: icon above label, highlighted when its screen is open. */
export function TabButton({ tab, isFocused = false, ...pressableProps }: TabButtonProps) {
  const { colors } = useTheme();
  const label = useTexts().tabs[tab.labelKey];
  const tint = isFocused ? colors.activeTint : colors.muted;
  return (
    <Pressable
      {...pressableProps}
      role="tab"
      aria-label={label}
      aria-selected={isFocused}
      style={[styles.tab, isFocused && { backgroundColor: colors.activeBackground }]}
    >
      <Ionicons name={tab.icon} size={22} color={tint} aria-hidden />
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: { flex: 1, alignItems: "center", paddingVertical: 6, borderRadius: 22 },
  label: { fontFamily: fontFamily.semiBold, fontSize: 12 },
});

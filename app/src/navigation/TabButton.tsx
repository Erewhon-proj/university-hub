import { Ionicons } from "@expo/vector-icons";
import type { TabTriggerSlotProps } from "expo-router/ui";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { CATEGORY_INK } from "../features/services/catalogueRules";
import { ServiceIcon } from "../features/services/ServiceIcon";
import type { Service } from "../lib/api/catalogue";
import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { useGrow } from "../ui/animation";
import { BAR_GLYPH_SIZE, BAR_ICON_SIZE } from "./PlaceButton";
import type { Tab } from "./tabs";

// The library types `ref` with the View component type, which Pressable does not accept,
// so it is left out.
type TabButtonProps = Omit<TabTriggerSlotProps, "ref"> & {
  tab: Tab;
  /** The service of a module tab in the catalogue: the tab shows its icon, as Services does. */
  service?: Service | null;
};

/**
 * One tab of the tab bar: icon above label, tinted when its screen is open, with its icon grown a
 * little. The pill under it is drawn by the bar, which slides it from tab to tab.
 */
export function TabButton({
  tab,
  service = null,
  isFocused = false,
  ...pressableProps
}: TabButtonProps) {
  const { colors } = useTheme();
  const label = useTexts().tabs[tab.labelKey];
  // The colours of the categories are light in both themes, so the label on them is dark.
  const focusedTint = service === null ? colors.activeTint : CATEGORY_INK;
  const tint = isFocused ? focusedTint : colors.muted;
  const scale = useGrow(isFocused);

  return (
    <Pressable
      {...pressableProps}
      role="tab"
      aria-label={label}
      aria-selected={isFocused}
      style={styles.tab}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        {service === null ? (
          // The same height as the square of a service, so every label sits on one line.
          <View style={styles.glyph}>
            <Ionicons name={tab.icon} size={BAR_GLYPH_SIZE} color={tint} aria-hidden />
          </View>
        ) : (
          <ServiceIcon
            service={service}
            locked={false}
            size={BAR_ICON_SIZE}
            glyphSize={BAR_GLYPH_SIZE}
          />
        )}
      </Animated.View>
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: { flex: 1, alignItems: "center", paddingVertical: 4, gap: 2, borderRadius: 22 },
  glyph: { height: BAR_ICON_SIZE, justifyContent: "center" },
  label: { fontFamily: fontFamily.semiBold, fontSize: 12 },
});

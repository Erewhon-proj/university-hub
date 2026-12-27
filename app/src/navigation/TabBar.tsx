import type { ReactNode } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "../theme/useTheme";

type TabBarProps = ViewProps & { children: ReactNode };

/**
 * The floating frame of the tab bar, as in the prototype.
 * It is the child of `<TabList asChild>`, which passes the list props to it.
 */
export function TabBar({ children, style, ...listProps }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrapper, { bottom: 12 + insets.bottom }]} pointerEvents="box-none">
      <View
        {...listProps}
        role="tablist"
        style={[
          style,
          styles.bar,
          {
            backgroundColor: colors.tabBar,
            borderColor: colors.line,
            boxShadow: `0 8px 24px ${colors.shadow}`,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: "absolute", left: 12, right: 12, alignItems: "center" },
  // On a wide window the bar keeps the width of a phone.
  bar: {
    flexDirection: "row",
    width: "100%",
    maxWidth: 420,
    padding: 5,
    gap: 2,
    borderRadius: 28,
    borderWidth: 1,
  },
});

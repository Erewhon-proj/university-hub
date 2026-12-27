import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

/**
 * Space left free at the bottom of every screen, so the floating tab bar covers nothing.
 * The tab bar sits above the bottom inset of the device, so the screen adds that inset too.
 */
export const TAB_BAR_SPACE = 96;

type ScreenProps = {
  title: string;
  children?: ReactNode;
};

/** The frame of a screen: theme background, a scrolling page and its title as a header. */
export function Screen({ title, children }: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: TAB_BAR_SPACE + insets.bottom }]}
      >
        <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
          {title}
        </Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16 },
  title: { fontFamily: fontFamily.bold, fontSize: 28 },
});

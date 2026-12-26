import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

/** Space left free at the bottom of every screen, so the floating tab bar covers nothing. */
export const TAB_BAR_SPACE = 96;

type ScreenProps = {
  title: string;
  children?: ReactNode;
};

/** The frame of a screen: theme background, a scrolling page and its title as a header. */
export function Screen({ title, children }: ScreenProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <ScrollView contentContainerStyle={styles.content}>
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
  content: { padding: 16, paddingBottom: TAB_BAR_SPACE },
  title: { fontFamily: fontFamily.bold, fontSize: 28 },
});

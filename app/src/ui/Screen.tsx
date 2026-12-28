import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

/**
 * Space left free at the bottom of every screen, so the floating tab bar covers nothing.
 * The tab bar sits above the bottom inset of the device, so the screen adds that inset too.
 */
export const TAB_BAR_SPACE = 96;

type ScreenProps = {
  title: string;
  /** Shown at the end of the title row, for example the profile button. */
  action?: ReactNode;
  /** When given, a back button sits above the title and calls it. */
  onBack?: () => void;
  children?: ReactNode;
};

/** The frame of a screen: theme background, a scrolling page and its title as a header. */
export function Screen({ title, action, onBack, children }: ScreenProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: TAB_BAR_SPACE + insets.bottom }]}
      >
        {onBack && (
          <Pressable
            role="button"
            aria-label={texts.common.back}
            onPress={onBack}
            style={[styles.back, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="chevron-back" size={22} color={colors.ink} aria-hidden />
          </Pressable>
        )}
        <View style={styles.titleRow}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
            {title}
          </Text>
          {action}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { flex: 1, fontFamily: fontFamily.bold, fontSize: 28 },
});

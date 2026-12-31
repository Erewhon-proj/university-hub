import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ConnectionBadge } from "../features/connection/ConnectionBadge";
import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

/**
 * Space left free at the bottom of every screen, so the floating tab bar covers nothing.
 * The tab bar sits above the bottom inset of the device, so the screen adds that inset too.
 */
export const TAB_BAR_SPACE = 96;

type ScreenProps = {
  /** The name of the page, shown as its header unless `heading` takes its place. */
  title: string;
  /** Shown in place of the title, as the university switcher on Home. */
  heading?: ReactNode;
  /** Shown at the end of the title row, for example the profile button. */
  action?: ReactNode;
  /** When given, a back button sits above the title and calls it. */
  onBack?: () => void;
  /** When given, a picture as wide as the screen behind the title row, as on Home. */
  cover?: ReactNode;
  children?: ReactNode;
};

/**
 * The frame of a screen: theme background, a scrolling page and its title as a header. While the
 * backend cannot be reached, the title row also shows the icon that says so.
 */
export function Screen({ title, heading, action, onBack, cover, children }: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        // With the keyboard open, the first tap on a button presses it, not only closes the keyboard.
        keyboardShouldPersistTaps="handled"
        // On iOS the keyboard would cover the fields at the end of the page.
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: TAB_BAR_SPACE + insets.bottom }]}
      >
        {onBack && <BackButton onPress={onBack} />}
        {cover === undefined ? (
          <ScreenTitleRow title={title} heading={heading} action={action} />
        ) : (
          <View style={styles.cover}>
            {cover}
            {/* Over a picture, the title sits on a translucent pill so it stays readable. */}
            <View style={[styles.titleRow, styles.titleOverCover]}>
              <View style={styles.titleSpace}>
                {heading ?? (
                  <Text
                    accessibilityRole="header"
                    style={[
                      styles.title,
                      styles.pill,
                      { color: colors.ink, backgroundColor: colors.overlay },
                    ]}
                  >
                    {title}
                  </Text>
                )}
              </View>
              <ConnectionBadge />
              {action}
            </View>
          </View>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** The back button above the title of a screen. */
export function BackButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <Pressable
      role="button"
      aria-label={texts.common.back}
      onPress={onPress}
      style={[styles.back, { backgroundColor: colors.surface }]}
    >
      <Ionicons name="chevron-back" size={22} color={colors.ink} aria-hidden />
    </Pressable>
  );
}

type ScreenTitleRowProps = Pick<ScreenProps, "title" | "heading" | "action">;

/** The title of a screen as its header, or `heading` in its place, then the connection badge. */
export function ScreenTitleRow({ title, heading, action }: ScreenTitleRowProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.titleRow}>
      {heading === undefined ? (
        <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
          {title}
        </Text>
      ) : (
        <View style={styles.titleSpace}>{heading}</View>
      )}
      <ConnectionBadge />
      {action}
    </View>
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
  // The cover reaches the edges of the screen, past the padding of the page.
  cover: { marginHorizontal: -16, marginTop: -16, marginBottom: 16 },
  titleOverCover: { position: "absolute", top: 0, left: 0, right: 0, padding: 16 },
  titleSpace: { flex: 1, alignItems: "flex-start" },
  pill: {
    flex: 0,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 2,
    overflow: "hidden",
  },
  title: { flex: 1, fontFamily: fontFamily.bold, fontSize: 28 },
});

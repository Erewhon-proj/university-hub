import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ConnectionBadge } from "../features/connection/ConnectionBadge";
import type { EntryInfo } from "../features/opening/entryInfo";
import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { FadeIn } from "./FadeIn";
import { InfoButton, InfoSheet } from "./InfoSheet";
import { ProfileButton } from "./ProfileButton";
import { PressableScale } from "./PressableScale";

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
  /** Shown at the end of the title row, before the profile button. */
  action?: ReactNode;
  /** When given, a back button sits above the title and calls it. */
  onBack?: () => void;
  /** When given, a picture as wide as the screen behind the title row, as on Home. */
  cover?: ReactNode;
  /** When given, an "i" in the title row opens the info sheet of the page's module. */
  info?: EntryInfo | null;
  /**
   * When given, stays in place under the title while the rest of the page scrolls, such as the
   * search and the filters of a list.
   */
  header?: ReactNode;
  /** Drawn over the whole page, such as the info sheet of an entry of the page. */
  overlay?: ReactNode;
  /**
   * When given, stays at the bottom of the screen, above the tab bar, while the page scrolls, such
   * as the main button of a page.
   */
  footer?: ReactNode;
  children?: ReactNode;
};

/**
 * The frame of a screen: theme background, a scrolling page and its title as a header. While the
 * backend cannot be reached, the title row also shows the icon that says so. Every main page ends
 * the title row with the profile button; a page with a back button, such as the profile itself,
 * is reached from one of them and has none.
 */
export function Screen({
  title,
  heading,
  action,
  onBack,
  cover,
  info = null,
  header,
  overlay,
  footer,
  children,
}: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [infoOpen, setInfoOpen] = useState(false);
  const onInfo = info === null ? undefined : () => setInfoOpen(true);
  const profile = onBack === undefined;
  const top = (
    <>
      {onBack && <BackButton onPress={onBack} />}
      {cover === undefined ? (
        <ScreenTitleRow
          title={title}
          heading={heading}
          action={action}
          onInfo={onInfo}
          profile={profile}
        />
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
            <TitleEnd action={action} onInfo={onInfo} profile={profile} />
          </View>
        </View>
      )}
    </>
  );
  const bottomSpace = { paddingBottom: TAB_BAR_SPACE + insets.bottom };
  // With a footer, the footer leaves the space for the tab bar, and the page ends above it.
  const pageEnd = footer === undefined ? bottomSpace : styles.pageEndAboveFooter;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
        {/* Each page fades in when it opens, so moving between pages is not a jump cut. */}
        <FadeIn style={styles.root}>
          {header === undefined ? (
            <ScrollView
              // With the keyboard open, the first tap on a button presses it, not only closes it.
              keyboardShouldPersistTaps="handled"
              // On iOS the keyboard would cover the fields at the end of the page.
              automaticallyAdjustKeyboardInsets
              contentContainerStyle={[styles.content, pageEnd]}
            >
              {top}
              {children}
            </ScrollView>
          ) : (
            <>
              <View style={styles.fixed}>
                {top}
                {header}
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={[styles.scrollUnderHeader, pageEnd]}
              >
                {children}
              </ScrollView>
            </>
          )}
          {footer !== undefined && <View style={[styles.footer, bottomSpace]}>{footer}</View>}
        </FadeIn>
      </SafeAreaView>
      {info !== null && (
        <InfoSheet
          visible={infoOpen}
          onClose={() => setInfoOpen(false)}
          summary={info.summary}
          details={info.details}
        />
      )}
      {overlay}
    </View>
  );
}

/** The back button above the title of a screen. */
export function BackButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <PressableScale
      role="button"
      aria-label={texts.common.back}
      onPress={onPress}
      style={[styles.back, { backgroundColor: colors.surface }]}
    >
      <Ionicons name="chevron-back" size={22} color={colors.ink} aria-hidden />
    </PressableScale>
  );
}

type TitleEndProps = {
  action?: ReactNode;
  /** When given, an "i" opens the info sheet of the page's module. */
  onInfo?: () => void;
  /** Whether the profile button closes the row: on every main page. */
  profile?: boolean;
};

type ScreenTitleRowProps = { title: string; heading?: ReactNode } & TitleEndProps;

/**
 * The title of a screen as its header, or `heading` in its place, then the connection badge, the
 * info button, `action` and the profile button.
 */
export function ScreenTitleRow({ title, heading, ...end }: ScreenTitleRowProps) {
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
      <TitleEnd {...end} />
    </View>
  );
}

/** The end of the title row of a screen. */
function TitleEnd({ action, onInfo, profile = true }: TitleEndProps) {
  return (
    <>
      <ConnectionBadge />
      {onInfo !== undefined && <InfoButton onPress={onInfo} />}
      {action}
      {profile && <ProfileButton />}
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16 },
  fixed: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, gap: 10 },
  scrollUnderHeader: { paddingHorizontal: 16, paddingTop: 4 },
  pageEndAboveFooter: { paddingBottom: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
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

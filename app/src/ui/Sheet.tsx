import { useEffect, useEffectEvent, type ReactNode } from "react";
import {
  BackHandler,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { PressableScale } from "./PressableScale";

type SheetProps = {
  visible: boolean;
  /** Called by the back gesture and by a tap on the dimmed page behind the sheet. */
  onClose: () => void;
  children: ReactNode;
  /** What stays at the foot of the sheet while the rest scrolls, as its confirm button. */
  footer?: ReactNode;
  /** Called once the sheet has gone, on iOS, where another `Modal` may open only then. */
  onDismiss?: () => void;
};

/**
 * A panel that slides up from the bottom over the page, as in the prototype. A content taller
 * than the screen scrolls inside it, and a part of the page stays visible to tap and close.
 */
export function Sheet({ visible, onClose, children, footer, onDismiss }: SheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <SheetPanel onClose={onClose} footer={footer}>
        {children}
      </SheetPanel>
    </Modal>
  );
}

/**
 * A sheet that the app opens by itself, when another one may be open. iOS shows one `Modal` at a
 * time and drops the second, so this one is a part of the page: it waits under an open sheet and
 * is seen when that one closes. Put it after the pages, so that it covers them, and hide them from
 * the screen reader of Android while it is open.
 */
export function PageSheet({ visible, onClose, children, footer }: SheetProps) {
  useAndroidBack(visible, onClose);

  if (!visible) {
    return null;
  }
  return (
    // iOS reads only `accessibilityViewIsModal`, the web only `aria-modal`.
    <View role="dialog" aria-modal accessibilityViewIsModal style={styles.overPage}>
      <SheetPanel onClose={onClose} footer={footer}>
        {children}
      </SheetPanel>
    </View>
  );
}

/**
 * Calls `onClose` on the back gesture of Android while `visible`. A `Modal` handles that gesture
 * by itself, a part of the page does not.
 */
export function useAndroidBack(visible: boolean, onClose: () => void): void {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!visible || Platform.OS !== "android") {
      return;
    }
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => listener.remove();
  }, [visible]);
}

function SheetPanel({ onClose, children, footer }: Omit<SheetProps, "visible" | "onDismiss">) {
  const { colors } = useTheme();
  return (
    <View style={styles.root}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.shadow }]} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: colors.background }]}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, footer !== undefined && styles.aboveFooter]}
        >
          {children}
        </ScrollView>
        {footer !== undefined && (
          <View style={[styles.footer, { borderColor: colors.line }]}>{footer}</View>
        )}
      </View>
    </View>
  );
}

/** The title of a sheet. */
export function SheetTitle({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <Text role="heading" style={[styles.title, { color: colors.ink }]}>
      {text}
    </Text>
  );
}

type SheetButtonProps = {
  label: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** A full-width button of a sheet or of a page. The primary one stands out. */
export function SheetButton({
  label,
  primary = false,
  disabled = false,
  onPress,
}: SheetButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      role="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: primary ? colors.activeBackground : colors.surface },
      ]}
    >
      <Text style={[styles.buttonText, { color: primary ? colors.activeTint : colors.ink }]}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  overPage: { ...StyleSheet.absoluteFill },
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
    width: "100%",
    maxWidth: 520,
    maxHeight: "90%",
    alignSelf: "center",
  },
  // The sheet is as tall as its content, not as tall as it may be. It shrinks before the footer.
  scroll: { flexGrow: 0, flexShrink: 1 },
  aboveFooter: { paddingBottom: 12 },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, borderTopWidth: 1 },
  content: { padding: 20, paddingBottom: 32, gap: 10 },
  title: { fontFamily: fontFamily.bold, fontSize: 26, marginBottom: 4 },
  button: { alignItems: "center", borderRadius: 16, paddingVertical: 14 },
  buttonText: { fontFamily: fontFamily.semiBold, fontSize: 16 },
});

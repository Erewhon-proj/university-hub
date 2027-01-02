import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { useNativeDriver } from "./animation";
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

/** How long a sheet takes to go down when it closes, in milliseconds. */
export const SHEET_CLOSE_DURATION = 200;

/**
 * Moves a sheet in and out: 0 is closed, 1 is open. It springs open when `visible` turns true, and
 * runs back to 0 when it turns false. `shown` stays true until that closing ends, so the sheet
 * leaves the page only after its panel has gone down.
 */
export function useSheetMotion(visible: boolean): { shown: boolean; motion: Animated.Value } {
  const [motion] = useState(() => new Animated.Value(0));
  const [shown, setShown] = useState(visible);
  if (visible && !shown) {
    setShown(true);
  }

  useEffect(() => {
    if (visible) {
      Animated.spring(motion, {
        toValue: 1,
        useNativeDriver,
        bounciness: 0,
        speed: 16,
      }).start();
      return;
    }
    Animated.timing(motion, {
      toValue: 0,
      duration: SHEET_CLOSE_DURATION,
      easing: Easing.in(Easing.quad),
      useNativeDriver,
    }).start(({ finished }) => {
      if (finished) {
        setShown(false);
      }
    });
  }, [visible, motion]);

  return { shown, motion };
}

/**
 * A panel that slides up from the bottom over the page, as in the prototype, while the page
 * behind it dims in a fade. A content taller than the screen scrolls inside it, and a part of the
 * page stays visible to tap and close.
 */
export function Sheet({ visible, onClose, children, footer, onDismiss }: SheetProps) {
  const { shown, motion } = useSheetMotion(visible);
  return (
    // The `Modal` does not move by itself: the sheet moves its own parts.
    <Modal
      visible={shown}
      transparent
      animationType="none"
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <SheetPanel motion={motion} onClose={onClose} footer={footer}>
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
  const { shown, motion } = useSheetMotion(visible);

  if (!shown) {
    return null;
  }
  return (
    // iOS reads only `accessibilityViewIsModal`, the web only `aria-modal`.
    <View role="dialog" aria-modal accessibilityViewIsModal style={styles.overPage}>
      <SheetPanel motion={motion} onClose={onClose} footer={footer}>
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

type SheetPanelProps = Omit<SheetProps, "visible" | "onDismiss"> & {
  /** 0 when the sheet is closed, 1 when it is open. */
  motion: Animated.Value;
};

function SheetPanel({ motion, onClose, children, footer }: SheetPanelProps) {
  const { colors } = useTheme();
  const window = useWindowDimensions();
  // The panel comes from below the window, whatever its own height.
  const rise = motion.interpolate({ inputRange: [0, 1], outputRange: [window.height, 0] });
  return (
    <View style={styles.root}>
      <Animated.View testID="sheet-backdrop" style={[styles.backdrop, { opacity: motion }]}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: colors.shadow }]}
          onPress={onClose}
        />
      </Animated.View>
      <Animated.View
        testID="sheet-panel"
        style={[
          styles.sheet,
          { backgroundColor: colors.background, transform: [{ translateY: rise }] },
        ]}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, footer !== undefined && styles.aboveFooter]}
        >
          {children}
        </ScrollView>
        {footer !== undefined && (
          <View style={[styles.footer, { borderColor: colors.line }]}>{footer}</View>
        )}
      </Animated.View>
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

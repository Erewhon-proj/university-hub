import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import {
  clampShare,
  FIRST_STOP,
  nextStop,
  settleShare,
  showsDetails,
  type InfoSheetStop,
} from "./infoSheetStops";
import { useAndroidBack } from "./Sheet";
import { PressableScale } from "./PressableScale";

type InfoButtonProps = {
  onPress: () => void;
  /** What the sheet is about, for screen readers, when the "i" is one of many. */
  name?: string;
};

/** The "i" that opens the info sheet of a service, a link or a page. */
export function InfoButton({ onPress, name }: InfoButtonProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <PressableScale
      role="button"
      aria-label={name === undefined ? texts.infoSheet.open : `${texts.infoSheet.open}: ${name}`}
      onPress={onPress}
      hitSlop={8}
      style={styles.infoButton}
    >
      <Ionicons name="information-circle-outline" size={24} color={colors.muted} aria-hidden />
    </PressableScale>
  );
}

type InfoSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** What a quarter of the window shows: the name, the author, what it is and how it opens. */
  summary: ReactNode;
  /** What the larger stops add. */
  details: ReactNode;
};

/**
 * A panel that drops from the top over the page. It opens at a quarter of the window and follows
 * the finger on its handle, stopping at a quarter, half or three quarters. "Show more" goes to the
 * next stop. A drag up, a tap outside or the close button closes it.
 *
 * It is a part of the page and not a `Modal`, so it also opens over the in-app browser, which is
 * a `Modal` itself: iOS shows one `Modal` at a time. Put it last in its page, so it covers it.
 */
export function InfoSheet({ visible, onClose, summary, details }: InfoSheetProps) {
  if (!visible) {
    return null;
  }
  // A new panel opens at a quarter each time.
  return <InfoPanel onClose={onClose} summary={summary} details={details} />;
}

/** How long the panel takes to roll up when it closes, in milliseconds. */
const CLOSE_DURATION = 180;

/** Moves the panel to a stop with a soft spring. */
function springTo(share: Animated.Value, stop: InfoSheetStop) {
  Animated.spring(share, {
    toValue: stop,
    useNativeDriver: false,
    bounciness: 4,
    speed: 14,
  }).start();
}

function InfoPanel({ onClose, summary, details }: Omit<InfoSheetProps, "visible">) {
  const { colors } = useTheme();
  const texts = useTexts();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  // The share of the window the panel covers. Its height cannot run on the native driver.
  const [share] = useState(() => new Animated.Value(0));
  const [stop, setStop] = useState<InfoSheetStop>(FIRST_STOP);
  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);

  function goTo(next: InfoSheetStop) {
    setStop(next);
    springTo(share, next);
  }

  const close = () => setClosing(true);
  useAndroidBack(!closing, close);

  // The panel drops in once, when it opens.
  useEffect(() => springTo(share, FIRST_STOP), [share]);

  // It rolls up, and only then leaves the page.
  useEffect(() => {
    if (!closing) {
      return;
    }
    Animated.timing(share, {
      toValue: 0,
      duration: CLOSE_DURATION,
      easing: Easing.in(Easing.quad),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [closing, onClose, share]);

  // The responder is made once, because the panel renders while it is dragged: it uses only
  // values that stay the same from one render to the next.
  const [responder] = useState(() => {
    let start: number = FIRST_STOP;
    const shareAfter = (dy: number) => clampShare(start + dy / Dimensions.get("window").height);
    const release = (dy: number, velocity: number) => {
      setDragging(false);
      const settled = settleShare(shareAfter(dy), velocity);
      if (settled === "closed") {
        setClosing(true);
      } else {
        setStop(settled);
        springTo(share, settled);
      }
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        share.stopAnimation((value) => {
          start = value;
        });
        setDragging(true);
      },
      onPanResponderMove: (_event, gesture) => share.setValue(shareAfter(gesture.dy)),
      onPanResponderRelease: (_event, gesture) => release(gesture.dy, gesture.vy),
      onPanResponderTerminate: () => release(0, 0),
    });
  });

  const height = Animated.add(Animated.multiply(share, window.height), insets.top);
  const shade = share.interpolate({
    inputRange: [0, FIRST_STOP],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  return (
    // iOS reads only `accessibilityViewIsModal`, the web only `aria-modal`.
    <View role="dialog" aria-modal accessibilityViewIsModal style={styles.overPage}>
      <Animated.View style={[styles.backdrop, { opacity: shade }]}>
        <Pressable
          aria-label={texts.infoSheet.close}
          style={[styles.backdrop, { backgroundColor: colors.shadow }]}
          onPress={close}
        />
      </Animated.View>
      <Animated.View
        style={[
          styles.panel,
          { backgroundColor: colors.background, height, paddingTop: insets.top + 12 },
        ]}
      >
        <View style={styles.header}>
          <PressableScale
            role="button"
            aria-label={texts.infoSheet.close}
            onPress={close}
            hitSlop={8}
            style={[styles.close, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="close" size={20} color={colors.ink} aria-hidden />
          </PressableScale>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {summary}
          {(dragging || showsDetails(stop)) && details}
          {!dragging && stop !== nextStop(stop) && (
            <PressableScale role="button" onPress={() => goTo(nextStop(stop))} style={styles.more}>
              <Text style={[styles.moreText, { color: colors.activeTint }]}>
                {texts.infoSheet.more}
              </Text>
            </PressableScale>
          )}
        </ScrollView>
        {/* Dragging is for touch. "Show more" and the close button do the same for everyone. */}
        <View {...responder.panHandlers} aria-hidden style={styles.handleArea}>
          <View style={[styles.handle, { backgroundColor: colors.line }]} />
        </View>
      </Animated.View>
    </View>
  );
}

/** A label and its value, one row of the info sheet. */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors.muted }]}>{label}</Text>
      <View style={styles.rowValue}>
        {typeof children === "string" ? (
          <Text style={[styles.rowText, { color: colors.ink }]}>{children}</Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  infoButton: { padding: 4 },
  overPage: { ...StyleSheet.absoluteFill, zIndex: 10 },
  backdrop: { ...StyleSheet.absoluteFill },
  panel: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: "hidden",
  },
  header: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 16 },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 12, gap: 8 },
  more: { alignSelf: "flex-start", paddingVertical: 6 },
  moreText: { fontFamily: fontFamily.semiBold, fontSize: 15 },
  handleArea: { alignItems: "center", paddingVertical: 10 },
  handle: { width: 44, height: 5, borderRadius: 3 },
  row: { flexDirection: "row", gap: 12 },
  rowLabel: { width: 120, fontFamily: fontFamily.semiBold, fontSize: 14 },
  rowValue: { flex: 1 },
  rowText: { fontFamily: fontFamily.regular, fontSize: 14 },
});

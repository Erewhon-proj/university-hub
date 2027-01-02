import { Ionicons } from "@expo/vector-icons";
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { Animated, Linking, Modal, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewNavigation } from "react-native-webview";

import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { useNativeDriver, usePop } from "../../ui/animation";
import { InfoButton, InfoSheet } from "../../ui/InfoSheet";
import { PressableScale } from "../../ui/PressableScale";
import { SlideUp } from "../../ui/SlideUp";
import { useUniversity } from "../../university/UniversityContext";
import { ConnectionBadge } from "../connection/ConnectionBadge";
import { ConnectionSheet } from "../connection/ConnectionMessage";
import { AddressPanel } from "./AddressPanel";
import type { EntryInfo } from "./entryInfo";
import { browserBack, hostOf } from "./opening";

/** A page opened in the in-app browser, with the info of the entry that opened it. */
export type BrowserPage = { url: string; info: EntryInfo | null; serviceId: string | null };

/**
 * Opens a web address inside the app. On Android and iOS this asks the provider to show the
 * in-app browser; the web build opens a new tab instead (see `InAppBrowser.web.tsx`).
 */
export function openInBrowser(url: string, show: (url: string) => void): void {
  show(url);
}

type InAppBrowserProps = {
  page: BrowserPage | null;
  onClose: () => void;
  /** The bar of the app, which a button of the browser shows at its foot or hides. */
  appBar?: ReactNode;
  /** Called on iOS once the closed browser is gone, so that another `Modal` can be shown. */
  onDismiss?: () => void;
};

/** Where the browser is in the history of the site. */
type History = { url: string; canGoBack: boolean; canGoForward: boolean };

/**
 * The in-app browser of Android and iOS: a full-screen page with a bar that closes it, moves back
 * and forward among the pages of the site, shows the address it is on, opens the info sheet and
 * opens the real site outside the app.
 */
export function InAppBrowser({ page, onClose, appBar = null, onDismiss }: InAppBrowserProps) {
  // The open page sets what the back gesture of the phone does: it knows the history of the site.
  const backRef = useRef<() => void>(onClose);
  return (
    <Modal
      visible={page !== null}
      animationType="slide"
      onRequestClose={() => backRef.current()}
      onDismiss={onDismiss}
    >
      {/* A `Modal` is outside the safe area provider of the app, so it needs its own. */}
      <SafeAreaProvider>
        {/* A new page starts with no history: the key makes the view again. */}
        {page !== null && (
          <BrowserPageView
            key={page.url}
            page={page}
            onClose={onClose}
            backRef={backRef}
            appBar={appBar}
          />
        )}
      </SafeAreaProvider>
    </Modal>
  );
}

type BrowserPageViewProps = {
  page: BrowserPage;
  onClose: () => void;
  appBar: ReactNode;
  backRef: RefObject<() => void>;
};

function BrowserPageView({ page, onClose, backRef, appBar }: BrowserPageViewProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  // Its props are `WebViewProps & P`: the default `P` of `undefined` would leave none.
  const web = useRef<WebView<object>>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [barShown, setBarShown] = useState(false);
  const [addressShown, setAddressShown] = useState(false);
  const { messageOpen, closeMessage } = useUniversity();
  const [history, setHistory] = useState<History>({
    url: page.url,
    canGoBack: false,
    canGoForward: false,
  });

  useEffect(() => {
    backRef.current = () => {
      // The message about the backend sits over the page: the back gesture closes it first.
      if (messageOpen) {
        closeMessage();
      } else if (addressShown) {
        setAddressShown(false);
      } else if (browserBack(history.canGoBack) === "close") {
        onClose();
      } else {
        web.current?.goBack();
      }
    };
  }, [backRef, history.canGoBack, onClose, messageOpen, closeMessage, addressShown]);

  function remember(state: WebViewNavigation) {
    setHistory({ url: state.url, canGoBack: state.canGoBack, canGoForward: state.canGoForward });
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.root}>
        {/* Above the page, so the address panel under the bar covers it. */}
        <View style={styles.top}>
          <View style={[styles.bar, { borderColor: colors.line, backgroundColor: colors.surface }]}>
            <BarButton icon="close" label={texts.opening.closeBrowser} onPress={onClose} />
            <BarButton
              icon="chevron-back"
              label={texts.opening.back}
              nudge={-NUDGE}
              disabled={!history.canGoBack}
              onPress={() => web.current?.goBack()}
            />
            <BarButton
              icon="chevron-forward"
              label={texts.opening.forward}
              nudge={NUDGE}
              disabled={!history.canGoForward}
              onPress={() => web.current?.goForward()}
            />
            <PressableScale
              role="button"
              aria-label={addressShown ? texts.opening.hideAddress : texts.opening.showAddress}
              aria-expanded={addressShown}
              onPress={() => setAddressShown(!addressShown)}
              style={styles.hostButton}
            >
              <Text numberOfLines={1} style={[styles.host, { color: colors.ink }]}>
                {hostOf(history.url)}
              </Text>
            </PressableScale>
            <ConnectionBadge />
            {appBar !== null && (
              <BarToggle shown={barShown} onPress={() => setBarShown(!barShown)} />
            )}
            {page.info !== null && <InfoButton onPress={() => setInfoOpen(true)} />}
            <PressableScale
              role="link"
              aria-label={texts.opening.realSite}
              onPress={() => void Linking.openURL(history.url)}
              hitSlop={8}
              style={styles.barButton}
            >
              <Ionicons name="open-outline" size={22} color={colors.ink} aria-hidden />
            </PressableScale>
          </View>
          {addressShown && <AddressPanel url={history.url} />}
        </View>
        <WebView
          ref={web}
          source={{ uri: page.url }}
          onNavigationStateChange={remember}
          style={styles.web}
        />
      </SafeAreaView>
      {/* The bar floats over the foot of the page, as it does over the screens of the app, and
          rises into place or sinks away. */}
      <SlideUp shown={barShown}>{appBar}</SlideUp>
      {/* Outside the safe area: the sheet keeps the top inset free by itself. The browser covers
          the pages of the app, and the message about the backend with them, so it draws its own. */}
      <ConnectionSheet />
      {page.info !== null && (
        <InfoSheet
          visible={infoOpen}
          onClose={() => setInfoOpen(false)}
          summary={page.info.summary}
          details={page.info.details}
        />
      )}
    </View>
  );
}

/** How far the arrows of the bar move the way they go when pressed, in points. */
const NUDGE = 5;

type BarButtonProps = {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  /** How far the icon moves sideways when pressed, the way the button goes. */
  nudge?: number;
  disabled?: boolean;
  onPress: () => void;
};

/** A button of the bar: an icon, greyed out when there is nowhere to go. */
function BarButton({ icon, label, nudge = 0, disabled = false, onPress }: BarButtonProps) {
  const { colors } = useTheme();
  const [shift] = useState(() => new Animated.Value(0));
  function push() {
    Animated.sequence([
      Animated.timing(shift, { toValue: nudge, duration: 90, useNativeDriver }),
      Animated.spring(shift, { toValue: 0, useNativeDriver, bounciness: 10 }),
    ]).start();
  }
  return (
    <PressableScale
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => {
        push();
        onPress();
      }}
      hitSlop={6}
      style={styles.barButton}
    >
      <Animated.View style={{ transform: [{ translateX: shift }] }}>
        <Ionicons name={icon} size={22} color={disabled ? colors.line : colors.ink} aria-hidden />
      </Animated.View>
    </PressableScale>
  );
}

/** The button that shows the bar of the app at the foot of the browser, or hides it. */
function BarToggle({ shown, onPress }: { shown: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { scale, pop } = usePop();
  return (
    <PressableScale
      role="button"
      aria-label={shown ? texts.opening.hideBar : texts.opening.showBar}
      aria-selected={shown}
      onPress={() => {
        pop();
        onPress();
      }}
      hitSlop={6}
      style={[
        styles.barButton,
        styles.toggle,
        shown && { backgroundColor: colors.activeBackground },
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={shown ? "apps" : "apps-outline"}
          size={20}
          color={shown ? colors.activeTint : colors.ink}
          aria-hidden
        />
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginHorizontal: 10,
    marginVertical: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 20,
  },
  barButton: { padding: 4 },
  toggle: { borderRadius: 12 },
  top: { zIndex: 1 },
  hostButton: { flex: 1, marginHorizontal: 4, paddingVertical: 6 },
  host: { fontFamily: fontFamily.semiBold, fontSize: 15 },
  web: { flex: 1 },
});

import { useEffect, useEffectEvent, useImperativeHandle, useState, type Ref } from "react";
import { Pressable, Text } from "react-native";

/** What the stand-in tells the browser after each move, as the real WebView does. */
type Navigation = { url: string; canGoBack: boolean; canGoForward: boolean };

type WebViewProps = {
  source: { uri: string };
  ref?: Ref<{ goBack: () => void; goForward: () => void }>;
  onNavigationStateChange?: (navigation: Navigation) => void;
};

/** The address the stand-in opens when its link is pressed, as a site opens another page. */
export const NEXT_PAGE = "https://next.example.org/page";

/**
 * Stands in for `react-native-webview` in every test: the WebView is native code that Jest cannot
 * load. It shows the address it is on, so a test can read it, and a link to one more page, so a
 * test can move through a history.
 */
export function WebView({ source, ref, onNavigationStateChange }: WebViewProps) {
  const [history, setHistory] = useState({ pages: [source.uri], at: 0 });
  useImperativeHandle(ref, () => ({
    goBack: () => setHistory((now) => ({ ...now, at: Math.max(now.at - 1, 0) })),
    goForward: () =>
      setHistory((now) => ({ ...now, at: Math.min(now.at + 1, now.pages.length - 1) })),
  }));
  const url = history.pages[history.at];
  // Tells only of a move, as the real WebView does, not of each new callback it is given.
  const tell = useEffectEvent((navigation: Navigation) => onNavigationStateChange?.(navigation));
  useEffect(() => {
    tell({
      url: history.pages[history.at],
      canGoBack: history.at > 0,
      canGoForward: history.at < history.pages.length - 1,
    });
  }, [history]);
  return (
    <>
      <Text>{`web: ${url}`}</Text>
      <Pressable
        role="link"
        aria-label="Next page of the site"
        onPress={() =>
          setHistory((now) => ({
            pages: [...now.pages.slice(0, now.at + 1), NEXT_PAGE],
            at: now.at + 1,
          }))
        }
      />
    </>
  );
}

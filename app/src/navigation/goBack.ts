/** The part of the expo-router router that going back needs, so a test can pass a fake one. */
export type BackNavigator = {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: "/") => void;
};

/**
 * Goes to the previous page. A page opened straight at its address, on web, has no history: it
 * goes to Home.
 */
export function goBack(navigator: BackNavigator): void {
  if (navigator.canGoBack()) {
    navigator.back();
  } else {
    navigator.replace("/");
  }
}

import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

/**
 * Wraps a screen in the safe area provider that the app gets from the router.
 * Tests have no device to measure, so the insets are given here: none, except the bottom one.
 */
export function withSafeArea(screen: ReactElement, bottomInset = 0): ReactElement {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, right: 0, bottom: bottomInset, left: 0 },
      }}
    >
      {screen}
    </SafeAreaProvider>
  );
}

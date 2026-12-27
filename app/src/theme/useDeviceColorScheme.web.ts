import { useSyncExternalStore } from "react";
import { useColorScheme } from "react-native";

const neverChanges = () => () => {};

/**
 * The web pages are rendered ahead of time, without a device, in the light scheme.
 * While React starts on such a page it must render the same, so the device scheme is used
 * only once the page has started.
 */
export function useDeviceColorScheme(): ReturnType<typeof useColorScheme> {
  const deviceScheme = useColorScheme();
  const started = useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
  return started ? deviceScheme : "light";
}

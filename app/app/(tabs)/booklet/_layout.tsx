import { Stack } from "expo-router";

// A page opened straight at its address, on web, still has the booklet behind it.
export const unstable_settings = { anchor: "index" };

/** The booklet and the pages that open from it, so going back always leads to the one before. */
export default function BookletLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

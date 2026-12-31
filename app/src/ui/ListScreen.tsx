import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTheme } from "../theme/useTheme";
import { ScreenTitleRow } from "./Screen";

type ListScreenProps = {
  title: string;
  /** Stays in place under the title while the list scrolls, for example a search bar. */
  header?: ReactNode;
  /**
   * The list of the screen, which scrolls by itself, such as a `FlatList` that leaves
   * `TAB_BAR_SPACE` free at its bottom.
   */
  children: ReactNode;
};

/**
 * The frame of a screen whose title and header stay fixed while its list scrolls under them.
 * The other screens use `Screen`, where the whole page scrolls.
 */
export function ListScreen({ title, header, children }: ListScreenProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <View style={styles.top}>
        <ScreenTitleRow title={title} />
        {header}
      </View>
      <View style={styles.list}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  // The list takes the rest of the screen, so only it scrolls.
  list: { flex: 1 },
});

import { StyleSheet, Text, View } from "react-native";

import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

/** The "demo" pill, shown next to sample data so it is never taken for real data. */
export function DemoLabel() {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <View style={[styles.pill, { backgroundColor: colors.activeBackground }]}>
      <Text style={[styles.text, { color: colors.activeTint }]}>{texts.dataSource.demo}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  text: { fontFamily: fontFamily.semiBold, fontSize: 12 },
});

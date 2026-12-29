import { StyleSheet, Text } from "react-native";

import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

/** Shown in place of data while it loads. */
export function LoadingText() {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <Text role="status" style={[styles.text, { color: colors.muted }]}>
      {texts.common.loading}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fontFamily.regular, fontSize: 15 },
});

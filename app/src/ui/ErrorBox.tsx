import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTexts } from "../texts";
import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

type ErrorBoxProps = {
  /** Loads the data again. */
  onRetry: () => void;
};

/** Shown in place of data when the backend fails: a message and a button to try again. */
export function ErrorBox({ onRetry }: ErrorBoxProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      {/* The message, not the box, is the alert: a box made accessible would hide its button. */}
      <Text role="alert" style={[styles.message, { color: colors.ink }]}>
        {texts.dataSource.error}
      </Text>
      <Pressable
        role="button"
        onPress={onRetry}
        style={[styles.button, { backgroundColor: colors.activeBackground }]}
      >
        <Text style={[styles.buttonText, { color: colors.activeTint }]}>
          {texts.dataSource.retry}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  message: { fontFamily: fontFamily.regular, fontSize: 15 },
  button: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  buttonText: { fontFamily: fontFamily.semiBold, fontSize: 14 },
});

import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import {
  addressToStore,
  backendAddress,
  normalizeBackendAddress,
} from "../../settings/backendAddress";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";

type Feedback = "none" | "saved" | "invalid";

/** The field of the backend address, with what it is for: saving normalizes it, an empty text is refused. */
export function BackendAddressForm() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { settings, updateSettings } = useSettings();
  const [text, setText] = useState(backendAddress(settings));
  const [feedback, setFeedback] = useState<Feedback>("none");

  function save() {
    const address = normalizeBackendAddress(text);
    if (address === null) {
      setFeedback("invalid");
      return;
    }
    updateSettings({ backendAddress: addressToStore(address) });
    setText(address);
    setFeedback("saved");
  }

  return (
    <View style={styles.form}>
      <Text style={[styles.text, { color: colors.muted }]}>{texts.profile.backend.hint}</Text>
      <TextInput
        aria-label={texts.profile.backend.label}
        value={text}
        onChangeText={(value) => {
          setText(value);
          setFeedback("none");
        }}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        style={[
          styles.input,
          { color: colors.ink, borderColor: colors.line, backgroundColor: colors.surface },
        ]}
      />
      <View style={styles.row}>
        <PressableScale
          role="button"
          onPress={save}
          style={[styles.button, { backgroundColor: colors.activeBackground }]}
        >
          <Text style={[styles.buttonText, { color: colors.activeTint }]}>
            {texts.profile.backend.save}
          </Text>
        </PressableScale>
        {feedback === "saved" && (
          <Text style={[styles.text, { color: colors.muted }]}>{texts.profile.backend.saved}</Text>
        )}
      </View>
      {feedback === "invalid" && (
        <Text role="alert" style={[styles.text, { color: colors.ink }]}>
          {texts.profile.backend.invalid}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamily.regular,
    fontSize: 15,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  button: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  buttonText: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  text: { fontFamily: fontFamily.regular, fontSize: 14 },
});

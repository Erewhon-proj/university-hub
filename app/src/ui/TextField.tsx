import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { fontFamily } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

type TextFieldProps = {
  /** Shown above the field, and read by screen readers as its name. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Why the value was refused, shown under the field. */
  error?: string;
  inputMode?: TextInputProps["inputMode"];
};

/** A field to write in, with its label and, when the value is wrong, the reason. */
export function TextField({ label, value, onChange, error, inputMode }: TextFieldProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      {/* The field has the same name, so screen readers do not say it twice. */}
      <Text aria-hidden style={[styles.label, { color: colors.muted }]}>
        {label}
      </Text>
      <TextInput
        aria-label={label}
        value={value}
        onChangeText={onChange}
        inputMode={inputMode}
        style={[
          styles.input,
          { color: colors.ink, borderColor: colors.line, backgroundColor: colors.surface },
        ]}
      />
      {error !== undefined && (
        <Text role="alert" style={[styles.error, { color: colors.ink }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fontFamily.regular,
    fontSize: 16,
  },
  error: { fontFamily: fontFamily.regular, fontSize: 14 },
});

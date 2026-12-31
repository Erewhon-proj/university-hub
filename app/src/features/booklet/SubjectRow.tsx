import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { ChosenSubject } from "../../subjects/chosenSubjects";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";

type SubjectRowProps = { subject: ChosenSubject; onRemove: () => void };

/** A chosen subject, with its credits and the button that removes it. */
export function SubjectRow({ subject: { name, credits }, onRemove }: SubjectRowProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <View role="listitem" style={[styles.row, { borderColor: colors.line }]}>
      <View style={styles.text}>
        <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
        <Text style={[styles.credits, { color: colors.muted }]}>
          {texts.subjects.credits(credits)}
        </Text>
      </View>
      <Pressable
        role="button"
        aria-label={texts.subjects.remove(name)}
        onPress={onRemove}
        style={styles.remove}
      >
        <Ionicons name="trash-outline" size={20} color={colors.muted} aria-hidden />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1 },
  text: { flex: 1, gap: 2, paddingVertical: 12 },
  name: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  credits: { fontFamily: fontFamily.regular, fontSize: 14 },
  remove: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});

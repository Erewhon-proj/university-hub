import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import type { ChosenSubject } from "../../subjects/chosenSubjects";
import type { ExamResult } from "../../subjects/results";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { courseWithLevel } from "../../university/choice";
import { RemoveSheet } from "../subjects/RemoveSheet";
import { ResultSheet } from "./ResultSheet";
import { resultText } from "./resultText";
import { PressableScale } from "../../ui/PressableScale";

type SubjectRowProps = {
  subject: ChosenSubject;
  onRemove: () => void;
  /** Called with the new result, or with `null` to take it away. */
  onResult: (result: ExamResult | null) => void;
};

/** The sheets of a row: only one is open at a time, as iOS asks. */
type OpenSheet = "result" | "removal";

/**
 * A chosen subject, with its credits, the other course it comes from and its result. Pressing it
 * opens the results, and the button at its end removes it.
 */
export function SubjectRow({ subject, onRemove, onResult }: SubjectRowProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { language } = useSettings();
  const [open, setOpen] = useState<OpenSheet | null>(null);
  const { name, origin, result } = subject;
  const credits =
    origin === null
      ? texts.subjects.credits(subject.credits)
      : texts.subjects.creditsFrom(
          subject.credits,
          courseWithLevel(origin.course, texts.university.levels, language, origin.mainLanguage),
        );
  const written = result === null ? null : resultText(result, texts.booklet);
  const close = () => setOpen(null);
  return (
    <View role="listitem" style={[styles.row, { borderColor: colors.line }]}>
      <PressableScale
        role="button"
        aria-label={texts.booklet.openResult(
          name,
          credits,
          written?.name ?? texts.booklet.noResult,
        )}
        onPress={() => setOpen("result")}
        style={styles.subject}
      >
        <View style={styles.text}>
          <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
          <Text style={[styles.credits, { color: colors.muted }]}>{credits}</Text>
        </View>
        {written === null ? (
          <Ionicons name="add-circle-outline" size={24} color={colors.muted} aria-hidden />
        ) : (
          <Text style={[styles.result, { color: colors.activeTint }]}>{written.label}</Text>
        )}
      </PressableScale>
      <PressableScale
        role="button"
        aria-label={texts.subjects.remove(name)}
        onPress={() => setOpen("removal")}
        style={styles.remove}
      >
        <Ionicons name="trash-outline" size={20} color={colors.muted} aria-hidden />
      </PressableScale>
      <ResultSheet
        subject={subject}
        visible={open === "result"}
        onClose={close}
        onChange={onResult}
      />
      <RemoveSheet
        name={name}
        hasResult={result !== null}
        visible={open === "removal"}
        onCancel={close}
        onConfirm={onRemove}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 4, borderBottomWidth: 1 },
  subject: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  credits: { fontFamily: fontFamily.regular, fontSize: 14 },
  result: { fontFamily: fontFamily.bold, fontSize: 18 },
  remove: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});

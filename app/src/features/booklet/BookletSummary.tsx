import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import type { ChosenSubject } from "../../subjects/chosenSubjects";
import { decimalText } from "../../subjects/decimalText";
import { summarize } from "../../subjects/results";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";

/** The average, the graduation base and the passed credits of the subjects of a course. */
export function BookletSummary({ subjects }: { subjects: ChosenSubject[] }) {
  const { colors } = useTheme();
  const { booklet: texts } = useTexts();
  const { language } = useSettings();
  const { average, graduationBase, passedCredits } = summarize(subjects);
  return (
    <View style={styles.summary}>
      <View style={styles.numbers}>
        <SummaryNumber
          label={texts.average}
          value={average === null ? null : decimalText(average, 2, language)}
        />
        <SummaryNumber
          label={texts.graduationBase}
          value={graduationBase === null ? null : decimalText(graduationBase, 1, language)}
        />
        <SummaryNumber label={texts.passedCredits} value={String(passedCredits)} />
      </View>
      <Text style={[styles.note, { color: colors.muted }]}>{texts.note}</Text>
    </View>
  );
}

type SummaryNumberProps = {
  label: string;
  /** `null` when there is nothing to calculate it from. */
  value: string | null;
};

function SummaryNumber({ label, value }: SummaryNumberProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <View
      role="group"
      aria-label={label}
      style={[styles.number, { backgroundColor: colors.surface }]}
    >
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <Text
        aria-label={value ?? texts.booklet.notAvailable}
        style={[styles.value, { color: colors.ink }]}
      >
        {value ?? "–"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 8 },
  numbers: { flexDirection: "row", gap: 8 },
  // A label may take two lines on a narrow phone: the values stay on one line at the bottom.
  number: { flex: 1, justifyContent: "space-between", gap: 4, borderRadius: 16, padding: 12 },
  label: { fontFamily: fontFamily.regular, fontSize: 13 },
  value: { fontFamily: fontFamily.bold, fontSize: 24 },
  note: { fontFamily: fontFamily.regular, fontSize: 13 },
});

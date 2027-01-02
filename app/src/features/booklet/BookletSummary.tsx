import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import type { ChosenSubject } from "../../subjects/chosenSubjects";
import { decimalText } from "../../subjects/decimalText";
import { missingCredits, totalCredits } from "../../subjects/degreeCredits";
import { summarize } from "../../subjects/results";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { useUniversity } from "../../university/UniversityContext";

/**
 * The average, the graduation base and the passed credits of the subjects of a course, with the
 * credits still missing. A department without courses has no total to compare them with.
 */
export function BookletSummary({ subjects }: { subjects: ChosenSubject[] }) {
  const { colors } = useTheme();
  const { booklet: texts } = useTexts();
  const { language } = useSettings();
  const { course } = useUniversity();
  const { average, graduationBase, passedCredits } = summarize(subjects);
  const total = course === null ? null : totalCredits(course.level);
  const missing = total === null ? 0 : missingCredits(passedCredits, total);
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
        <SummaryNumber
          label={texts.passedCredits}
          value={String(passedCredits)}
          outOf={total === null ? undefined : texts.ofTotal(total)}
          note={missing === 0 ? undefined : texts.missingCredits(missing)}
        />
      </View>
      <Text style={[styles.note, { color: colors.muted }]}>{texts.note}</Text>
    </View>
  );
}

type SummaryNumberProps = {
  label: string;
  /** `null` when there is nothing to calculate it from. */
  value: string | null;
  /** What the value is part of, written smaller after it. It makes the box wider. */
  outOf?: string;
  /** A line under the value. */
  note?: string;
};

function SummaryNumber({ label, value, outOf, note }: SummaryNumberProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const spoken = value ?? texts.booklet.notAvailable;
  return (
    <View
      role="group"
      aria-label={label}
      style={[
        styles.number,
        outOf !== undefined && styles.wide,
        { backgroundColor: colors.surface },
      ]}
    >
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <Text
        aria-label={outOf === undefined ? spoken : `${spoken} ${outOf}`}
        style={[styles.value, { color: colors.ink }]}
      >
        {value ?? "–"}
        {outOf !== undefined && <Text style={styles.outOf}> {outOf}</Text>}
      </Text>
      {note !== undefined && <Text style={[styles.note, { color: colors.muted }]}>{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 8 },
  numbers: { flexDirection: "row", gap: 6 },
  number: { flex: 1, gap: 4, borderRadius: 16, padding: 10 },
  wide: { flex: 1.2 },
  // Some labels take two lines on a phone. All of them have that height, so the values line up.
  label: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 17, minHeight: 34 },
  value: { fontFamily: fontFamily.bold, fontSize: 22 },
  outOf: { fontFamily: fontFamily.regular, fontSize: 13 },
  note: { fontFamily: fontFamily.regular, fontSize: 13 },
});

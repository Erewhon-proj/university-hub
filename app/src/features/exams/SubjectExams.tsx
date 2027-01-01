import { StyleSheet, Text, View } from "react-native";

import { examDayText, examTimeText, type ExamLine } from "../../exams/examDates";
import type { ExamEntry } from "../../exams/examList";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";

/** A subject with its upcoming exam dates, or the reason why there are none. */
export function SubjectExams({ entry }: { entry: ExamEntry }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { subject, status, lines } = entry;
  const reasons = {
    none: texts.exams.none,
    byHand: texts.exams.byHand,
    loading: texts.common.loading,
    unavailable: texts.exams.unavailable,
  };
  return (
    <View role="listitem" style={[styles.subject, { borderColor: colors.line }]}>
      <Text style={[styles.name, { color: colors.ink }]}>{subject.name}</Text>
      {status === "dates" ? (
        lines.map((line) => (
          <ExamLineText key={`${line.day} ${line.startTime} ${line.place}`} line={line} />
        ))
      ) : (
        <Text style={[styles.detail, { color: colors.muted }]}>{reasons[status]}</Text>
      )}
    </View>
  );
}

/** One date: day, time and place, only those that are known, then what is particular about it. */
function ExamLineText({ line }: { line: ExamLine }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { day, startTime, place, special, teachers } = line;
  const known = [examDayText(day), startTime && examTimeText(startTime), place].filter(Boolean);
  return (
    <View>
      <Text style={[styles.date, { color: colors.ink }]}>{known.join(" · ")}</Text>
      {teachers.length > 0 && (
        <Text style={[styles.detail, { color: colors.muted }]}>{teachers.join(", ")}</Text>
      )}
      {special && (
        <Text style={[styles.detail, { color: colors.muted }]}>{texts.exams.special}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  subject: { gap: 8, paddingVertical: 12, borderBottomWidth: 1 },
  name: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  date: { fontFamily: fontFamily.regular, fontSize: 15 },
  detail: { fontFamily: fontFamily.regular, fontSize: 14 },
});

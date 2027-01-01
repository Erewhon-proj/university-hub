import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { examList, examPlaces, oldestFailedCopy } from "../../exams/examList";
import { useExamCalendars } from "../../exams/useExamCalendars";
import { localDay } from "../../lib/localDay";
import { goBack } from "../../navigation/goBack";
import { shortDate } from "../../subjects/catalogue";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { ErrorBox } from "../../ui/ErrorBox";
import { Screen } from "../../ui/Screen";
import { useUniversity } from "../../university/UniversityContext";
import { SubjectExams } from "./SubjectExams";

/** The page with the upcoming exam dates of the chosen subjects still to be taken. */
export function ExamsScreen() {
  const { colors } = useTheme();
  const { exams: texts, subjects: subjectTexts } = useTexts();
  const { university, course } = useUniversity();
  const { subjects } = useSubjects();
  const ownPlace = university && course && { universityId: university.id, courseId: course.id };
  const { states, retry } = useExamCalendars(examPlaces(subjects, ownPlace));
  const entries = examList(subjects, ownPlace, states, localDay(new Date()));
  const hasFailed = Object.values(states).some(({ status }) => status === "failed");
  const copyMoment = oldestFailedCopy(states);

  return (
    <Screen title={texts.title} onBack={() => goBack(router)}>
      <View style={styles.content}>
        {hasFailed && (
          <ErrorBox
            message={copyMoment === null ? undefined : texts.savedCopy(shortDate(copyMoment))}
            onRetry={retry}
          />
        )}
        {entries.some(({ status }) => status === "loading") && (
          <Text role="status" style={[styles.text, { color: colors.muted }]}>
            {texts.loading}
          </Text>
        )}
        {entries.length === 0 ? (
          <Text style={[styles.text, { color: colors.muted }]}>
            {subjects.length === 0 ? subjectTexts.none : texts.allTaken}
          </Text>
        ) : (
          <View role="list">
            {entries.map((entry) => (
              <SubjectExams key={entry.subject.id} entry={entry} />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, marginTop: 12 },
  text: { fontFamily: fontFamily.regular, fontSize: 15 },
});

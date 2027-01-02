import { Redirect, router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { goBack } from "../../navigation/goBack";
import { useSettings } from "../../settings/SettingsContext";
import { listKey } from "../../subjects/chosenSubjects";
import { parseOriginText } from "../../subjects/subjectOrigin";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Screen } from "../../ui/Screen";
import { courseLabel } from "../../university/choice";
import { useUniversity } from "../../university/UniversityContext";
import { CourseCatalogue } from "./CourseCatalogue";

/**
 * The page that adds subjects to the booklet from the catalogue of another course. Its address
 * holds that course and the text already searched.
 */
export function OtherCourseSubjectsScreen() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { language } = useSettings();
  const { currentKey } = useSubjects();
  const { university } = useUniversity();
  const params = useLocalSearchParams<{ origin?: string; search?: string }>();
  const origin = parseOriginText(params.origin ?? "");

  // An old address can hold a course of the university of before, which the backend does not serve.
  if (origin === null || currentKey === null || origin.universityId !== university?.id) {
    return <Redirect href="/booklet/other-course" />;
  }
  // An old address can hold the course that the student has chosen since then.
  if (listKey(origin.universityId, origin.departmentId, origin.course.id) === currentKey) {
    return <Redirect href="/booklet/add" />;
  }
  return (
    <Screen title={texts.subjects.add} onBack={() => goBack(router)}>
      <Text style={[styles.course, { color: colors.muted }]}>
        {courseLabel(origin.course, texts.university.levels, language, origin.mainLanguage)}
      </Text>
      <CourseCatalogue
        listKey={currentKey}
        courseId={origin.course.id}
        origin={origin}
        initialSearch={params.search}
        onAddByHand={(name) => router.push({ pathname: "/booklet/add-by-hand", params: { name } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  course: { fontFamily: fontFamily.semiBold, fontSize: 16 },
});

import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Department, DegreeCourse, University } from "../../lib/api/universities";
import { backendAddress } from "../../settings/backendAddress";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { courseDetail, needsCourse } from "../../university/choice";
import { previousDraft, withCurrentData, type ChoiceDraft } from "../../university/draft";
import { localizedText } from "../../university/localizedText";
import { useUniversity } from "../../university/UniversityContext";
import { ChoiceList } from "./ChoiceList";
import { UniversityStep } from "./UniversityStep";

type ChoiceStepsProps = {
  /** The first step to ask, with the parts of the choice that stay as they are. */
  start: ChoiceDraft;
  /** Called on the back button of the first step. Without it that step has no back button. */
  onBack?: () => void;
  /** Shown under the error when the universities cannot be loaded. */
  errorHelp?: ReactNode;
  /** Called once, when the choice is complete and kept. */
  onDone?: () => void;
};

/**
 * Asks where the student studies, one step at a time: university, department and, when the
 * department has some, course, then keeps the choice. Used at the first launch and to change the choice.
 */
export function ChoiceSteps({ start, onBack, errorHelp, onDone }: ChoiceStepsProps) {
  const texts = useTexts();
  const { settings } = useSettings();
  const { university: chosen, choose, changeCourse } = useUniversity();
  const [choice, setChoice] = useState(start);
  // From the first step on, the draft has data just loaded. Otherwise it has the data the app had
  // when the choice started, and an answer of the backend may have replaced it meanwhile.
  const startsFromUniversity = start.step === "university";
  const draft = startsFromUniversity || chosen === null ? choice : withCurrentData(choice, chosen);
  const previous = previousDraft(draft, start.step);
  const address = backendAddress(settings);

  function chooseDepartment(university: University, department: Department) {
    if (needsCourse(department)) {
      setChoice({ step: "course", university, department });
    } else {
      finish(university, department.id, null);
    }
  }

  function finish(university: University, departmentId: string, courseId: string | null) {
    if (startsFromUniversity) {
      choose(university, departmentId, courseId);
    } else {
      changeCourse(departmentId, courseId);
    }
    onDone?.();
  }

  return (
    <View style={styles.steps}>
      <StepHeading
        text={texts.university.parts[draft.step]}
        onBack={previous === null ? onBack : () => setChoice(previous)}
      />
      {draft.step === "university" && (
        <UniversityStep
          key={address}
          address={address}
          errorHelp={errorHelp}
          onChosen={(university) => setChoice({ step: "department", university })}
        />
      )}
      {draft.step === "department" && (
        <DepartmentStep
          university={draft.university}
          onChosen={(department) => chooseDepartment(draft.university, department)}
        />
      )}
      {draft.step === "course" && (
        <CourseStep
          courses={draft.department.degreeCourses}
          mainLanguage={draft.university.language}
          onChosen={(courseId) => finish(draft.university, draft.department.id, courseId)}
        />
      )}
    </View>
  );
}

function StepHeading({ text, onBack }: { text: string; onBack?: () => void }) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <View style={styles.headingRow}>
      {onBack && (
        <Pressable
          role="button"
          aria-label={texts.common.back}
          onPress={onBack}
          style={[styles.back, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.ink} aria-hidden />
        </Pressable>
      )}
      <Text role="heading" style={[styles.heading, { color: colors.ink }]}>
        {text}
      </Text>
    </View>
  );
}

type DepartmentStepProps = {
  university: University;
  onChosen: (department: Department) => void;
};

function DepartmentStep({ university, onChosen }: DepartmentStepProps) {
  const { language } = useSettings();
  return (
    <ChoiceList
      items={university.departments.map((department) => ({
        id: department.id,
        name: localizedText(department.name, language, university.language),
        detail: department.shortName,
        onChoose: () => onChosen(department),
      }))}
    />
  );
}

type CourseStepProps = {
  courses: DegreeCourse[];
  mainLanguage: string;
  onChosen: (courseId: string) => void;
};

function CourseStep({ courses, mainLanguage, onChosen }: CourseStepProps) {
  const texts = useTexts();
  const { language } = useSettings();
  return (
    <ChoiceList
      items={courses.map((course) => ({
        id: course.id,
        name: localizedText(course.name, language, mainLanguage),
        detail: courseDetail(course, texts.university.levels),
        onChoose: () => onChosen(course.id),
      }))}
    />
  );
}

const styles = StyleSheet.create({
  steps: { gap: 14 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  heading: { flex: 1, fontFamily: fontFamily.bold, fontSize: 20 },
});

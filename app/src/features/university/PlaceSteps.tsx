import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Department, DegreeCourse, University } from "../../lib/api/universities";
import { backendAddress } from "../../settings/backendAddress";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { courseDetail, needsCourse, type ChoiceStep, type Place } from "../../university/choice";
import { previousDraft, withCurrentData, type ChoiceDraft } from "../../university/draft";
import { localizedText } from "../../university/localizedText";
import { ChoiceList } from "./ChoiceList";
import { SheetButton } from "../../ui/Sheet";
import { UniversityStep } from "./UniversityStep";
import { PressableScale } from "../../ui/PressableScale";

type PlaceStepsProps = {
  /** The step shown first, with the parts of the choice made before it. */
  start: ChoiceDraft;
  /** The first step the student can go back to: the one shown first, unless given. */
  firstStep?: ChoiceStep;
  /**
   * True in a page with a back button of its own. A second arrow would look the same, so the step
   * before opens with a button under the options that says what it changes.
   */
  inPage?: boolean;
  /**
   * The data the app has now for the student's university, which an answer of the backend may
   * have replaced since the choice started. It is used until a university is chosen here, because
   * the data downloaded then is newer.
   */
  currentUniversity: University | null;
  /** Called on the back button of the first step. Without it that step has no back button. */
  onBack?: () => void;
  /** Shown under the error when the universities cannot be loaded. */
  errorHelp?: ReactNode;
  /** Called once, when the choice is complete. */
  onChosen: (place: Place) => void;
};

/**
 * Asks for a place, one step at a time: university, department and, when the department has some,
 * course. It only says what was chosen, and changes nothing in the app.
 */
export function PlaceSteps({
  start,
  firstStep = start.step,
  inPage = false,
  currentUniversity,
  onBack,
  errorHelp,
  onChosen,
}: PlaceStepsProps) {
  const texts = useTexts();
  const { settings } = useSettings();
  const [choice, setChoice] = useState(start);
  const [usesCurrentData, setUsesCurrentData] = useState(true);
  const draft =
    usesCurrentData && currentUniversity !== null
      ? withCurrentData(choice, currentUniversity)
      : choice;
  const previous = previousDraft(draft, firstStep);
  const address = backendAddress(settings);

  function chooseUniversity(university: University) {
    setUsesCurrentData(false);
    setChoice({ step: "department", university });
  }

  function chooseDepartment(university: University, department: Department) {
    if (needsCourse(department)) {
      setChoice({ step: "course", university, department });
    } else {
      onChosen({ university, department, course: null });
    }
  }

  return (
    <View style={styles.steps}>
      <StepHeading
        text={texts.university.parts[draft.step]}
        onBack={previous === null || inPage ? onBack : () => setChoice(previous)}
      />
      {draft.step === "university" && (
        <UniversityStep
          key={address}
          address={address}
          errorHelp={errorHelp}
          onChosen={chooseUniversity}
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
          onChosen={(course) =>
            onChosen({ university: draft.university, department: draft.department, course })
          }
        />
      )}
      {inPage && previous !== null && (
        <SheetButton
          label={texts.university.changePart[previous.step]}
          onPress={() => setChoice(previous)}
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
        <PressableScale
          role="button"
          aria-label={texts.common.back}
          onPress={onBack}
          style={[styles.back, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.ink} aria-hidden />
        </PressableScale>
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
  onChosen: (course: DegreeCourse) => void;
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
        onChoose: () => onChosen(course),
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

import { Redirect, router } from "expo-router";

import { goBack } from "../../navigation/goBack";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";
import { useUniversity } from "../../university/UniversityContext";
import { CourseCatalogue } from "./CourseCatalogue";

/** The page that adds subjects to the booklet from the catalogue of the course. */
export function SubjectsScreen() {
  const texts = useTexts();
  const { course } = useUniversity();
  const { currentKey } = useSubjects();

  // A department without courses has no catalogue: its subjects are only written by hand.
  if (course === null || currentKey === null) {
    return <Redirect href="/booklet/add-by-hand" />;
  }
  return (
    <Screen title={texts.subjects.add} onBack={() => goBack(router)}>
      <CourseCatalogue
        listKey={currentKey}
        courseId={course.id}
        onAddByHand={(name) => router.push({ pathname: "/booklet/add-by-hand", params: { name } })}
        onSearchElsewhere={(search) =>
          router.push({ pathname: "/booklet/other-course", params: { search } })
        }
      />
    </Screen>
  );
}

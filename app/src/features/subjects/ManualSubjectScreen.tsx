import { router, useLocalSearchParams } from "expo-router";

import { goBack } from "../../navigation/goBack";
import type { ManualSubject } from "../../subjects/chosenSubjects";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";
import { ManualSubjectForm } from "./ManualSubjectForm";

/** The page that adds a subject written by hand. Its address can hold the name to start from. */
export function ManualSubjectScreen() {
  const texts = useTexts();
  const { addManual } = useSubjects();
  const { name = "" } = useLocalSearchParams<{ name?: string }>();

  function save(subject: ManualSubject) {
    addManual(subject);
    // Closes the catalogue too, so the student sees the subject in the booklet.
    router.dismissTo("/booklet");
  }

  return (
    <Screen title={texts.subjects.addByHand} onBack={() => goBack(router)}>
      <ManualSubjectForm initialName={name} onSave={save} />
    </Screen>
  );
}

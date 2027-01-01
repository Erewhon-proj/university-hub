import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";

import { goBack } from "../../navigation/goBack";
import type { ManualSubject } from "../../subjects/chosenSubjects";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";
import { SheetButton } from "../../ui/Sheet";
import { useUniversity } from "../../university/UniversityContext";
import { ManualSubjectForm } from "./ManualSubjectForm";

/** The page that adds a subject written by hand. Its address can hold the name to start from. */
export function ManualSubjectScreen() {
  const texts = useTexts();
  const { addManual } = useSubjects();
  const { course } = useUniversity();
  const { name = "" } = useLocalSearchParams<{ name?: string }>();

  function save(subject: ManualSubject) {
    addManual(subject);
    // Closes the catalogue too, so the student sees the subject in the booklet.
    router.dismissTo("/booklet");
  }

  return (
    <Screen title={texts.subjects.addByHand} onBack={() => goBack(router)}>
      <ManualSubjectForm initialName={name} onSave={save} />
      {/* Without a course there is no catalogue page, where this button is otherwise. */}
      {course === null && (
        <View style={styles.elsewhere}>
          <SheetButton
            label={texts.subjects.searchElsewhere}
            onPress={() => router.push("/booklet/other-course")}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  elsewhere: { marginTop: 14 },
});

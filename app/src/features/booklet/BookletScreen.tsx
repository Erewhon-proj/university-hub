import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Screen } from "../../ui/Screen";
import { SheetButton } from "../../ui/Sheet";
import { BookletSummary } from "./BookletSummary";
import { SubjectRow } from "./SubjectRow";

/** The booklet: the subjects chosen for the current degree course, with their results. */
export function BookletScreen() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { subjects, remove, setResult } = useSubjects();
  return (
    <Screen title={texts.tabs.booklet}>
      <View style={styles.content}>
        <SheetButton
          label={texts.subjects.add}
          primary
          onPress={() => router.push("/booklet/add")}
        />
        {subjects.length === 0 ? (
          <Text style={[styles.none, { color: colors.muted }]}>{texts.subjects.none}</Text>
        ) : (
          <>
            <BookletSummary subjects={subjects} />
            <SheetButton label={texts.exams.title} onPress={() => router.push("/booklet/exams")} />
            <View role="list">
              {subjects.map((subject) => (
                <SubjectRow
                  key={subject.id}
                  subject={subject}
                  onRemove={() => remove(subject.id)}
                  onResult={(result) => setResult(subject.id, result)}
                />
              ))}
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, marginTop: 12 },
  none: { fontFamily: fontFamily.regular, fontSize: 15 },
});

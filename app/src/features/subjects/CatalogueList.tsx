import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Subject } from "../../lib/api/subjects";
import { subjectsByYear } from "../../subjects/catalogue";
import { subjectId, type ChosenSubject } from "../../subjects/chosenSubjects";
import type { SubjectOrigin } from "../../subjects/subjectOrigin";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { RemoveSheet } from "./RemoveSheet";
import { PressableScale } from "../../ui/PressableScale";

type CatalogueListProps = {
  /** The key of the list that the chosen subjects go into. */
  listKey: string;
  subjects: Subject[];
  /** The course of the catalogue, or `null` when it is the student's own. */
  origin: SubjectOrigin | null;
};

/**
 * The subjects under their year. Pressing one chooses it, pressing it again removes it once the
 * student confirms.
 */
export function CatalogueList({ listKey, subjects, origin }: CatalogueListProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { subjects: chosen, add, remove } = useSubjects();
  return subjectsByYear(subjects).map((group) => (
    <View key={group.year} style={styles.year}>
      <Text role="heading" style={[styles.heading, { color: colors.ink }]}>
        {texts.subjects.year(group.year)}
      </Text>
      {group.subjects.map((subject) => {
        const id = subjectId(listKey, subject.code, origin);
        return (
          <SubjectOption
            key={id}
            subject={subject}
            chosen={chosen.find((other) => other.id === id)}
            onAdd={() => add(subject, origin)}
            onRemove={() => remove(id)}
          />
        );
      })}
    </View>
  ));
}

type SubjectOptionProps = {
  subject: Subject;
  /** The copy among the chosen subjects, when it is one of them. */
  chosen: ChosenSubject | undefined;
  onAdd: () => void;
  onRemove: () => void;
};

function SubjectOption({
  subject: { name, credits },
  chosen,
  onAdd,
  onRemove,
}: SubjectOptionProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const [removing, setRemoving] = useState(false);
  const checked = chosen !== undefined;
  const creditsText = texts.subjects.credits(credits);
  return (
    <>
      <PressableScale
        role="checkbox"
        aria-checked={checked}
        aria-label={`${name}, ${creditsText}`}
        onPress={() => (checked ? setRemoving(true) : onAdd())}
        style={[
          styles.option,
          { backgroundColor: checked ? colors.activeBackground : colors.surface },
        ]}
      >
        <View style={styles.text}>
          <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
          <Text style={[styles.credits, { color: checked ? colors.ink : colors.muted }]}>
            {creditsText}
          </Text>
        </View>
        <Ionicons
          name={checked ? "checkmark-circle" : "ellipse-outline"}
          size={24}
          color={checked ? colors.activeTint : colors.muted}
          aria-hidden
        />
      </PressableScale>
      <RemoveSheet
        name={name}
        hasResult={checked && chosen.result !== null}
        visible={removing}
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          onRemove();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  year: { gap: 8 },
  heading: { fontFamily: fontFamily.bold, fontSize: 18, marginTop: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, padding: 14 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  credits: { fontFamily: fontFamily.regular, fontSize: 14 },
});

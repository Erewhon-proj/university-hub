import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Subject } from "../../lib/api/subjects";
import { fitsWholeYear, subjectsByYear } from "../../subjects/catalogue";
import { subjectId, type ChosenSubject } from "../../subjects/chosenSubjects";
import type { SubjectOrigin } from "../../subjects/subjectOrigin";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PillButton } from "../../ui/PillButton";
import { RemoveSheet } from "./RemoveSheet";

type CatalogueListProps = {
  /** The key of the list that the chosen subjects go into. */
  listKey: string;
  subjects: Subject[];
  /** The course of the catalogue, or `null` when it is the student's own. */
  origin: SubjectOrigin | null;
  /** Whether a year that is not too big has a button that adds all its subjects. */
  offersWholeYears: boolean;
};

/**
 * The subjects under their year. Pressing one chooses it, pressing it again removes it once the
 * student confirms.
 */
export function CatalogueList({ listKey, subjects, origin, offersWholeYears }: CatalogueListProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { subjects: chosen, add, addAll, remove } = useSubjects();
  const chosenIds = new Set(chosen.map(({ id }) => id));

  function canAddAll(ofYear: Subject[]): boolean {
    return (
      offersWholeYears &&
      fitsWholeYear(ofYear) &&
      ofYear.some(({ code }) => !chosenIds.has(subjectId(listKey, code, origin)))
    );
  }

  return subjectsByYear(subjects).map((group) => (
    <View key={group.year} style={styles.year}>
      <View style={styles.top}>
        <Text role="heading" style={[styles.heading, { color: colors.ink }]}>
          {texts.subjects.year(group.year)}
        </Text>
        {canAddAll(group.subjects) && (
          <PillButton
            label={texts.subjects.addYear.label}
            name={texts.subjects.addYear.name(group.year)}
            onPress={() => addAll(group.subjects)}
          />
        )}
      </View>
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
      <Pressable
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
      </Pressable>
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
  // As tall as the button, so the list does not move when the button goes away.
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 36,
    marginTop: 8,
  },
  heading: { fontFamily: fontFamily.bold, fontSize: 18 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, padding: 14 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  credits: { fontFamily: fontFamily.regular, fontSize: 14 },
});

import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Subject } from "../../lib/api/subjects";
import { subjectsByYear } from "../../subjects/catalogue";
import { isChosen } from "../../subjects/chosenSubjects";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";

/** The subjects under their year. Pressing one chooses it, pressing it again removes it. */
export function CatalogueList({ subjects }: { subjects: Subject[] }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { subjects: chosen, toggle } = useSubjects();
  return subjectsByYear(subjects).map((group) => (
    <View key={group.year} style={styles.year}>
      <Text role="heading" style={[styles.heading, { color: colors.ink }]}>
        {texts.subjects.year(group.year)}
      </Text>
      {group.subjects.map((subject) => (
        <SubjectOption
          key={subject.code}
          subject={subject}
          checked={isChosen(chosen, subject)}
          onPress={() => toggle(subject)}
        />
      ))}
    </View>
  ));
}

type SubjectOptionProps = { subject: Subject; checked: boolean; onPress: () => void };

function SubjectOption({ subject: { name, credits }, checked, onPress }: SubjectOptionProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const creditsText = texts.subjects.credits(credits);
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      aria-label={`${name}, ${creditsText}`}
      onPress={onPress}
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

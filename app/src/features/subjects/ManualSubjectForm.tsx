import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Semester } from "../../lib/api/subjects";
import type { ManualSubject } from "../../subjects/chosenSubjects";
import {
  COURSE_YEARS,
  MAX_CREDITS,
  MIN_CREDITS,
  readManualSubject,
  type ManualFields,
  type WrongField,
} from "../../subjects/manualSubject";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PillButton } from "../../ui/PillButton";
import { Segment } from "../../ui/Segment";
import { SheetButton } from "../../ui/Sheet";
import { TextField } from "../../ui/TextField";

/** The value of the option that leaves a choice empty. */
const NOT_GIVEN = "none";

const SEMESTERS: readonly Semester[] = ["first", "second", "fullYear"];

type ManualSubjectFormProps = {
  /** The name to start from, for example a text that was searched and not found. */
  initialName: string;
  /** Called with the subject when every field is right. */
  onSave: (subject: ManualSubject) => void;
};

/** The form that adds a subject by hand. Only the name and the credits are required. */
export function ManualSubjectForm({ initialName, onSave }: ManualSubjectFormProps) {
  const { colors } = useTheme();
  const { form: texts } = useTexts().subjects;
  const [fields, setFields] = useState<ManualFields>({
    name: initialName,
    credits: "",
    year: null,
    semester: null,
  });
  const [wrong, setWrong] = useState<WrongField[]>([]);
  const notGiven = { value: NOT_GIVEN, label: "–", name: texts.notGiven } as const;

  /** Writes in a field that can be wrong: its error goes away until the next save. */
  function write(field: WrongField, value: string) {
    setFields({ ...fields, [field]: value });
    setWrong(wrong.filter((other) => other !== field));
  }

  function save() {
    const result = readManualSubject(fields);
    if (result.valid) {
      onSave(result.subject);
    } else {
      setWrong(result.wrong);
    }
  }

  return (
    <View style={styles.form}>
      <View style={styles.ready}>
        {texts.readyNames.map((name) => (
          <PillButton key={name} label={name} onPress={() => write("name", name)} />
        ))}
      </View>
      <TextField
        label={texts.name}
        value={fields.name}
        onChange={(value) => write("name", value)}
        error={wrong.includes("name") ? texts.wrong.name : undefined}
      />
      <TextField
        label={texts.credits}
        value={fields.credits}
        onChange={(value) => write("credits", value)}
        error={
          wrong.includes("credits") ? texts.wrong.credits(MIN_CREDITS, MAX_CREDITS) : undefined
        }
        inputMode="numeric"
      />
      <View style={styles.choice}>
        <Text aria-hidden style={[styles.label, { color: colors.muted }]}>
          {texts.year}
        </Text>
        <Segment
          label={texts.year}
          options={[
            notGiven,
            ...COURSE_YEARS.map((year) => ({ value: String(year), label: String(year) })),
          ]}
          value={fields.year === null ? NOT_GIVEN : String(fields.year)}
          onChange={(value) =>
            setFields({ ...fields, year: value === NOT_GIVEN ? null : Number(value) })
          }
        />
      </View>
      <View style={styles.choice}>
        <Text aria-hidden style={[styles.label, { color: colors.muted }]}>
          {texts.semester}
        </Text>
        <Segment<Semester | typeof NOT_GIVEN>
          label={texts.semester}
          options={[notGiven, ...SEMESTERS.map((value) => ({ value, ...texts.semesters[value] }))]}
          value={fields.semester ?? NOT_GIVEN}
          onChange={(value) =>
            setFields({ ...fields, semester: value === NOT_GIVEN ? null : value })
          }
        />
      </View>
      <SheetButton label={texts.save} primary onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 18, marginTop: 12 },
  ready: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { gap: 6 },
  label: { fontFamily: fontFamily.semiBold, fontSize: 14 },
});

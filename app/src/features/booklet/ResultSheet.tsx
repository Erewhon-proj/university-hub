import { StyleSheet, Text, View } from "react-native";

import type { ChosenSubject } from "../../subjects/chosenSubjects";
import { EXAM_RESULTS, type ExamResult } from "../../subjects/results";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { resultText } from "./resultText";
import { PressableScale } from "../../ui/PressableScale";

type ResultSheetProps = {
  subject: ChosenSubject;
  visible: boolean;
  onClose: () => void;
  /** Called with the pressed result, or with `null` to take the result away. */
  onChange: (result: ExamResult | null) => void;
};

/** Every result an exam can have. Pressing one records it and closes the sheet. */
export function ResultSheet({ subject, visible, onClose, onChange }: ResultSheetProps) {
  const { colors } = useTheme();
  const texts = useTexts();

  function change(result: ExamResult | null) {
    onChange(result);
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle text={subject.name} />
      <View role="radiogroup" aria-label={texts.booklet.result} style={styles.results}>
        {EXAM_RESULTS.map((result) => {
          const checked = result === subject.result;
          const { label, name } = resultText(result, texts.booklet);
          return (
            <PressableScale
              key={result}
              role="radio"
              aria-checked={checked}
              aria-label={name}
              onPress={() => change(result)}
              style={[
                styles.result,
                { backgroundColor: checked ? colors.activeBackground : colors.surface },
              ]}
            >
              <Text style={[styles.label, { color: checked ? colors.activeTint : colors.ink }]}>
                {label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
      {subject.result !== null && (
        <SheetButton label={texts.booklet.removeResult} onPress={() => change(null)} />
      )}
      <SheetButton label={texts.common.close} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  results: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  result: {
    minWidth: 56,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  label: { fontFamily: fontFamily.semiBold, fontSize: 16 },
});

import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { courseLabel, type ChoiceStep } from "../../university/choice";
import type { ChoiceDraft } from "../../university/draft";
import { localizedText } from "../../university/localizedText";
import { useUniversity } from "../../university/UniversityContext";
import { ChoiceSteps } from "./ChoiceSteps";
import { PressableScale } from "../../ui/PressableScale";

type UniversitySheetProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * Where the student studies, one row for each part of the choice. "Cambia" asks that part and
 * the ones after it inside the same sheet.
 */
export function UniversitySheet({ visible, onClose }: UniversitySheetProps) {
  const texts = useTexts();
  // The part being changed, or `null` while the sheet shows the choice.
  const [change, setChange] = useState<ChoiceDraft | null>(null);

  function close() {
    setChange(null);
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={close}>
      <SheetTitle text={texts.university.sheetTitle} />
      {change === null ? (
        <CurrentChoice onChange={setChange} />
      ) : (
        <ChoiceSteps start={change} onBack={() => setChange(null)} onDone={() => setChange(null)} />
      )}
      <SheetButton label={texts.common.close} onPress={close} />
    </Sheet>
  );
}

function CurrentChoice({ onChange }: { onChange: (start: ChoiceDraft) => void }) {
  const texts = useTexts();
  const { language } = useSettings();
  const { university, department, course } = useUniversity();
  return (
    <>
      <ChoiceRow
        part="university"
        value={
          university === null
            ? texts.university.none
            : localizedText(university.name, language, university.language)
        }
        onChange={() => onChange({ step: "university" })}
      />
      {university && department && (
        <ChoiceRow
          part="department"
          value={localizedText(department.name, language, university.language)}
          onChange={() => onChange({ step: "department", university })}
        />
      )}
      {university && department && course && (
        <ChoiceRow
          part="course"
          value={courseLabel(course, texts.university.levels, language, university.language)}
          onChange={() => onChange({ step: "course", university, department })}
        />
      )}
    </>
  );
}

type ChoiceRowProps = { part: ChoiceStep; value: string; onChange: () => void };

function ChoiceRow({ part, value, onChange }: ChoiceRowProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <View style={styles.rowText}>
        <Text style={[styles.label, { color: colors.muted }]}>{texts.university.parts[part]}</Text>
        <Text style={[styles.value, { color: colors.ink }]}>{value}</Text>
      </View>
      <PressableScale
        role="button"
        aria-label={texts.university.changePart[part]}
        onPress={onChange}
        style={styles.change}
      >
        <Text style={[styles.changeText, { color: colors.activeTint }]}>
          {texts.university.change}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, paddingLeft: 16 },
  rowText: { flex: 1, gap: 2, paddingVertical: 12 },
  label: { fontFamily: fontFamily.regular, fontSize: 13 },
  value: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  change: { alignSelf: "stretch", justifyContent: "center", paddingHorizontal: 16 },
  changeText: { fontFamily: fontFamily.semiBold, fontSize: 15 },
});

import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { goBack } from "../../navigation/goBack";
import { useSettings } from "../../settings/SettingsContext";
import { LANGUAGES } from "../../settings/settings";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { localizedText } from "../../university/localizedText";
import { useUniversity } from "../../university/UniversityContext";
import { Screen } from "../../ui/Screen";
import { Segment } from "../../ui/Segment";
import { CoverChoices } from "../cover/CoverChoices";
import { BarPanel } from "../services/BarPanel";
import { UniversitySheet } from "../university/UniversitySheet";
import { AccessSheet } from "./AccessSheet";
import { BackendAddressForm } from "./BackendAddressForm";
import { LevelBar } from "./LevelBar";
import { ThemeCards } from "./ThemeCards";
import { PressableScale } from "../../ui/PressableScale";

/** The profile: access level, theme, language, the chosen university and the backend. */
export function ProfileScreen() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { settings, language, updateSettings } = useSettings();
  const { university } = useUniversity();
  const [openSheet, setOpenSheet] = useState<"access" | "university" | "bar" | null>(null);
  const universityName =
    university === null
      ? texts.university.none
      : localizedText(university.name, language, university.language);
  const accountLabel =
    settings.accessLevel === "verified" ? texts.profile.manageAccount : texts.profile.signIn;

  return (
    <Screen title={texts.profile.levels[settings.accessLevel].short} onBack={() => goBack(router)}>
      <View style={styles.header}>
        <Text style={[styles.muted, { color: colors.muted }]}>{universityName}</Text>
        <LevelBar level={settings.accessLevel} />
        <PressableScale
          role="button"
          onPress={() => setOpenSheet("access")}
          style={[styles.account, { backgroundColor: colors.surface, borderColor: colors.line }]}
        >
          <Text style={[styles.accountText, { color: colors.ink }]}>{accountLabel}</Text>
        </PressableScale>
      </View>

      <Section title={texts.profile.appearance}>
        <ThemeCards />
        <Text style={[styles.subheading, { color: colors.muted }]}>{texts.cover.title}</Text>
        <CoverChoices />
      </Section>

      <Section title={texts.profile.language}>
        <Segment
          label={texts.profile.language}
          options={LANGUAGES.map((value) => ({ value, label: texts.profile.languageNames[value] }))}
          value={language}
          onChange={(value) => updateSettings({ language: value })}
        />
      </Section>

      <Section title={texts.profile.yourApp}>
        <PressableScale
          role="button"
          onPress={() => setOpenSheet("university")}
          style={[styles.row, { backgroundColor: colors.surface }]}
        >
          <Text style={[styles.rowLabel, { color: colors.ink }]}>{texts.profile.myUniversity}</Text>
          <Text style={[styles.muted, styles.rowValue, { color: colors.muted }]}>
            {universityName}
          </Text>
        </PressableScale>
        <PressableScale
          role="button"
          onPress={() => setOpenSheet("bar")}
          style={[styles.row, { backgroundColor: colors.surface }]}
        >
          <Text style={[styles.rowLabel, { color: colors.ink }]}>{texts.bar.title}</Text>
          <Text style={[styles.muted, styles.rowValue, { color: colors.muted }]}>
            {texts.bar.edit}
          </Text>
        </PressableScale>
      </Section>

      <Section title={texts.profile.backend.title}>
        <BackendAddressForm />
      </Section>

      <AccessSheet visible={openSheet === "access"} onClose={() => setOpenSheet(null)} />
      <UniversitySheet visible={openSheet === "university"} onClose={() => setOpenSheet(null)} />
      <BarPanel visible={openSheet === "bar"} onClose={() => setOpenSheet(null)} />
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text role="heading" style={[styles.sectionTitle, { color: colors.ink }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: 14, marginTop: 4 },
  account: { alignItems: "center", borderRadius: 16, borderWidth: 1, paddingVertical: 14 },
  accountText: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  section: { gap: 10, marginTop: 28 },
  sectionTitle: { fontFamily: fontFamily.bold, fontSize: 20 },
  subheading: { fontFamily: fontFamily.semiBold, fontSize: 14, marginTop: 6 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderRadius: 14,
    padding: 14,
  },
  rowLabel: { fontFamily: fontFamily.semiBold, fontSize: 15 },
  rowValue: { flexShrink: 1, textAlign: "right" },
  muted: { fontFamily: fontFamily.regular, fontSize: 14 },
});

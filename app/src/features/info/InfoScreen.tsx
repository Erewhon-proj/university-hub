import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";

import type { InfoSheet } from "../../lib/api/universities";
import { goBack } from "../../navigation/goBack";
import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Screen } from "../../ui/Screen";
import { localizedText, type LocalizedText } from "../../university/localizedText";
import { useUniversity } from "../../university/UniversityContext";
import { contactsOf, type Contact, type ContactKind } from "./contacts";
import { PressableScale } from "../../ui/PressableScale";

const ICONS: Record<ContactKind, ComponentProps<typeof Ionicons>["name"]> = {
  address: "location-outline",
  phone: "call-outline",
  email: "mail-outline",
  openingHours: "time-outline",
  website: "globe-outline",
};

/** The public contacts of the chosen department, then those of its university. */
export function InfoScreen() {
  const texts = useTexts();
  const { university, department } = useUniversity();
  return (
    <Screen title={texts.info.title} onBack={() => goBack(router)}>
      {university && department && (
        <ContactSection
          name={department.name}
          info={department.info}
          mainLanguage={university.language}
        />
      )}
      {university && (
        <ContactSection
          name={university.name}
          info={university.info}
          mainLanguage={university.language}
        />
      )}
    </Screen>
  );
}

type ContactSectionProps = { name: LocalizedText; info: InfoSheet; mainLanguage: string };

function ContactSection({ name, info, mainLanguage }: ContactSectionProps) {
  const { colors } = useTheme();
  const { language } = useSettings();
  return (
    <View style={styles.section}>
      <Text role="heading" style={[styles.sectionTitle, { color: colors.ink }]}>
        {localizedText(name, language, mainLanguage)}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {contactsOf(info, language, mainLanguage).map((contact) => (
          <ContactRow key={`${contact.kind} ${contact.text}`} contact={contact} />
        ))}
      </View>
    </View>
  );
}

function ContactRow({ contact: { kind, text, url } }: { contact: Contact }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const label = texts.info.kinds[kind];
  const content = (
    <>
      <Ionicons name={ICONS[kind]} size={22} color={colors.activeTint} aria-hidden />
      <View style={styles.rowText}>
        <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
        <Text style={[styles.value, { color: url === null ? colors.ink : colors.activeTint }]}>
          {text}
        </Text>
      </View>
    </>
  );
  if (url === null) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <PressableScale
      role="link"
      aria-label={`${label}, ${text}`}
      // A device that cannot open the link, such as a tablet without calls, still shows the text.
      onPress={() => void Linking.openURL(url).catch(() => {})}
      style={styles.row}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10, marginTop: 20 },
  sectionTitle: { fontFamily: fontFamily.bold, fontSize: 18 },
  card: { borderRadius: 16, paddingVertical: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowText: { flex: 1, gap: 1 },
  label: { fontFamily: fontFamily.regular, fontSize: 13 },
  value: { fontFamily: fontFamily.semiBold, fontSize: 15 },
});

import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { ACCESS_LEVELS, levelTag, type AccessLevel } from "../../settings/settings";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";

type AccessSheetProps = {
  visible: boolean;
  onClose: () => void;
};

type Page = "levels" | "verify";

/**
 * The mock sign-in of the prototype: the three levels, then a page that simulates the email
 * verification. Nothing is sent anywhere: a real login needs an agreement with the university.
 */
export function AccessSheet({ visible, onClose }: AccessSheetProps) {
  const { colors } = useTheme();
  const [page, setPage] = useState<Page>("levels");

  function close() {
    setPage("levels");
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.root}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.shadow }]} onPress={close} />
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          {page === "levels" ? (
            <LevelsPage onVerify={() => setPage("verify")} onClose={close} />
          ) : (
            <VerifyPage onCancel={() => setPage("levels")} onDone={close} />
          )}
        </View>
      </View>
    </Modal>
  );
}

function LevelsPage({ onVerify, onClose }: { onVerify: () => void; onClose: () => void }) {
  const texts = useTexts();
  const { settings, updateSettings } = useSettings();
  const verified = settings.accessLevel === "verified";
  return (
    <>
      <SheetTitle text={texts.profile.access.title} />
      {ACCESS_LEVELS.map((level) => (
        <LevelRow key={level} level={level} userLevel={settings.accessLevel} />
      ))}
      {verified ? (
        <>
          <SheetButton
            label={texts.profile.access.signOut}
            primary
            onPress={() => {
              updateSettings({ accessLevel: "guest" });
              onClose();
            }}
          />
          <SheetButton label={texts.profile.access.close} onPress={onClose} />
        </>
      ) : (
        <>
          <SheetButton label={texts.profile.access.verifyWithEmail} primary onPress={onVerify} />
          <SheetButton label={texts.profile.access.continueAsGuest} onPress={onClose} />
        </>
      )}
    </>
  );
}

function VerifyPage({ onCancel, onDone }: { onCancel: () => void; onDone: () => void }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const { updateSettings } = useSettings();
  return (
    <>
      <SheetTitle text={texts.profile.access.verifyTitle} />
      <Text style={[styles.description, { color: colors.muted }]}>
        {texts.profile.access.verifyText}
      </Text>
      <SheetButton
        label={texts.profile.access.simulate}
        primary
        onPress={() => {
          updateSettings({ accessLevel: "verified" });
          onDone();
        }}
      />
      <SheetButton label={texts.profile.access.cancel} onPress={onCancel} />
    </>
  );
}

/** One level: its name, what it gives, and a tag for the current one or the one not active. */
function LevelRow({ level, userLevel }: { level: AccessLevel; userLevel: AccessLevel }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const tag = levelTag(level, userLevel);
  return (
    <View style={[styles.row, { borderColor: colors.line }]}>
      <View style={styles.rowText}>
        <Text style={[styles.levelName, { color: colors.ink }]}>
          {texts.profile.levels[level].name}
        </Text>
        <Text style={[styles.description, { color: colors.muted }]}>
          {texts.profile.levels[level].description}
        </Text>
      </View>
      {tag !== null && (
        <Text style={[styles.tag, { color: colors.activeTint, borderColor: colors.line }]}>
          {texts.profile.access[tag]}
        </Text>
      )}
    </View>
  );
}

function SheetTitle({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <Text role="heading" style={[styles.title, { color: colors.ink }]}>
      {text}
    </Text>
  );
}

type SheetButtonProps = { label: string; primary?: boolean; onPress: () => void };

function SheetButton({ label, primary = false, onPress }: SheetButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: primary ? colors.activeBackground : colors.surface },
      ]}
    >
      <Text style={[styles.buttonText, { color: primary ? colors.activeTint : colors.ink }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    gap: 10,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  title: { fontFamily: fontFamily.bold, fontSize: 26, marginBottom: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  rowText: { flex: 1, gap: 2 },
  levelName: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  description: { fontFamily: fontFamily.regular, fontSize: 14 },
  tag: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  button: { alignItems: "center", borderRadius: 16, paddingVertical: 14 },
  buttonText: { fontFamily: fontFamily.semiBold, fontSize: 16 },
});

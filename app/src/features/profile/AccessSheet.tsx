import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { ACCESS_LEVELS, levelTag, type AccessLevel } from "../../settings/settings";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";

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
  const [page, setPage] = useState<Page>("levels");

  function close() {
    setPage("levels");
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={close}>
      {page === "levels" ? (
        <LevelsPage onVerify={() => setPage("verify")} onClose={close} />
      ) : (
        <VerifyPage onCancel={() => setPage("levels")} onDone={close} />
      )}
    </Sheet>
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

const styles = StyleSheet.create({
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
});

import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { BUNDLED_COVERS, type CoverChoice } from "../../cover/cover";
import { useCover } from "../../cover/CoverContext";
import { CoverPicture } from "../../cover/CoverPicture";
import { pickCoverImage } from "../../lib/image/pickCoverImage";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { PressableScale } from "../../ui/PressableScale";

/**
 * The cover choices: every bundled cover, the own image when there is one, and the button that
 * picks a new image. Used in the profile and in the sheet that Home opens.
 */
export function CoverChoices() {
  const { colors } = useTheme();
  const texts = useTexts();
  const { cover, chooseCover, setOwnImage } = useCover();
  const [picking, setPicking] = useState(false);
  const [failed, setFailed] = useState(false);
  const choices: readonly CoverChoice[] =
    cover.image === null ? BUNDLED_COVERS : [...BUNDLED_COVERS, "own"];

  async function chooseImage() {
    setPicking(true);
    setFailed(false);
    const result = await pickCoverImage();
    setPicking(false);
    if (result.kind === "picked") {
      setOwnImage(result.image);
    } else if (result.kind === "failed") {
      setFailed(true);
    }
  }

  return (
    <View style={styles.root}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View role="radiogroup" aria-label={texts.cover.title} style={styles.row}>
          {choices.map((choice) => {
            const checked = cover.choice === choice;
            const label = choice === "own" ? texts.cover.own : texts.cover.names[choice];
            return (
              <PressableScale
                key={choice}
                role="radio"
                aria-checked={checked}
                aria-label={label}
                onPress={() => chooseCover(choice)}
                style={styles.card}
              >
                <CoverPicture
                  cover={{ choice, image: cover.image }}
                  style={[
                    styles.preview,
                    { borderColor: checked ? colors.activeTint : colors.line },
                    checked && styles.previewChecked,
                  ]}
                />
                <Text
                  style={[
                    styles.label,
                    { color: checked ? colors.activeTint : colors.ink },
                    checked && styles.labelChecked,
                  ]}
                >
                  {label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>
      <PressableScale
        role="button"
        aria-label={texts.cover.choose}
        aria-disabled={picking}
        disabled={picking}
        onPress={() => void chooseImage()}
        style={[styles.choose, { backgroundColor: colors.surface, borderColor: colors.line }]}
      >
        <Text style={[styles.chooseText, { color: colors.ink }]}>{texts.cover.choose}</Text>
      </PressableScale>
      {failed && (
        <Text role="alert" style={[styles.failed, { color: colors.activeTint }]}>
          {texts.cover.failed}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  row: { flexDirection: "row", gap: 10 },
  card: { width: 120, alignItems: "center", gap: 6 },
  preview: { alignSelf: "stretch", borderRadius: 14, borderWidth: 1 },
  previewChecked: { borderWidth: 2 },
  label: { fontFamily: fontFamily.regular, fontSize: 14 },
  labelChecked: { fontFamily: fontFamily.semiBold },
  choose: { alignItems: "center", borderRadius: 14, borderWidth: 1, paddingVertical: 12 },
  chooseText: { fontFamily: fontFamily.semiBold, fontSize: 15 },
  failed: { fontFamily: fontFamily.regular, fontSize: 14 },
});

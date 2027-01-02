import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { goBack } from "../../navigation/goBack";
import { useSettings } from "../../settings/SettingsContext";
import { catalogueOf, firstQuestion } from "../../subjects/otherCourse";
import { useSubjects } from "../../subjects/SubjectsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Screen } from "../../ui/Screen";
import { SheetButton } from "../../ui/Sheet";
import type { Place } from "../../university/choice";
import { localizedText } from "../../university/localizedText";
import { useUniversity } from "../../university/UniversityContext";
import { PlaceSteps } from "../university/PlaceSteps";

/**
 * The page that asks in which course to look for a subject. The student's own course stays the
 * same. Its address can hold the text already searched.
 */
export function OtherCourseScreen() {
  const texts = useTexts();
  const { university, department } = useUniversity();
  const { currentKey } = useSubjects();
  const { search = "" } = useLocalSearchParams<{ search?: string }>();
  // The chosen place when it has no catalogue, or `null` while the student chooses.
  const [withoutCatalogue, setWithoutCatalogue] = useState<Place | null>(null);

  if (university === null || department === null || currentKey === null) {
    return <Redirect href="/booklet" />;
  }

  function open(place: Place, own: { universityId: string; key: string }) {
    const catalogue = catalogueOf(place, own);
    switch (catalogue.kind) {
      case "own":
        router.dismissTo("/booklet/add");
        break;
      case "other":
        router.push({
          pathname: "/booklet/other-course-subjects",
          params: { origin: JSON.stringify(catalogue.origin), search },
        });
        break;
      case "none":
        setWithoutCatalogue(place);
    }
  }

  return (
    <Screen title={texts.subjects.searchElsewhere} onBack={() => goBack(router)}>
      <View style={styles.content}>
        {withoutCatalogue === null ? (
          <PlaceSteps
            // A page left open must not go on with the university of before.
            key={currentKey}
            start={firstQuestion(university, department)}
            firstStep="university"
            currentUniversity={university}
            inPage
            onChosen={(place) => open(place, { universityId: university.id, key: currentKey })}
          />
        ) : (
          <NoCatalogue
            place={withoutCatalogue}
            onAddByHand={() =>
              router.push({ pathname: "/booklet/add-by-hand", params: { name: search } })
            }
            onChooseAnother={() => setWithoutCatalogue(null)}
          />
        )}
      </View>
    </Screen>
  );
}

type NoCatalogueProps = {
  place: Place;
  onAddByHand: () => void;
  onChooseAnother: () => void;
};

/** Says that the subjects of a place cannot be read, and what the student can do. */
function NoCatalogue({ place, onAddByHand, onChooseAnother }: NoCatalogueProps) {
  const { colors } = useTheme();
  const { subjects: texts } = useTexts();
  const { language } = useSettings();
  const { university, department } = place;
  return (
    <>
      <Text role="heading" style={[styles.heading, { color: colors.ink }]}>
        {localizedText(department.name, language, university.language)}
      </Text>
      <Text role="status" style={[styles.text, { color: colors.muted }]}>
        {texts.noCatalogue}
      </Text>
      <SheetButton label={texts.addByHand} primary onPress={onAddByHand} />
      <SheetButton label={texts.chooseAnother} onPress={onChooseAnother} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, marginTop: 12 },
  heading: { fontFamily: fontFamily.bold, fontSize: 20 },
  text: { fontFamily: fontFamily.regular, fontSize: 15 },
});

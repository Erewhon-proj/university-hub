import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { searchSubjects, shortDate } from "../../subjects/catalogue";
import { useCatalogue } from "../../subjects/useCatalogue";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { ErrorBox } from "../../ui/ErrorBox";
import { LoadingText } from "../../ui/LoadingText";
import { SheetButton } from "../../ui/Sheet";
import { TextField } from "../../ui/TextField";
import { CatalogueList } from "./CatalogueList";

type CourseCatalogueProps = {
  /** The key of the list of the course. */
  listKey: string;
  courseId: string;
  /** Opens the form, starting from a name: the searched text when no subject has it. */
  onAddByHand: (name: string) => void;
};

/** The catalogue of a course with its search. A subject can be added by hand in every case. */
export function CourseCatalogue({ listKey, courseId, onAddByHand }: CourseCatalogueProps) {
  const { colors } = useTheme();
  const { subjects: texts } = useTexts();
  const { catalogue, status, retry } = useCatalogue(listKey, courseId);
  const [searched, setSearched] = useState("");
  const found = searchSubjects(catalogue?.subjects ?? [], searched);
  const savedCopy =
    catalogue === null ? undefined : texts.savedCopy(shortDate(catalogue.collectedAt));
  const noResults = catalogue !== null && found.length === 0;

  return (
    <View style={styles.content}>
      {status === "failed" && <ErrorBox message={savedCopy} onRetry={retry} />}
      {catalogue === null && status === "loading" && <LoadingText />}
      {catalogue !== null && (
        <TextField label={texts.search} value={searched} onChange={setSearched} />
      )}
      {noResults && (
        <Text role="status" style={[styles.text, { color: colors.muted }]}>
          {texts.noResults}
        </Text>
      )}
      <SheetButton
        label={texts.addByHand}
        onPress={() => onAddByHand(noResults ? searched.trim() : "")}
      />
      <CatalogueList subjects={found} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, marginTop: 12 },
  text: { fontFamily: fontFamily.regular, fontSize: 15 },
});

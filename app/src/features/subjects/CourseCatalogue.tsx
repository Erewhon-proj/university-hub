import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { searchSubjects, shortDate } from "../../subjects/catalogue";
import type { SubjectOrigin } from "../../subjects/subjectOrigin";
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
  /** The key of the list that the chosen subjects go into. */
  listKey: string;
  courseId: string;
  /** The course of the catalogue, or `null` when it is the student's own. */
  origin?: SubjectOrigin | null;
  /** The text searched when the page opens. */
  initialSearch?: string;
  /** Opens the form, starting from a name: the searched text when no subject has it. */
  onAddByHand: (name: string) => void;
  /** Opens the search in another course, with the searched text. Without it there is no button. */
  onSearchElsewhere?: (searched: string) => void;
};

/** The catalogue of a course with its search. A subject can be added by hand in every case. */
export function CourseCatalogue({
  listKey,
  courseId,
  origin = null,
  initialSearch = "",
  onAddByHand,
  onSearchElsewhere,
}: CourseCatalogueProps) {
  const { colors } = useTheme();
  const { subjects: texts } = useTexts();
  const { catalogue, status, retry } = useCatalogue(origin === null ? listKey : null, courseId);
  const [searched, setSearched] = useState(initialSearch);
  const found = searchSubjects(catalogue?.subjects ?? [], searched);
  const savedCopy =
    catalogue === null ? undefined : texts.savedCopy(shortDate(catalogue.collectedAt));
  // Trying again would not help. A copy on the device is still shown, with its date.
  const notServed = status === "notServed" && catalogue === null;
  const failed = status === "failed" || (status === "notServed" && catalogue !== null);
  const noResults = catalogue !== null && found.length === 0;

  return (
    <View style={styles.content}>
      {failed && <ErrorBox message={savedCopy} onRetry={retry} />}
      {notServed && (
        <Text role="status" style={[styles.text, { color: colors.muted }]}>
          {texts.noCatalogue}
        </Text>
      )}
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
        onPress={() => onAddByHand(catalogue === null || noResults ? searched.trim() : "")}
      />
      {onSearchElsewhere && (
        <SheetButton
          label={texts.searchElsewhere}
          onPress={() => onSearchElsewhere(searched.trim())}
        />
      )}
      <CatalogueList
        listKey={listKey}
        subjects={found}
        origin={origin}
        // From another course students take single subjects. A search hides part of each year.
        offersWholeYears={origin === null && searched.trim() === ""}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, marginTop: 12 },
  text: { fontFamily: fontFamily.regular, fontSize: 15 },
});

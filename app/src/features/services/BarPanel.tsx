import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { LoadedData } from "../../ui/LoadedData";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import {
  candidatePlaces,
  moveDown,
  moveUp,
  placeModule,
  placeServiceId,
  togglePlace,
  type PlaceId,
} from "./bar";
import { useCatalogue } from "./CatalogueContext";
import { loadedServices } from "./catalogueRules";
import { useCatalogueText } from "./useCatalogueText";
import { PressableScale } from "../../ui/PressableScale";

/** The name of a place of the bar: the label of its module, or the name of its service. */
export function usePlaceName(): (place: PlaceId) => string {
  const texts = useTexts();
  const read = useCatalogueText();
  const { services } = useCatalogue();
  const loaded = loadedServices(services);
  return (place) => {
    const module = placeModule(place);
    if (module !== null) {
      return texts.tabs[module];
    }
    const service = loaded.find((entry) => entry.id === placeServiceId(place));
    return service === undefined ? place : read(service.name);
  };
}

type BarPanelProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * The panel of the bottom bar: the places the user can show after Home and Services, among the
 * defaults and the favourite services, each with a check and arrows to move it.
 */
export function BarPanel({ visible, onClose }: BarPanelProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { bar, setBar, favourites, services, modules, reload } = useCatalogue();
  const name = usePlaceName();
  const candidates = candidatePlaces(bar, favourites, loadedServices(services), modules);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      footer={<SheetButton label={texts.bar.done} primary onPress={onClose} />}
    >
      <SheetTitle text={texts.bar.title} />
      <Text style={[styles.hint, { color: colors.muted }]}>{texts.bar.hint}</Text>
      {/* The places of the bar are known only once the services are: editing it before would
          store a bar without the favourite services. */}
      <LoadedData result={services} onRetry={reload}>
        {() =>
          candidates.map((place) => (
            <PlaceRow
              key={place}
              name={name(place)}
              shown={bar.includes(place)}
              first={bar[0] === place}
              last={bar.at(-1) === place}
              onToggle={() => setBar(togglePlace(bar, place))}
              onUp={() => setBar(moveUp(bar, place))}
              onDown={() => setBar(moveDown(bar, place))}
            />
          ))
        }
      </LoadedData>
    </Sheet>
  );
}

type PlaceRowProps = {
  name: string;
  shown: boolean;
  first: boolean;
  last: boolean;
  onToggle: () => void;
  onUp: () => void;
  onDown: () => void;
};

function PlaceRow({ name, shown, first, last, onToggle, onUp, onDown }: PlaceRowProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <PressableScale
        role="checkbox"
        aria-checked={shown}
        aria-label={name}
        onPress={onToggle}
        style={styles.check}
      >
        <Ionicons
          name={shown ? "checkbox" : "square-outline"}
          size={22}
          color={shown ? colors.activeTint : colors.muted}
          aria-hidden
        />
        <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
      </PressableScale>
      {shown && (
        <>
          <MoveButton
            label={`${texts.bar.moveUp}: ${name}`}
            icon="chevron-up"
            disabled={first}
            onPress={onUp}
          />
          <MoveButton
            label={`${texts.bar.moveDown}: ${name}`}
            icon="chevron-down"
            disabled={last}
            onPress={onDown}
          />
        </>
      )}
    </View>
  );
}

type MoveButtonProps = {
  label: string;
  icon: "chevron-up" | "chevron-down";
  disabled: boolean;
  onPress: () => void;
};

function MoveButton({ label, icon, disabled, onPress }: MoveButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={styles.move}
    >
      <Ionicons name={icon} size={20} color={disabled ? colors.line : colors.ink} aria-hidden />
    </PressableScale>
  );
}

// A row is as tall with its arrows as without them, so checking or unchecking a place does not
// change the height of the sheet and move its top edge.
const ROW_HEIGHT = 48;

const styles = StyleSheet.create({
  hint: { fontFamily: fontFamily.regular, fontSize: 14, marginBottom: 4 },
  row: {
    minHeight: ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  check: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  name: { fontFamily: fontFamily.semiBold, fontSize: 16 },
  move: { padding: 6 },
});

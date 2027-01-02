import { Ionicons } from "@expo/vector-icons";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import type { Service } from "../../lib/api/catalogue";
import type { ServiceView } from "../../lib/storage/catalogueStorage";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { usePressScale } from "../../ui/animation";
import { InfoButton } from "../../ui/InfoSheet";
import { FavouriteStar } from "./FavouriteStar";
import { ServiceIcon } from "./ServiceIcon";
import { useCatalogueText } from "./useCatalogueText";

type ServiceEntryProps = {
  service: Service;
  /** A row of the list, or a tile of the grid. */
  layout: ServiceView;
  starred: boolean;
  locked: boolean;
  onOpen: () => void;
  onStar: () => void;
  onInfo: () => void;
};

/**
 * One service of Services: its icon, name and author, which open it, and its star and "i".
 * The star and the "i" sit beside the button that opens, not inside it, so each one is a button
 * of its own for screen readers.
 */
export function ServiceEntry({
  service,
  layout,
  starred,
  locked,
  onOpen,
  onStar,
  onInfo,
}: ServiceEntryProps) {
  const { colors } = useTheme();
  const texts = useTexts();
  const read = useCatalogueText();
  const name = read(service.name);
  const kind = texts.services.kinds[service.kind];
  const label = [
    name,
    kind,
    ...(service.official ? [texts.services.official] : []),
    ...(locked ? [texts.services.locked] : []),
  ].join(", ");
  const grid = layout === "grid";
  // The whole card shrinks while its open area is pressed, not only the icon and the name.
  const press = usePressScale();
  return (
    <Animated.View
      testID="service-card"
      style={[
        grid ? styles.tile : styles.row,
        { backgroundColor: colors.surface, borderColor: colors.line },
        { transform: [{ scale: press.scale }] },
      ]}
    >
      <Pressable
        role="button"
        aria-label={label}
        onPress={onOpen}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={grid ? styles.tileOpen : styles.rowOpen}
      >
        <ServiceIcon service={service} locked={locked} size={grid ? 44 : 48} />
        <View style={grid ? styles.tileText : styles.rowText}>
          <Text
            numberOfLines={2}
            style={[styles.name, grid && styles.tileName, { color: colors.ink }]}
          >
            {name}
          </Text>
          <View style={[styles.byline, grid && styles.tileAuthor]}>
            {service.official && (
              <Ionicons name="checkmark-circle" size={13} color={colors.activeTint} aria-hidden />
            )}
            <Text numberOfLines={1} style={[styles.author, { color: colors.muted }]}>
              {service.author}
            </Text>
          </View>
        </View>
      </Pressable>
      <View style={grid ? styles.tileActions : styles.rowActions}>
        <FavouriteStar starred={starred} onPress={onStar} name={name} />
        <InfoButton onPress={onInfo} name={name} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  rowOpen: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14 },
  rowText: { flex: 1, gap: 2 },
  rowActions: { flexDirection: "row", alignItems: "center", gap: 2 },
  tile: {
    // Three tiles in a row, with the gap of the grid between them.
    width: "31.5%",
    justifyContent: "space-between",
    borderRadius: 16,
    borderWidth: 1,
    padding: 8,
    gap: 4,
  },
  tileOpen: { alignItems: "center", gap: 8, paddingTop: 6 },
  tileText: { alignItems: "center", gap: 2 },
  tileActions: { flexDirection: "row", justifyContent: "space-between" },
  name: { fontFamily: fontFamily.semiBold, fontSize: 15, lineHeight: 19 },
  // The author, after the mark of an official service.
  byline: { flexDirection: "row", alignItems: "center", gap: 3, maxWidth: "100%" },
  author: { flexShrink: 1, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 17 },
  // In the grid the name always takes two lines and the author one, so the star and the "i" sit
  // at the same height in every tile, whatever the length of the name.
  tileName: { textAlign: "center", height: 38 },
  tileAuthor: { justifyContent: "center", height: 17 },
});

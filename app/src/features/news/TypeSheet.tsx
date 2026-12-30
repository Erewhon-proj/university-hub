import { useTexts } from "../../texts";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { CheckRow } from "./CheckRow";
import { ALL_TYPES, toggleType } from "./filters";
import { useNews } from "./NewsContext";
import { TYPE_COLORS } from "./typeColors";

type FilterSheetProps = { visible: boolean; onClose: () => void };

/** One check box per type of news. */
export function TypeSheet({ visible, onClose }: FilterSheetProps) {
  const texts = useTexts();
  const { filters, setFilters } = useNews();
  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle text={texts.news.filters.type} />
      {ALL_TYPES.map((type) => {
        return (
          <CheckRow
            key={type}
            label={texts.news.types[type]}
            checked={filters.types.includes(type)}
            swatch={TYPE_COLORS[type]}
            onPress={() => setFilters({ ...filters, types: toggleType(filters.types, type) })}
          />
        );
      })}
      <SheetButton primary label={texts.news.done} onPress={onClose} />
    </Sheet>
  );
}

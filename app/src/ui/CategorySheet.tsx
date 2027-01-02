import { CheckRow } from "./CheckRow";
import { Sheet, SheetButton, SheetTitle } from "./Sheet";

type CategorySheetProps<T extends string> = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Every category, in the order of the sheet. */
  categories: readonly T[];
  labels: Record<T, string>;
  colors: Record<T, string>;
  chosen: readonly T[];
  onToggle: (category: T) => void;
  /** Chooses every category, or none when all are already chosen. */
  onToggleAll: () => void;
  texts: { done: string; selectAll: string; clearAll: string };
};

/**
 * One check box per category, each with its colour, and a button that chooses them all or none.
 */
export function CategorySheet<T extends string>({
  visible,
  onClose,
  title,
  categories,
  labels,
  colors,
  chosen,
  onToggle,
  onToggleAll,
  texts,
}: CategorySheetProps<T>) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      footer={<SheetButton primary label={texts.done} onPress={onClose} />}
    >
      <SheetTitle text={title} />
      <SheetButton
        label={chosen.length === categories.length ? texts.clearAll : texts.selectAll}
        onPress={onToggleAll}
      />
      {categories.map((category) => (
        <CheckRow
          key={category}
          label={labels[category]}
          checked={chosen.includes(category)}
          swatch={colors[category]}
          onPress={() => onToggle(category)}
        />
      ))}
    </Sheet>
  );
}

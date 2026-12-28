import { useTexts } from "../../texts";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { CoverChoices } from "./CoverChoices";

type CoverSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/** The cover choices in a sheet over Home, so the cover changes in view. */
export function CoverSheet({ visible, onClose }: CoverSheetProps) {
  const texts = useTexts();
  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle text={texts.cover.title} />
      <CoverChoices />
      <SheetButton label={texts.cover.done} primary onPress={onClose} />
    </Sheet>
  );
}

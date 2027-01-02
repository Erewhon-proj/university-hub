import type { SpottedChannel } from "../../lib/api/spotted";
import { useTexts } from "../../texts";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { useCatalogueText } from "../services/useCatalogueText";

type ChannelSheetProps = {
  visible: boolean;
  channels: readonly SpottedChannel[];
  onChoose: (channel: SpottedChannel) => void;
  onClose: () => void;
};

/** Asks which channel to write to, when the department has more than one. */
export function ChannelSheet({ visible, channels, onChoose, onClose }: ChannelSheetProps) {
  const texts = useTexts();
  const read = useCatalogueText();
  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle text={texts.spotted.chooseChannel} />
      {channels.map((channel) => (
        <SheetButton
          key={channel.username}
          label={read(channel.name)}
          onPress={() => onChoose(channel)}
        />
      ))}
    </Sheet>
  );
}

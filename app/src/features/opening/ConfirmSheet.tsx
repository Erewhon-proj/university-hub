import { Platform } from "react-native";

import { useTexts } from "../../texts";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import type { EntryInfo } from "./entryInfo";
import type { LeavingTarget, StoreApp } from "./opening";

/** An address about to open outside the hub, and what it is. */
export type Leaving = {
  target: LeavingTarget;
  url: string;
  /** The app of the service, which "open" starts in place of `url`, when there is one. */
  app: StoreApp | null;
  info: EntryInfo | null;
  /** The service it belongs to, when it is one, for the bar of the in-app browser. */
  serviceId: string | null;
};

type ConfirmSheetProps = {
  leaving: Leaving | null;
  /** Opens it outside the hub: in its app, or in the browser of the phone. */
  onOpen: (leaving: Leaving) => void;
  /** Opens the address in the in-app browser instead, as its site. */
  onOpenHere: (leaving: Leaving) => void;
  onCancel: () => void;
  /** Called once the sheet has gone, on iOS. */
  onDismiss?: () => void;
};

/**
 * Asks before the hub opens Telegram or another app: "You are about to leave the hub". Every
 * address is also a site, so the sheet offers to open it in the in-app browser instead. The web
 * build has no in-app browser, so there it offers only the app.
 */
export function ConfirmSheet({
  leaving,
  onOpen,
  onOpenHere,
  onCancel,
  onDismiss,
}: ConfirmSheetProps) {
  const texts = useTexts();
  return (
    <Sheet visible={leaving !== null} onClose={onCancel} onDismiss={onDismiss}>
      {leaving !== null && (
        <>
          <SheetTitle text={texts.opening.confirmTitles[leaving.target]} />
          {leaving.info?.summary}
          <SheetButton
            label={texts.opening.openApp[leaving.target]}
            primary
            onPress={() => onOpen(leaving)}
          />
          {Platform.OS !== "web" && (
            <SheetButton label={texts.opening.openHere} onPress={() => onOpenHere(leaving)} />
          )}
          <SheetButton label={texts.opening.cancel} onPress={onCancel} />
        </>
      )}
    </Sheet>
  );
}

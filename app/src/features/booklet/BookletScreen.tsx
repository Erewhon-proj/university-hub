import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";

export function BookletScreen() {
  const texts = useTexts();
  return <Screen title={texts.tabs.booklet} />;
}

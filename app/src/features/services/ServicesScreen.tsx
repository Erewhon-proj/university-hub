import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";

export function ServicesScreen() {
  const texts = useTexts();
  return <Screen title={texts.tabs.services} />;
}

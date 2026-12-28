import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";

export function MapsScreen() {
  const texts = useTexts();
  return <Screen title={texts.tabs.maps} />;
}

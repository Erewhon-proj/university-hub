import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";
import { useModuleInfo } from "../services/useModuleInfo";

export function MapsScreen() {
  const texts = useTexts();
  const info = useModuleInfo("maps");
  return <Screen title={texts.tabs.maps} info={info} />;
}

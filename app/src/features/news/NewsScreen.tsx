import { useTexts } from "../../texts";
import { Screen } from "../../ui/Screen";

export function NewsScreen() {
  const texts = useTexts();
  return <Screen title={texts.tabs.news} />;
}

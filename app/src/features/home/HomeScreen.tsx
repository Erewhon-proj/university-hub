import { useTexts } from "../../texts";
import { ProfileButton } from "../../ui/ProfileButton";
import { Screen } from "../../ui/Screen";

export function HomeScreen() {
  const texts = useTexts();
  return <Screen title={texts.tabs.home} action={<ProfileButton />} />;
}

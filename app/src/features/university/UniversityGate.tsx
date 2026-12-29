import { useState, type ReactNode } from "react";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { ErrorBox } from "../../ui/ErrorBox";
import { LoadingText } from "../../ui/LoadingText";
import { SheetButton } from "../../ui/Sheet";
import { startState, type ChoiceDraft } from "../../university/draft";
import { useUniversity } from "../../university/UniversityContext";
import { BackendAddressForm } from "../profile/BackendAddressForm";
import { ChoiceSteps } from "./ChoiceSteps";
import { FirstLaunchScreen } from "./FirstLaunchScreen";

/**
 * Shows the app only when the choice of where the student studies is complete, whatever address
 * was opened. Before that, it shows the first launch from the step that is missing.
 */
export function UniversityGate({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const { university, connection } = useUniversity();
  const [choosesAgain, setChoosesAgain] = useState(false);
  const start = startState(settings, university, connection);

  switch (start.step) {
    case "complete":
      return children;
    case "loading":
      return (
        <FirstLaunchScreen>
          <LoadingText />
        </FirstLaunchScreen>
      );
    case "unreachable":
      return choosesAgain ? (
        <Choice start={{ step: "university" }} />
      ) : (
        <NoData onChange={() => setChoosesAgain(true)} />
      );
    default:
      return <Choice key={start.step} start={start} />;
  }
}

function Choice({ start }: { start: ChoiceDraft }) {
  return (
    <FirstLaunchScreen>
      <ChoiceSteps start={start} errorHelp={<BackendAddressForm />} />
    </FirstLaunchScreen>
  );
}

/**
 * A university is chosen, but its data is not on the device and cannot be loaded. The university
 * may also be gone from the backend, so the user can choose another one.
 */
function NoData({ onChange }: { onChange: () => void }) {
  const texts = useTexts();
  const { refresh } = useUniversity();
  return (
    <FirstLaunchScreen>
      <ErrorBox onRetry={() => void refresh()} />
      <BackendAddressForm />
      <SheetButton label={texts.university.changePart.university} onPress={onChange} />
    </FirstLaunchScreen>
  );
}

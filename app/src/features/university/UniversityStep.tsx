import { useEffect, useEffectEvent, useState, type ReactNode } from "react";

import {
  loadUniversities,
  loadUniversity,
  type University,
  type UniversitySummary,
} from "../../lib/api/universities";
import { useSettings } from "../../settings/SettingsContext";
import { ErrorBox } from "../../ui/ErrorBox";
import { LoadingText } from "../../ui/LoadingText";
import { localizedText } from "../../university/localizedText";
import { ChoiceList } from "./ChoiceList";

type UniversityStepProps = {
  /** The address of the backend. Give it as the `key` too, so a new address starts again. */
  address: string;
  /** Shown under the error, for example the field of the backend address. */
  errorHelp?: ReactNode;
  /** Called with the whole data of the chosen university. */
  onChosen: (university: University) => void;
};

type StepState =
  | { status: "loadingList" }
  | { status: "list"; universities: UniversitySummary[] }
  | { status: "loadingChosen"; universityId: string }
  | { status: "failed" };

/** The first step of the choice: loads the universities, then the data of the chosen one. */
export function UniversityStep({ address, errorHelp, onChosen }: UniversityStepProps) {
  const { language } = useSettings();
  const [state, setState] = useState<StepState>({ status: "loadingList" });
  const finish = useEffectEvent(onChosen);

  useEffect(() => {
    if (state.status === "loadingList") {
      void loadUniversities(address).then((result) => {
        setState(
          result.source === "error"
            ? { status: "failed" }
            : { status: "list", universities: result.data },
        );
      });
    }
    if (state.status === "loadingChosen") {
      void loadUniversity(address, state.universityId).then((result) => {
        if (result.source === "error") {
          setState({ status: "failed" });
        } else {
          finish(result.data);
        }
      });
    }
  }, [address, state]);

  if (state.status === "failed") {
    return (
      <>
        <ErrorBox onRetry={() => setState({ status: "loadingList" })} />
        {errorHelp}
      </>
    );
  }
  if (state.status !== "list") {
    return <LoadingText />;
  }
  return (
    <ChoiceList
      items={state.universities.map(({ id, name, city, shortName, language: mainLanguage }) => ({
        id,
        name: localizedText(name, language, mainLanguage),
        detail: `${city}, ${shortName}`,
        onChoose: () => setState({ status: "loadingChosen", universityId: id }),
      }))}
    />
  );
}

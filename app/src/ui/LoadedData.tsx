import type { ReactNode } from "react";

import type { DataResult } from "../lib/api/dataSource";
import { DemoLabel } from "./DemoLabel";
import { ErrorBox } from "./ErrorBox";
import { LoadingText } from "./LoadingText";

type LoadedDataProps<T> = {
  result: DataResult<T> | "loading";
  onRetry: () => void;
  /** Draws the data, from the backend, from the copy on the device or from the sample data. */
  children: (data: T) => ReactNode;
};

/**
 * Shows a load: the loading text, the error with its retry, or the data. Sample data comes with
 * the "demo" label, so it is never taken for real data. A copy kept on the device is drawn as it
 * is: the icon of the unreachable backend, at the top of every screen, says that it is saved.
 */
export function LoadedData<T>({ result, onRetry, children }: LoadedDataProps<T>) {
  if (result === "loading") {
    return <LoadingText />;
  }
  if (result.source === "error") {
    return <ErrorBox onRetry={onRetry} />;
  }
  return (
    <>
      {result.source === "demo" && <DemoLabel />}
      {children(result.data)}
    </>
  );
}

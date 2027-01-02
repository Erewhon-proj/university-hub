import { act } from "@testing-library/react-native";

import { SHEET_CLOSE_DURATION } from "../ui/Sheet";

/**
 * Runs the closing of a sheet to its end, under fake timers: a closed sheet stays on the page
 * while its panel goes down, and covers what is under it until then.
 */
export async function letSheetClose(): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(SHEET_CLOSE_DURATION);
  });
}

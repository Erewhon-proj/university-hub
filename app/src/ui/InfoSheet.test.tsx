import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import {
  BackHandler,
  Dimensions,
  PanResponder,
  Platform,
  Text,
  type GestureResponderEvent,
  type PanResponderCallbacks,
  type PanResponderGestureState,
} from "react-native";

import { withSafeArea } from "../testing/withSafeArea";
import { InfoButton, InfoSheet } from "./InfoSheet";

/** A page with the "i" button and its sheet. */
function Page({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <InfoButton onPress={() => setOpen(true)} />
      <InfoSheet
        visible={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        summary={<Text>Summary</Text>}
        details={<Text>Details</Text>}
      />
    </>
  );
}

/** Lets the animations of the sheet run to their end. */
async function settle() {
  await act(async () => {
    jest.advanceTimersByTime(2000);
  });
}

async function openSheet() {
  await render(withSafeArea(<Page />));
  await fireEvent.press(screen.getByRole("button", { name: "Informazioni" }));
  await settle();
}

/**
 * The callbacks of the last drag handle made, to drag it by `share` of the window and let it go at
 * `velocity`. `during` runs while the finger still holds it.
 */
function spyOnDrags(): (share: number, velocity?: number, during?: () => void) => Promise<void> {
  const create = jest.spyOn(PanResponder, "create");
  return async (share, velocity = 0, during = () => {}) => {
    const callbacks = create.mock.calls.at(-1)?.[0] as PanResponderCallbacks;
    const event = {} as GestureResponderEvent;
    const gesture = {
      dy: share * Dimensions.get("window").height,
      vy: velocity,
    } as PanResponderGestureState;
    await act(async () => {
      callbacks.onStartShouldSetPanResponder?.(event, gesture);
      callbacks.onPanResponderGrant?.(event, gesture);
      callbacks.onPanResponderMove?.(event, gesture);
    });
    during();
    await act(async () => {
      callbacks.onPanResponderRelease?.(event, gesture);
    });
  };
}

/** Lets the sheet roll up, and checks that it left the page. */
async function expectClosed() {
  await settle();
  expect(screen.queryByText("Summary")).toBeNull();
}

describe("InfoSheet", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("opens at a quarter with the summary and Show more", async () => {
    // act
    await openSheet();

    // assert
    expect(screen.getByText("Summary")).toBeTruthy();
    expect(screen.queryByText("Details")).toBeNull();
  });

  it("shows the details with Show more", async () => {
    // arrange
    await openSheet();

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Mostra di più" }));

    // assert
    expect(screen.getByText("Details")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mostra di più" })).toBeTruthy();
  });

  it.each([
    ["a drag down to half", 0.25, 0],
    ["a fling down", 0.05, 1],
    ["a drag down to three quarters", 0.5, 0],
  ])("shows the details after %s", async (_case, share, velocity) => {
    // arrange
    const drag = spyOnDrags();
    await openSheet();

    // act
    await drag(share, velocity);

    // assert
    expect(screen.getByText("Details")).toBeTruthy();
  });

  it("shows the details while it is dragged", async () => {
    // arrange
    const drag = spyOnDrags();
    await openSheet();

    // act
    let shownDuringDrag = false;
    await drag(0.05, 0, () => {
      shownDuringDrag = screen.queryByText("Details") !== null;
    });

    // assert
    expect(shownDuringDrag).toBe(true);
    expect(screen.queryByText("Details")).toBeNull();
  });

  it.each([
    ["a drag up", -0.2, 0],
    ["a fling up", -0.02, -1],
  ])("closes with %s", async (_case, share, velocity) => {
    // arrange
    const drag = spyOnDrags();
    await openSheet();

    // act
    await drag(share, velocity);

    // assert
    await expectClosed();
  });

  it("stays at a quarter after a short drag", async () => {
    // arrange
    const drag = spyOnDrags();
    await openSheet();

    // act
    await drag(0.05);

    // assert
    expect(screen.getByText("Summary")).toBeTruthy();
    expect(screen.queryByText("Details")).toBeNull();
  });

  it("goes back to its stop when the drag is taken away", async () => {
    // arrange
    const create = jest.spyOn(PanResponder, "create");
    await openSheet();
    const callbacks = create.mock.calls.at(-1)?.[0] as PanResponderCallbacks;
    const event = {} as GestureResponderEvent;
    const gesture = { dy: 0, vy: 0 } as PanResponderGestureState;

    // act
    await act(async () => {
      callbacks.onPanResponderGrant?.(event, gesture);
      callbacks.onPanResponderTerminate?.(event, gesture);
    });

    // assert
    expect(screen.getByText("Summary")).toBeTruthy();
    expect(screen.queryByText("Details")).toBeNull();
  });

  it("stops offering more at three quarters", async () => {
    // arrange
    await openSheet();
    await fireEvent.press(screen.getByRole("button", { name: "Mostra di più" }));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Mostra di più" }));

    // assert
    expect(screen.getByText("Details")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Mostra di più" })).toBeNull();
  });

  it.each([
    ["the close button", 1],
    ["a tap outside", 0],
  ])("closes with %s", async (_case, index) => {
    // arrange
    await openSheet();

    // act
    await fireEvent.press(screen.getAllByLabelText("Chiudi le informazioni")[index]);

    // assert
    await expectClosed();
  });

  it("opens at a quarter again after it was closed at half", async () => {
    // arrange
    await openSheet();
    await fireEvent.press(screen.getByRole("button", { name: "Mostra di più" }));
    await fireEvent.press(screen.getByRole("button", { name: "Chiudi le informazioni" }));
    await settle();

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Informazioni" }));

    // assert
    expect(screen.queryByText("Details")).toBeNull();
  });

  it("closes with the back gesture of Android", async () => {
    // arrange
    jest.replaceProperty(Platform, "OS", "android");
    const listen = jest.spyOn(BackHandler, "addEventListener");
    await openSheet();
    const goBack = listen.mock.calls.at(-1)?.[1];

    // act
    let handled: boolean | null | undefined;
    await act(async () => {
      handled = goBack?.({ type: "hardwareBackPress", timeStamp: 0 });
    });

    // assert
    expect(handled).toBe(true);
    await expectClosed();
  });
});

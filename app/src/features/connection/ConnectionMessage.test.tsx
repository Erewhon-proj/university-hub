import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { BackHandler, Platform } from "react-native";

import {
  answering,
  failingNetwork,
  neverAnswering,
  type FakeFetch,
} from "../../testing/fakeBackend";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { withSafeArea } from "../../testing/withSafeArea";
import { withUniversity } from "../../testing/withUniversity";
import { Screen } from "../../ui/Screen";
import { ConnectionMessage } from "./ConnectionMessage";

const title = "Backend non raggiungibile";

/** A page of the app with the message over it, as the root layout does. */
async function renderPage(fetchFunction: FakeFetch) {
  const page = (
    <ConnectionMessage>
      <Screen title="News" />
    </ConnectionMessage>
  );
  await render(withSafeArea(withUniversity(page, { fetchFunction })));
}

/**
 * What Android is told about the page behind the message. The property itself is read, because the
 * test library counts the page as hidden anyway: it knows `aria-modal`, which Android ignores.
 */
function pageAccessibility(): unknown {
  let element: ReturnType<typeof screen.getByRole> | null = screen.getByRole("header", {
    name: "News",
    includeHiddenElements: true,
  });
  while (element !== null && element.props.importantForAccessibility === undefined) {
    element = element.parent;
  }
  return element?.props.importantForAccessibility;
}

async function press(name: string) {
  await fireEvent.press(await screen.findByRole("button", { name }));
}

describe("ConnectionMessage and ConnectionBadge", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("OK closes the message, and the icon stays and opens it again", async () => {
    // arrange
    await renderPage(failingNetwork());
    await screen.findByRole("heading", { name: title });

    // act
    await press("OK");
    const headingAfterOk = screen.queryByRole("heading", { name: title });
    await press(title);

    // assert
    expect(headingAfterOk).toBeNull();
    expect(screen.getByRole("heading", { name: title })).toBeTruthy();
  });

  it("a retry that works closes the message and removes the icon", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await renderPage(fetchFunction);
    await screen.findByRole("heading", { name: title });
    fetchFunction.mockImplementation(answering(sampleUniversity));

    // act
    await press("Riprova");

    // assert
    expect(screen.queryByRole("heading", { name: title })).toBeNull();
    expect(screen.queryByRole("button", { name: title })).toBeNull();
  });

  it("a retry cannot be pressed twice while it waits", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await renderPage(fetchFunction);
    await screen.findByRole("heading", { name: title });
    fetchFunction.mockImplementation(neverAnswering());
    await press("Riprova");

    // act
    await press("Caricamento…");

    // assert
    expect(fetchFunction).toHaveBeenCalledTimes(2);
  });

  it("hides the page from the screen readers of Android only while the message is open", async () => {
    // arrange
    await renderPage(failingNetwork());
    await screen.findByRole("heading", { name: title });
    const whileOpen = pageAccessibility();

    // act
    await press("OK");

    // assert
    expect(whileOpen).toBe("no-hide-descendants");
    expect(pageAccessibility()).toBe("auto");
  });

  it("the back gesture of Android closes the message instead of the page", async () => {
    // arrange
    jest.replaceProperty(Platform, "OS", "android");
    const listen = jest.spyOn(BackHandler, "addEventListener");
    await renderPage(failingNetwork());
    await screen.findByRole("heading", { name: title });
    const goBack = listen.mock.calls[0][1];

    // act
    let handled: boolean | null | undefined;
    await act(async () => {
      handled = goBack({ type: "hardwareBackPress", timeStamp: 0 });
    });

    // assert
    expect(handled).toBe(true);
    expect(screen.queryByRole("heading", { name: title })).toBeNull();
  });

  it("shows no icon while the backend answers", async () => {
    // act
    await renderPage(answering(sampleUniversity));

    // assert
    expect(await screen.findByRole("header", { name: "News" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: title })).toBeNull();
  });
});

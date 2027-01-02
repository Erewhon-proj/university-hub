import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { BackHandler, Platform } from "react-native";

import type { University } from "../../lib/api/universities";
import { savedDataKey } from "../../lib/storage/savedDataStorage";
import {
  answering,
  answeringPaths,
  failingNetwork,
  neverAnswering,
  type FakeFetch,
} from "../../testing/fakeBackend";
import { fakeStore } from "../../testing/fakeStore";
import { makeService } from "../../testing/sampleCatalogue";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { withCatalogue } from "../../testing/withCatalogue";
import { withSafeArea } from "../../testing/withSafeArea";
import { withUniversity } from "../../testing/withUniversity";
import { Screen } from "../../ui/Screen";
import { savedAtText } from "../services/savedCopy";
import { ConnectionMessage } from "./ConnectionMessage";
import { letSheetClose } from "../../testing/sheet";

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
    await letSheetClose();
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
    await letSheetClose();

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
    await letSheetClose();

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

  describe("with the services of the department saved on the phone", () => {
    const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };
    const SAVED_AT = "2026-12-29T08:00:00.000Z";

    /** The university answers from its copy, while the backend of the catalogue fails. */
    async function renderWithSavedServices(fetchFunction: FakeFetch) {
      const store = fakeStore({
        [savedDataKey("services", withBackend.id, "science")]: JSON.stringify({
          savedAt: SAVED_AT,
          data: [makeService()],
        }),
      });
      const page = (
        <ConnectionMessage>
          <Screen title="News" />
        </ConnectionMessage>
      );
      await render(withSafeArea(withCatalogue(page, { copy: withBackend, store, fetchFunction })));
    }

    it("shows the icon, and the message says when they were saved", async () => {
      // arrange
      await renderWithSavedServices(failingNetwork());

      // act
      await press(title);

      // assert
      expect(
        screen.getByText(`Servizi e canali salvati il ${savedAtText(SAVED_AT)}.`),
      ).toBeTruthy();
    });

    it("a retry asks the catalogue again, and its answer removes the icon", async () => {
      // arrange
      const fetchFunction = failingNetwork();
      await renderWithSavedServices(fetchFunction);
      await press(title);
      fetchFunction.mockImplementation(
        answeringPaths({
          "/v1/departments/science/services": [makeService()],
          "/v1/departments/science/channels": [],
        }),
      );

      // act
      await press("Riprova");

      // assert: the message stays over the page, which hides it, until the university answers.
      await waitFor(() =>
        expect(
          screen.queryByRole("button", { name: title, includeHiddenElements: true }),
        ).toBeNull(),
      );
    });
  });
});

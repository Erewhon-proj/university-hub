import { fireEvent, render, screen } from "@testing-library/react-native";

import type { SubjectLists } from "../../subjects/chosenSubjects";
import { gravity, mechanics } from "../../testing/sampleSubjects";
import { withSafeArea } from "../../testing/withSafeArea";
import { SAMPLE_KEY, withSubjects } from "../../testing/withSubjects";
import { BookletScreen } from "./BookletScreen";

const twoSubjects: SubjectLists = {
  [SAMPLE_KEY]: [mechanics, gravity].map((subject) => ({ ...subject, id: subject.code })),
};

describe("BookletScreen", () => {
  // The time limit of the request for the university must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("says that there are no subjects and offers to add them", async () => {
    // act
    await render(withSafeArea(withSubjects(<BookletScreen />)));

    // assert
    expect(screen.getByText("Non hai ancora aggiunto materie.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Aggiungi materie" })).toBeTruthy();
  });

  it("shows each subject with its credits and removes only the pressed one", async () => {
    // arrange
    await render(withSafeArea(withSubjects(<BookletScreen />, { lists: twoSubjects })));
    const creditsBefore = screen.getAllByText(/CFU$/).map((credits) => credits.props.children);

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Rimuovi Meccanica celeste" }));

    // assert
    expect(creditsBefore).toEqual(["9 CFU", "6 CFU"]);
    expect(screen.queryByText("Meccanica celeste")).toBeNull();
    expect(screen.getByText("Gravità e orbite")).toBeTruthy();
  });
});

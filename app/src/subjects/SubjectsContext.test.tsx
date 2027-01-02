import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

import { SUBJECTS_KEY } from "../lib/storage/subjectStorage";
import { fakeStore, type FakeStore } from "../testing/fakeStore";
import { gravity, mechanics, telescopes } from "../testing/sampleSubjects";
import { artsDepartment, sampleCourse, scienceDepartment } from "../testing/sampleUniversity";
import { withUniversity } from "../testing/withUniversity";
import { useUniversity } from "../university/UniversityContext";
import type { ManualSubject, SubjectLists } from "./chosenSubjects";
import { SubjectsProvider, useSubjects } from "./SubjectsContext";

const history: ManualSubject = {
  name: "Storia della scienza",
  credits: 6,
  years: [],
  semester: null,
};

const scienceKey = "example/science/l-01";
const artsKey = "example/arts/";
const withMechanics: SubjectLists = {
  [scienceKey]: [{ ...mechanics, id: mechanics.code, origin: null, result: null }],
};

/** Shows the ids of the chosen subjects and has a button for each function. */
function Probe() {
  const { subjects, add, addAll, addManual, remove, setResult } = useSubjects();
  const { changeCourse } = useUniversity();
  const buttons = {
    "add gravity": () => add(gravity, null),
    "add all": () => addAll([gravity, mechanics, telescopes]),
    "add history": () => addManual(history),
    "remove mechanics": () => remove(mechanics.code),
    "record 27 in mechanics": () => setResult(mechanics.code, 27),
    "go to arts": () => changeCourse(artsDepartment.id, null),
    "go to science": () => changeCourse(scienceDepartment.id, sampleCourse.id),
  };
  return (
    <>
      <Text>{`chosen: ${subjects.map(({ id }) => id).join(" ") || "none"}`}</Text>
      {Object.entries(buttons).map(([name, onPress]) => (
        <Pressable key={name} role="button" aria-label={name} onPress={onPress} />
      ))}
    </>
  );
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

function storedLists(store: FakeStore): unknown {
  return JSON.parse(store.saved.get(SUBJECTS_KEY) ?? "null");
}

type Options = NonNullable<Parameters<typeof withUniversity>[1]>;

async function renderProbe(store: FakeStore, initial: SubjectLists = {}, options: Options = {}) {
  await render(
    withUniversity(
      <SubjectsProvider initial={initial} store={store}>
        <Probe />
      </SubjectsProvider>,
      options,
    ),
  );
}

describe("SubjectsProvider", () => {
  // The time limit of the request for the university must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    { button: "add gravity", shown: "chosen: 1001 1002", stored: ["1001", "1002"] },
    { button: "add all", shown: "chosen: 1001 1002 1003", stored: ["1001", "1002", "1003"] },
    { button: "add history", shown: "chosen: 1001 manual-1", stored: ["1001", "manual-1"] },
    { button: "remove mechanics", shown: "chosen: none", stored: [] },
  ])("shows and stores the change of $button", async ({ button, shown, stored }) => {
    // arrange
    const store = fakeStore();
    await renderProbe(store, withMechanics);

    // act
    await press(button);

    // assert
    expect(screen.getByText(shown)).toBeTruthy();
    expect(storedLists(store)).toEqual({
      [scienceKey]: stored.map((id) => expect.objectContaining({ id })),
    });
  });

  it("shares and stores the result of a subject", async () => {
    // arrange
    const store = fakeStore();
    await renderProbe(store, withMechanics);

    // act
    await press("record 27 in mechanics");

    // assert
    expect(storedLists(store)).toEqual({
      [scienceKey]: [{ ...mechanics, id: mechanics.code, origin: null, result: 27 }],
    });
  });

  it("keeps a list for each course and finds the first one again", async () => {
    // arrange
    const store = fakeStore();
    await renderProbe(store, withMechanics);

    // act
    await press("go to arts");
    const shownInArts = screen.queryByText("chosen: none");
    await press("add history");
    await press("go to science");

    // assert
    expect(shownInArts).not.toBeNull();
    expect(screen.getByText("chosen: 1001")).toBeTruthy();
    expect(storedLists(store)).toEqual({
      ...withMechanics,
      [artsKey]: [{ ...history, id: "manual-1", code: null, origin: null, result: null }],
    });
  });

  it("ignores changes while no department is chosen", async () => {
    // arrange
    const store = fakeStore();
    await renderProbe(store, withMechanics, { settings: { departmentId: null } });

    // act
    await press("add gravity");

    // assert
    expect(screen.getByText("chosen: none")).toBeTruthy();
    expect(storedLists(store)).toBeNull();
  });

  it("keeps a change on screen when storing it fails", async () => {
    // arrange
    const store: FakeStore = {
      ...fakeStore(),
      setItem: () => Promise.reject(new Error("storage is full")),
    };
    await renderProbe(store);

    // act
    await press("add gravity");

    // assert
    expect(screen.getByText("chosen: 1002")).toBeTruthy();
  });
});

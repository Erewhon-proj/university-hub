import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

import type { University } from "../lib/api/universities";
import { SETTINGS_KEY } from "../lib/storage/settingsStorage";
import { UNIVERSITY_KEY } from "../lib/storage/universityStorage";
import { useSettings } from "../settings/SettingsContext";
import { answering, failingNetwork, neverAnswering } from "../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../testing/fakeStore";
import { artsDepartment, sampleUniversity } from "../testing/sampleUniversity";
import { withUniversity } from "../testing/withUniversity";
import { useUniversity } from "./UniversityContext";

const renamed: University = { ...sampleUniversity, shortName: "NEW" };
const other: University = { ...sampleUniversity, id: "other", shortName: "OTHER" };

/** Shows the state on one line and has a button for each function. */
function Probe() {
  const { university, department, course, connection, messageOpen, ...actions } = useUniversity();
  const { updateSettings } = useSettings();
  const choice = [university?.shortName, department?.shortName, course?.id];
  const message = messageOpen ? "message" : "no message";
  const buttons = {
    open: actions.openMessage,
    close: actions.closeMessage,
    refresh: () => void actions.refresh(),
    "choose arts": () => actions.changeCourse(artsDepartment.id, null),
    "choose again": () => actions.choose(renamed, "science", "l-01"),
    "choose other": () => actions.choose(other, "science", "l-01"),
    "change address": () => updateSettings({ backendAddress: "http://new.test" }),
  };
  return (
    <>
      <Text>{[...choice.map((part) => part ?? "-"), connection, message].join(" ")}</Text>
      {Object.entries(buttons).map(([name, onPress]) => (
        <Pressable key={name} role="button" aria-label={name} onPress={onPress} />
      ))}
    </>
  );
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

describe("UniversityProvider", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the copy at once, while the backend has not answered", async () => {
    // act
    await render(withUniversity(<Probe />));

    // assert
    expect(screen.getByText("UNIES DS l-01 unknown no message")).toBeTruthy();
  });

  it("replaces and stores the copy when the backend answers", async () => {
    // arrange
    const store = fakeStore();

    // act
    await render(withUniversity(<Probe />, { store, fetchFunction: answering(renamed) }));

    // assert
    expect(await screen.findByText("NEW DS l-01 reached no message")).toBeTruthy();
    expect(JSON.parse(store.saved.get(UNIVERSITY_KEY) ?? "null")).toEqual(renamed);
  });

  it("keeps the copy and opens the message once when the backend fails", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await render(withUniversity(<Probe />, { fetchFunction }));
    await screen.findByText("UNIES DS l-01 unreachable message");

    // act
    await press("close");
    await press("refresh");

    // assert
    await waitFor(() => expect(fetchFunction).toHaveBeenCalledTimes(2));
    expect(screen.getByText("UNIES DS l-01 unreachable no message")).toBeTruthy();
  });

  it("opens the message again when the user asks", async () => {
    // arrange
    await render(withUniversity(<Probe />, { fetchFunction: failingNetwork() }));
    await screen.findByText("UNIES DS l-01 unreachable message");
    await press("close");

    // act
    await press("open");

    // assert
    expect(screen.getByText("UNIES DS l-01 unreachable message")).toBeTruthy();
  });

  it("opens no message when the backend fails and there is no copy", async () => {
    // act
    await render(withUniversity(<Probe />, { copy: null, fetchFunction: failingNetwork() }));

    // assert
    expect(await screen.findByText("- - - unreachable no message")).toBeTruthy();
  });

  it("does not use a copy of another university", async () => {
    // act
    await render(withUniversity(<Probe />, { copy: other }));

    // assert
    expect(screen.getByText("- - - unknown no message")).toBeTruthy();
  });

  it("asks nothing while no university is chosen", async () => {
    // arrange
    const fetchFunction = answering(sampleUniversity);

    // act
    await render(
      withUniversity(<Probe />, { copy: null, settings: { universityId: null }, fetchFunction }),
    );

    // assert
    expect(screen.getByText("- - - unknown no message")).toBeTruthy();
    expect(fetchFunction).not.toHaveBeenCalled();
  });

  it("stores a new university and its data", async () => {
    // arrange
    const store = fakeStore();
    await render(withUniversity(<Probe />, { store }));

    // act
    await press("choose other");

    // assert
    expect(screen.getByText("OTHER DS l-01 reached no message")).toBeTruthy();
    expect(JSON.parse(store.saved.get(SETTINGS_KEY) ?? "{}")).toMatchObject({
      universityId: "other",
      departmentId: "science",
      degreeCourseId: "l-01",
    });
    expect(JSON.parse(store.saved.get(UNIVERSITY_KEY) ?? "null")).toEqual(other);
  });

  it("stores a change of department and leaves the data as it is", async () => {
    // arrange
    const store = fakeStore();
    await render(withUniversity(<Probe />, { store }));

    // act
    await press("choose arts");

    // assert
    expect(screen.getByText("UNIES DL - unknown no message")).toBeTruthy();
    expect(JSON.parse(store.saved.get(SETTINGS_KEY) ?? "{}")).toMatchObject({
      universityId: "example",
      departmentId: "arts",
      degreeCourseId: null,
    });
    expect(store.saved.has(UNIVERSITY_KEY)).toBe(false);
  });

  it("counts the backend as reached when the same university is chosen again", async () => {
    // arrange
    await render(withUniversity(<Probe />, { fetchFunction: failingNetwork() }));
    await screen.findByText("UNIES DS l-01 unreachable message");

    // act
    await press("choose again");

    // assert
    expect(screen.getByText("NEW DS l-01 reached no message")).toBeTruthy();
  });

  it("drops the answer for a university that is no longer chosen", async () => {
    // arrange
    let answerFirst: (response: Response) => void = () => {};
    const fetchFunction = neverAnswering().mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        answerFirst = resolve;
      }),
    );
    const store = fakeStore();
    await render(withUniversity(<Probe />, { store, fetchFunction }));
    await press("choose other");

    // act
    const lateAnswer = Response.json(renamed);
    const read = jest.spyOn(lateAnswer, "text");
    answerFirst(lateAnswer);
    await waitFor(() => expect(read).toHaveBeenCalled());

    // assert
    expect(screen.getByText("OTHER DS l-01 reached no message")).toBeTruthy();
    expect(JSON.parse(store.saved.get(UNIVERSITY_KEY) ?? "null")).toEqual(other);
  });

  it("asks the new address when the user changes it", async () => {
    // arrange
    const fetchFunction = neverAnswering();
    await render(withUniversity(<Probe />, { fetchFunction }));

    // act
    await press("change address");

    // assert
    expect(fetchFunction).toHaveBeenCalledTimes(2);
    expect(fetchFunction.mock.calls[1][0].url).toBe("http://new.test/v1/universities/example");
  });

  it("keeps a choice on screen when storing it fails", async () => {
    // arrange
    const store: FakeStore = {
      ...fakeStore(),
      setItem: () => Promise.reject(new Error("storage is full")),
    };
    await render(withUniversity(<Probe />, { store }));

    // act
    await press("choose arts");

    // assert
    expect(screen.getByText("UNIES DL - unknown no message")).toBeTruthy();
  });
});

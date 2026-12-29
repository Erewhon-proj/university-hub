import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import type { FetchFunction } from "../../lib/api/dataSource";
import type { University } from "../../lib/api/universities";
import { SETTINGS_KEY } from "../../lib/storage/settingsStorage";
import type { Settings } from "../../settings/settings";
import {
  answeringPaths,
  failingNetwork,
  neverAnswering,
  replaceGlobalFetch,
} from "../../testing/fakeBackend";
import { fakeStore } from "../../testing/fakeStore";
import { sampleCourse, sampleUniversity, scienceDepartment } from "../../testing/sampleUniversity";
import { withSafeArea } from "../../testing/withSafeArea";
import { withUniversity } from "../../testing/withUniversity";
import { UniversityGate } from "./UniversityGate";

const noChoice: Partial<Settings> = {
  universityId: null,
  departmentId: null,
  degreeCourseId: null,
};

/** A backend that knows only the sample university. */
function sampleBackend() {
  return answeringPaths({
    "/v1/universities": [sampleUniversity],
    "/v1/universities/example": sampleUniversity,
  });
}

type GateOptions = {
  fetchFunction: ReturnType<typeof neverAnswering>;
  copy?: University | null;
  settings?: Partial<Settings>;
};

/** Shows the gate around a page that says "the app", and gives the store it writes to. */
async function renderGate({ fetchFunction, copy = null, settings = noChoice }: GateOptions) {
  replaceGlobalFetch(fetchFunction);
  const store = fakeStore();
  const gate = (
    <UniversityGate>
      <Text>the app</Text>
    </UniversityGate>
  );
  const options = { copy, settings, store, fetchFunction: fetchFunction as FetchFunction };
  await render(withSafeArea(withUniversity(gate, options)));
  return store;
}

async function press(name: string) {
  await fireEvent.press(await screen.findByRole("button", { name }));
}

describe("UniversityGate", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("asks university, department and course, then shows the app and stores the choice", async () => {
    // arrange
    const store = await renderGate({ fetchFunction: sampleBackend() });
    expect(screen.queryByText("the app")).toBeNull();

    // act
    await press("Università di Esempio, Esempio, UNIES");
    await press("Dipartimento di Scienze, DS");
    await press("Astronomia, triennale, L-01");

    // assert
    expect(await screen.findByText("the app")).toBeTruthy();
    expect(JSON.parse(store.saved.get(SETTINGS_KEY) ?? "{}")).toMatchObject({
      universityId: "example",
      departmentId: "science",
      degreeCourseId: "l-01",
    });
  });

  it("does not ask for a course when the department has none", async () => {
    // arrange
    await renderGate({ fetchFunction: sampleBackend() });

    // act
    await press("Università di Esempio, Esempio, UNIES");
    await press("Dipartimento di Lettere, DL");

    // assert
    expect(await screen.findByText("the app")).toBeTruthy();
  });

  it("goes back one step at a time, up to the universities", async () => {
    // arrange
    const store = await renderGate({ fetchFunction: sampleBackend() });
    await press("Università di Esempio, Esempio, UNIES");
    await press("Dipartimento di Scienze, DS");

    // act
    await press("Indietro");
    await press("Indietro");

    // assert
    expect(await screen.findByRole("heading", { name: "Ateneo" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Indietro" })).toBeNull();
    expect(store.saved.size).toBe(0);
  });

  it("offers the address of the backend when the universities cannot be loaded", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await renderGate({ fetchFunction });
    const field = await screen.findByLabelText("Indirizzo del backend");
    fetchFunction.mockImplementation(sampleBackend());

    // act
    await fireEvent.changeText(field, "192.168.1.5:8000");
    await press("Salva");

    // assert
    const university = { name: "Università di Esempio, Esempio, UNIES" };
    expect(await screen.findByRole("button", university)).toBeTruthy();
    expect(fetchFunction.mock.lastCall?.[0].url).toBe("http://192.168.1.5:8000/v1/universities");
  });

  it("starts again from the list when the chosen university cannot be loaded", async () => {
    // arrange
    await renderGate({ fetchFunction: answeringPaths({ "/v1/universities": [sampleUniversity] }) });
    await press("Università di Esempio, Esempio, UNIES");

    // act
    await press("Riprova");

    // assert
    const university = { name: "Università di Esempio, Esempio, UNIES" };
    expect(await screen.findByRole("button", university)).toBeTruthy();
  });

  it("asks only for the course when the chosen one no longer exists", async () => {
    // arrange
    const store = await renderGate({
      fetchFunction: neverAnswering(),
      copy: sampleUniversity,
      settings: { degreeCourseId: "l-99" },
    });

    // act
    await press("Astronomia, triennale, L-01");

    // assert
    expect(await screen.findByText("the app")).toBeTruthy();
    expect(JSON.parse(store.saved.get(SETTINGS_KEY) ?? "{}")).toMatchObject({
      universityId: "example",
      departmentId: "science",
      degreeCourseId: "l-01",
    });
  });

  it("waits for the data of a chosen university with no copy", async () => {
    // act
    await renderGate({ fetchFunction: neverAnswering(), settings: {} });

    // assert
    expect(screen.getByText("Caricamento…")).toBeTruthy();
  });

  it("lets the user choose another university when the chosen one is gone and has no copy", async () => {
    // arrange
    const settings = { universityId: "closed" };
    await renderGate({ fetchFunction: sampleBackend(), settings });

    // act
    await press("Cambia ateneo");
    await press("Università di Esempio, Esempio, UNIES");
    await press("Dipartimento di Lettere, DL");

    // assert
    expect(await screen.findByText("the app")).toBeTruthy();
  });

  it("opens the app on a retry with no copy, without asking for the choice again", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await renderGate({ fetchFunction, settings: {} });
    await screen.findByRole("alert");
    fetchFunction.mockImplementation(sampleBackend());

    // act
    await press("Riprova");

    // assert
    expect(await screen.findByText("the app")).toBeTruthy();
  });

  it("says that it is loading after a retry with no copy", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await renderGate({ fetchFunction, settings: {} });
    await screen.findByRole("alert");
    fetchFunction.mockImplementation(neverAnswering());

    // act
    await press("Riprova");

    // assert
    expect(screen.getByText("Caricamento…")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("offers the courses of newer data that arrives while it asks", async () => {
    // arrange
    const course = { ...sampleCourse, id: "l-02" };
    const department = { ...scienceDepartment, degreeCourses: [course] };
    let answer: (response: Response) => void = () => {};
    const fetchFunction = neverAnswering().mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        answer = resolve;
      }),
    );
    const settings = { degreeCourseId: "l-99" };
    await renderGate({ fetchFunction, copy: sampleUniversity, settings });
    await screen.findByRole("button", { name: "Astronomia, triennale, L-01" });

    // act
    await act(async () =>
      answer(Response.json({ ...sampleUniversity, departments: [department] })),
    );
    await press("Astronomia, triennale, L-02");

    // assert
    expect(await screen.findByText("the app")).toBeTruthy();
  });

  it("changes the language from the first screen", async () => {
    // arrange
    await renderGate({ fetchFunction: neverAnswering() });

    // act
    await press("English");

    // assert
    expect(screen.getByRole("header", { name: "Where do you want to start?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Italiano" })).toBeTruthy();
  });
});

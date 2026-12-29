import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { SETTINGS_KEY } from "../../lib/storage/settingsStorage";
import { answeringPaths, neverAnswering, replaceGlobalFetch } from "../../testing/fakeBackend";
import { fakeStore } from "../../testing/fakeStore";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { withUniversity } from "../../testing/withUniversity";
import { UniversitySwitcher } from "./UniversitySwitcher";

const science = "Cambia ateneo o dipartimento, UNIES, Dipartimento di Scienze";
const arts = "Cambia ateneo o dipartimento, UNIES, Dipartimento di Lettere";

async function press(name: string) {
  await fireEvent.press(await screen.findByRole("button", { name }));
}

describe("UniversitySwitcher", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("opens the sheet with every part of the choice", async () => {
    // arrange
    await render(withUniversity(<UniversitySwitcher />));

    // act
    await press(science);

    // assert
    expect(screen.getByRole("heading", { name: "Dove studi" })).toBeTruthy();
    expect(screen.getByText("Università di Esempio")).toBeTruthy();
    expect(screen.getByText("Astronomia, triennale, L-01")).toBeTruthy();
  });

  it("uses the main language of the university for a name without a translation", async () => {
    // arrange
    const settings = { language: "en" as const, departmentId: "arts", degreeCourseId: null };

    // act
    await render(withUniversity(<UniversitySwitcher />, { settings }));

    // assert
    const name = "Change university or department, UNIES, Dipartimento di Lettere";
    expect(screen.getByRole("button", { name })).toBeTruthy();
  });

  it("changes the department without the backend, and shows no course when it has none", async () => {
    // arrange
    const store = fakeStore();
    await render(withUniversity(<UniversitySwitcher />, { store }));
    await press(science);

    // act
    await press("Cambia dipartimento");
    await press("Dipartimento di Lettere, DL");

    // assert
    expect(screen.queryByText("Corso di laurea")).toBeNull();
    expect(JSON.parse(store.saved.get(SETTINGS_KEY) ?? "{}")).toMatchObject({
      departmentId: "arts",
      degreeCourseId: null,
    });
    await press("Chiudi");
    expect(screen.getByRole("button", { name: arts })).toBeTruthy();
  });

  it("keeps newer data that arrives while the user is changing department", async () => {
    // arrange
    let answer: (response: Response) => void = () => {};
    const fetchFunction = neverAnswering().mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        answer = resolve;
      }),
    );
    await render(withUniversity(<UniversitySwitcher />, { fetchFunction }));
    await press(science);
    await press("Cambia dipartimento");

    // act
    await act(async () => answer(Response.json({ ...sampleUniversity, shortName: "NEW" })));
    await press("Dipartimento di Lettere, DL");
    await press("Chiudi");

    // assert
    const name = "Cambia ateneo o dipartimento, NEW, Dipartimento di Lettere";
    expect(screen.getByRole("button", { name })).toBeTruthy();
  });

  it("keeps the choice when the user leaves a change halfway", async () => {
    // arrange
    const store = fakeStore();
    await render(withUniversity(<UniversitySwitcher />, { store }));
    await press(science);
    await press("Cambia dipartimento");
    await press("Dipartimento di Scienze, DS");

    // act
    await press("Chiudi");

    // assert
    expect(screen.getByRole("button", { name: science })).toBeTruthy();
    expect(store.saved.size).toBe(0);
  });

  it.each([
    ["Cambia ateneo", "Ateneo"],
    ["Cambia corso di laurea", "Corso di laurea"],
  ])("%s starts from its own step, and back returns to the choice", async (button, heading) => {
    // arrange
    replaceGlobalFetch(neverAnswering());
    await render(withUniversity(<UniversitySwitcher />));
    await press(science);
    await press(button);
    expect(screen.getByRole("heading", { name: heading })).toBeTruthy();

    // act
    await press("Indietro");

    // assert
    expect(screen.getByRole("button", { name: button })).toBeTruthy();
  });

  it("ignores the data of a university when the sheet was closed before it arrived", async () => {
    // arrange
    let answer: (response: Response) => void = () => {};
    const chosenAnswer = new Promise<Response>((resolve) => {
      answer = resolve;
    });
    const fetchFunction = answeringPaths({ "/v1/universities": [sampleUniversity] });
    replaceGlobalFetch(fetchFunction);
    await render(withUniversity(<UniversitySwitcher />));
    await press(science);
    await press("Cambia ateneo");
    await screen.findByRole("button", { name: "Università di Esempio, Esempio, UNIES" });
    fetchFunction.mockReturnValueOnce(chosenAnswer);
    await press("Università di Esempio, Esempio, UNIES");
    await press("Chiudi");

    // act
    await act(async () => answer(Response.json(sampleUniversity)));
    await press(science);

    // assert
    expect(screen.getByRole("button", { name: "Cambia ateneo" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Dipartimento" })).toBeNull();
  });

  it("ignores the list of universities when the user went back before it arrived", async () => {
    // arrange
    let answer: (response: Response) => void = () => {};
    const fetchFunction = neverAnswering().mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        answer = resolve;
      }),
    );
    replaceGlobalFetch(fetchFunction);
    await render(withUniversity(<UniversitySwitcher />));
    await press(science);
    await press("Cambia ateneo");
    await press("Indietro");

    // act
    await act(async () => answer(Response.json([sampleUniversity])));

    // assert
    expect(screen.getByRole("button", { name: "Cambia ateneo" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /UNIES$/ })).toBeNull();
  });

  it("offers only the university when none is chosen", async () => {
    // arrange
    await render(<UniversitySwitcher />);

    // act
    await press("Cambia ateneo o dipartimento, Nessun ateneo scelto");

    // assert
    expect(screen.getByRole("button", { name: "Cambia ateneo" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cambia dipartimento" })).toBeNull();
  });
});

import { act, fireEvent, within } from "@testing-library/react-native";
import { router, Stack } from "expo-router";
import { renderRouter, screen } from "expo-router/testing-library";

import { examCopyKey } from "../../lib/storage/examStorage";
import { SUBJECTS_KEY } from "../../lib/storage/subjectStorage";
import type { ExamCalendar, ExamDate } from "../../lib/api/exams";
import type { Settings } from "../../settings/settings";
import type { ChosenSubject } from "../../subjects/chosenSubjects";
import {
  answering,
  answeringPaths,
  failingNetwork,
  neverAnswering,
  replaceGlobalFetch,
  type FakeFetch,
} from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { makeExamDate, sampleCalendar } from "../../testing/sampleExams";
import { gravity, mechanics } from "../../testing/sampleSubjects";
import { sampleOrigin } from "../../testing/sampleUniversity";
import { SAMPLE_KEY, withSubjects } from "../../testing/withSubjects";
import { BookletScreen } from "../booklet/BookletScreen";
import { ExamsScreen } from "./ExamsScreen";

// Noon on the clock of the device, so the day is the same in every time zone.
const NOW = new Date(2027, 0, 10, 12);

const ownPlace = { universityId: "example", courseId: "l-01" };
const OWN_EXAMS = "/v1/degree-courses/l-01/exams";
/** Another course of the same university, and its exams. */
const otherCourse = { ...sampleOrigin, course: { ...sampleOrigin.course, id: "lm-01" } };
const OTHER_EXAMS = "/v1/degree-courses/lm-01/exams";

const toTake = { origin: null, result: null };
const chosenMechanics: ChosenSubject = { ...mechanics, ...toTake, id: mechanics.code };
const chosenGravity: ChosenSubject = { ...gravity, ...toTake, id: gravity.code };
const gravityElsewhere: ChosenSubject = { ...chosenGravity, origin: otherCourse };
const byHand: ChosenSubject = { ...chosenMechanics, id: "manual-1", code: null, name: "Etica" };

const LOADING = "Caricamento delle date. La prima volta può servire circa un minuto.";
const OLD_COPY = "Date non aggiornate. Vedi quelle del 30/12/2026.";
const NO_DATA = "Impossibile caricare i dati. Controlla la connessione o l'indirizzo del backend.";

/** A calendar in which mechanics has only the given dates. */
function calendarWith(...dates: ExamDate[]): ExamCalendar {
  const { code, name, years } = mechanics;
  return { ...sampleCalendar, subjects: [{ code, name, years, dates }] };
}

function storeWithCopy(calendar: ExamCalendar = sampleCalendar): FakeStore {
  return fakeStore({ [examCopyKey(ownPlace)]: JSON.stringify(calendar) });
}

type Options = {
  store?: FakeStore;
  settings?: Partial<Settings>;
  initialUrl?: string;
};

/** Opens the page of the exams, with the booklet as the page before it. */
async function openExams(
  subjects: ChosenSubject[],
  fakeFetch: FakeFetch,
  { initialUrl = "/booklet/exams", ...options }: Options = {},
) {
  replaceGlobalFetch(fakeFetch);
  const Layout = () =>
    withSubjects(<Stack screenOptions={{ headerShown: false }} />, {
      lists: { [SAMPLE_KEY]: subjects },
      ...options,
    });
  const rendered = await renderRouter(
    { _layout: Layout, "booklet/index": BookletScreen, "booklet/exams": ExamsScreen },
    { initialUrl },
  );
  await settle();
  return rendered;
}

/** Lets the app handle what has already arrived, or what arrives in the given time. */
async function settle(milliseconds = 0) {
  await act(() => jest.advanceTimersByTimeAsync(milliseconds));
}

/** Presses a button and lets the app handle the answers that follow. */
async function press(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
  await settle();
}

/** Every text of each subject of the page, in order. */
function shownSubjects(): string[][] {
  // `getByRole` finds only what a screen reader stops at, and a list item is not one of those.
  const isSubject = ({ props }: { props: Record<string, unknown> }) => props.role === "listitem";
  return (
    screen.container
      .queryAll(isSubject)
      .map((item) => within(item).queryAllByText(/./))
      // The booklet behind the page is hidden, so its rows have no text to read.
      .filter((texts) => texts.length > 0)
      .map((texts) => texts.map(({ props }) => String(props.children)))
  );
}

/** The path of every request to the backend, in order. */
function askedPaths(fakeFetch: FakeFetch): string[] {
  return fakeFetch.mock.calls.map(([{ url }]) => new URL(url).pathname);
}

/** A backend that answers each path after its own time, in milliseconds. */
function answeringAfter(delays: Record<string, number>): FakeFetch {
  return jest.fn(async (request: Request) => {
    await new Promise((resolve) => setTimeout(resolve, delays[new URL(request.url).pathname]));
    request.signal.throwIfAborted();
    return Response.json(sampleCalendar);
  });
}

describe("ExamsScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("opens from the booklet and goes back to it", async () => {
    // arrange
    const { getPathname } = await openExams([chosenMechanics], answering(sampleCalendar), {
      initialUrl: "/booklet",
    });

    // act
    await press("Prossimi appelli");
    const opened = getPathname();
    const shown = shownSubjects();
    await press("Indietro");

    // assert
    expect(opened).toBe("/booklet/exams");
    expect(shown).toEqual([
      ["Meccanica celeste", "18/01/2027 · 09:00 · Aula 1", "08/02/2027 · 09:00 · Aula 1"],
    ]);
    expect(getPathname()).toBe("/booklet");
  });

  it("puts the nearest exam first and a subject written by hand last", async () => {
    // act
    await openExams([byHand, chosenGravity, chosenMechanics], answering(sampleCalendar));

    // assert
    expect(shownSubjects().map(([name]) => name)).toEqual([
      "Meccanica celeste",
      "Gravità e orbite",
      "Etica",
    ]);
    expect(screen.getByText("Materia aggiunta a mano, date non disponibili")).toBeTruthy();
  });

  it.each<{ name: string; dates: ExamDate[]; expected: string[] }>([
    {
      name: "a date without its time",
      dates: [makeExamDate({ startTime: null })],
      expected: ["18/01/2027 · Aula 1"],
    },
    {
      name: "a date without its place",
      dates: [makeExamDate({ place: null })],
      expected: ["18/01/2027 · 09:00"],
    },
    {
      name: "a special date with its label",
      dates: [makeExamDate({ session: "special" })],
      expected: ["18/01/2027 · 09:00 · Aula 1", "Straordinario o riservato"],
    },
    {
      name: "the teachers when their dates differ",
      dates: [
        makeExamDate({ teacher: "Ada Prova" }),
        makeExamDate({ teacher: "Ada Prova", day: "2027-02-01" }),
        makeExamDate({ teacher: "Bruno Esempio", day: "2027-02-01" }),
      ],
      expected: [
        "18/01/2027 · 09:00 · Aula 1",
        "Ada Prova",
        "01/02/2027 · 09:00 · Aula 1",
        "Ada Prova, Bruno Esempio",
      ],
    },
    {
      name: "that no date is scheduled",
      dates: [makeExamDate({ day: "2027-01-09" })],
      expected: ["Nessun appello in programma"],
    },
  ])("shows $name", async ({ dates, expected }) => {
    // act
    await openExams([chosenMechanics], answering(calendarWith(...dates)));

    // assert
    expect(shownSubjects()).toEqual([["Meccanica celeste", ...expected]]);
  });

  it.each<{ name: string; subjects: ChosenSubject[]; message: string }>([
    { name: "the booklet is empty", subjects: [], message: "Non hai ancora aggiunto materie." },
    {
      name: "every exam is taken",
      subjects: [{ ...chosenMechanics, result: 30 }],
      message: "Non hai altri esami da dare.",
    },
  ])("says so and asks for nothing when $name", async ({ subjects, message }) => {
    // arrange
    const fakeFetch = answering(sampleCalendar);

    // act
    await openExams(subjects, fakeFetch);

    // assert
    expect(screen.getByText(message)).toBeTruthy();
    expect(shownSubjects()).toEqual([]);
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it("shows a subject again when its grade is taken away", async () => {
    // arrange
    await openExams([{ ...chosenMechanics, result: 30 }], answering(sampleCalendar), {
      initialUrl: "/booklet",
    });
    await press("Prossimi appelli");
    const shownBefore = shownSubjects();
    await press("Indietro");

    // act
    await press("Meccanica celeste, 9 CFU, voto: 30");
    await press("Togli voto");
    await press("Prossimi appelli");

    // assert
    expect(shownBefore).toEqual([]);
    expect(shownSubjects().map(([name]) => name)).toEqual(["Meccanica celeste"]);
  });

  it("takes the dates of a subject from the course it comes from", async () => {
    // arrange
    const elsewhere = calendarWith(makeExamDate({ day: "2027-03-01" }));
    const fakeFetch = answeringPaths({ [OWN_EXAMS]: sampleCalendar, [OTHER_EXAMS]: elsewhere });

    // act
    await openExams([{ ...chosenMechanics, origin: otherCourse }], fakeFetch);

    // assert
    expect(shownSubjects()).toEqual([["Meccanica celeste", "01/03/2027 · 09:00 · Aula 1"]]);
    expect(askedPaths(fakeFetch)).toEqual([OTHER_EXAMS]);
  });

  it("shows the copy while the backend works, then the answer, which it stores", async () => {
    // arrange
    const store = storeWithCopy(calendarWith(makeExamDate({ day: "2027-01-20" })));

    // act
    await openExams([chosenMechanics], answeringAfter({ [OWN_EXAMS]: 5_000 }), { store });
    const shownBefore = shownSubjects();
    const loadingBefore = screen.queryByText(LOADING);
    await settle(5_000);

    // assert
    expect(shownBefore).toEqual([["Meccanica celeste", "20/01/2027 · 09:00 · Aula 1"]]);
    expect(loadingBefore).toBeNull();
    expect(shownSubjects()).toEqual([
      ["Meccanica celeste", "18/01/2027 · 09:00 · Aula 1", "08/02/2027 · 09:00 · Aula 1"],
    ]);
    expect(JSON.parse(store.saved.get(examCopyKey(ownPlace)) ?? "null")).toEqual(sampleCalendar);
  });

  it("says that the first time is slow, and asks for two courses one after the other", async () => {
    // arrange
    const fakeFetch = answeringAfter({ [OWN_EXAMS]: 45_000, [OTHER_EXAMS]: 45_000 });

    // act
    await openExams([chosenMechanics, gravityElsewhere], fakeFetch);
    const loadingBefore = screen.queryByText(LOADING);
    const askedBefore = askedPaths(fakeFetch);
    await settle(45_000);
    const halfway = shownSubjects().map(([, first]) => first);
    await settle(45_000);

    // assert
    expect(loadingBefore).not.toBeNull();
    expect(askedBefore).toEqual([OWN_EXAMS]);
    expect(halfway).toEqual(["18/01/2027 · 09:00 · Aula 1", "Caricamento…"]);
    expect(shownSubjects().map(([, first]) => first)).toEqual([
      "18/01/2027 · 09:00 · Aula 1",
      "01/02/2027 · 09:00 · Aula 1",
    ]);
    expect(screen.queryByText(LOADING)).toBeNull();
  });

  it.each([
    {
      name: "the copy with its day",
      store: storeWithCopy(),
      message: OLD_COPY,
      first: "18/01/2027 · 09:00 · Aula 1",
    },
    {
      name: "that there are no dates without a copy",
      store: fakeStore(),
      message: NO_DATA,
      first: "Date non disponibili",
    },
    {
      name: "that there are no dates with a broken copy",
      store: fakeStore({ [examCopyKey(ownPlace)]: '{"subjects": [1]}' }),
      message: NO_DATA,
      first: "Date non disponibili",
    },
  ])("shows $name when the backend is off", async ({ store, message, first }) => {
    // act
    await openExams([chosenMechanics], failingNetwork(), { store });

    // assert
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Riprova" })).toBeTruthy();
    expect(shownSubjects()[0][1]).toBe(first);
    expect(store.saved.has(SUBJECTS_KEY)).toBe(false);
  });

  it("keeps the dates of a course when another fails, and asks again only for that one", async () => {
    // arrange
    const fakeFetch = answering(sampleCalendar);
    fakeFetch.mockResolvedValueOnce(Response.json(sampleCalendar));
    fakeFetch.mockResolvedValueOnce(Response.json({}, { status: 503 }));
    await openExams([chosenMechanics, gravityElsewhere], fakeFetch);
    const shownBefore = shownSubjects().map(([, first]) => first);
    fakeFetch.mockClear();

    // act
    await press("Riprova");

    // assert
    expect(shownBefore).toEqual(["18/01/2027 · 09:00 · Aula 1", "Date non disponibili"]);
    expect(askedPaths(fakeFetch)).toEqual([OTHER_EXAMS]);
    expect(shownSubjects().map(([, first]) => first)).toEqual([
      "18/01/2027 · 09:00 · Aula 1",
      "01/02/2027 · 09:00 · Aula 1",
    ]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("offers no retry for a course that the backend does not know", async () => {
    // arrange
    const fakeFetch = answeringPaths({ [OWN_EXAMS]: sampleCalendar });

    // act
    await openExams([chosenMechanics, gravityElsewhere], fakeFetch);

    // assert
    expect(shownSubjects().map(([, first]) => first)).toEqual([
      "18/01/2027 · 09:00 · Aula 1",
      "Date non disponibili",
    ]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: "Riprova" })).toBeNull();
  });

  it("shows the day of the copy of a course that the backend no longer knows", async () => {
    // arrange
    const fakeFetch = answeringPaths({});
    await openExams([chosenMechanics], fakeFetch, { store: storeWithCopy() });
    const messageBefore = screen.getByRole("alert");

    // act
    await press("Riprova");

    // assert
    expect(messageBefore).toHaveTextContent(OLD_COPY);
    expect(shownSubjects()[0][1]).toBe("18/01/2027 · 09:00 · Aula 1");
    expect(askedPaths(fakeFetch)).toEqual([OWN_EXAMS, OWN_EXAMS]);
  });

  it("does not ask again for an unknown course when another one failed", async () => {
    // arrange
    const fakeFetch = answeringPaths({ [OWN_EXAMS]: sampleCalendar });
    fakeFetch.mockRejectedValueOnce(new TypeError("no network"));
    await openExams([chosenMechanics, gravityElsewhere], fakeFetch);
    const askedBefore = askedPaths(fakeFetch);
    fakeFetch.mockClear();

    // act
    await press("Riprova");

    // assert
    expect(askedBefore).toEqual([OWN_EXAMS, OTHER_EXAMS]);
    expect(askedPaths(fakeFetch)).toEqual([OWN_EXAMS]);
    expect(shownSubjects().map(([, first]) => first)).toEqual([
      "18/01/2027 · 09:00 · Aula 1",
      "Date non disponibili",
    ]);
  });

  it("asks again for a failed course only when the one on its way has arrived", async () => {
    // arrange
    const answerLater = answeringAfter({ [OWN_EXAMS]: 5_000, [OTHER_EXAMS]: 5_000 });
    const fakeFetch = answerLater.mockRejectedValueOnce(new TypeError("no network"));
    await openExams([chosenMechanics, gravityElsewhere], fakeFetch);

    // act
    await press("Riprova");
    const askedAtOnce = askedPaths(fakeFetch);
    await settle(10_000);

    // assert
    expect(askedAtOnce).toEqual([OWN_EXAMS, OTHER_EXAMS]);
    expect(askedPaths(fakeFetch)).toEqual([OWN_EXAMS, OTHER_EXAMS, OWN_EXAMS]);
    expect(shownSubjects().map(([, first]) => first)).toEqual([
      "18/01/2027 · 09:00 · Aula 1",
      "01/02/2027 · 09:00 · Aula 1",
    ]);
  });

  it("stops asking when the page closes, and starts at once when it opens again", async () => {
    // arrange
    const fakeFetch = answeringAfter({ [OWN_EXAMS]: 5_000, [OTHER_EXAMS]: 5_000 });
    await openExams([chosenMechanics, gravityElsewhere], fakeFetch, { initialUrl: "/booklet" });
    await press("Prossimi appelli");

    // act
    await act(async () => router.back());
    await press("Prossimi appelli");
    const askedAtOnce = askedPaths(fakeFetch);
    await settle(5_000);

    // assert
    expect(askedAtOnce).toEqual([OWN_EXAMS, OWN_EXAMS]);
    expect(askedPaths(fakeFetch)).toEqual([OWN_EXAMS, OWN_EXAMS, OTHER_EXAMS]);
  });

  it("ignores an answer that arrives after the page closed, and asks again when it opens", async () => {
    // arrange
    const store = fakeStore();
    const fakeFetch = answeringAfter({ [OWN_EXAMS]: 5_000 });
    await openExams([chosenMechanics], fakeFetch, { store, initialUrl: "/booklet" });
    await press("Prossimi appelli");

    // act
    await act(async () => router.back());
    await settle(5_000);
    const storedWhileClosed = store.saved.has(examCopyKey(ownPlace));
    await press("Prossimi appelli");

    // assert
    expect(storedWhileClosed).toBe(false);
    expect(screen.getByText(LOADING)).toBeTruthy();
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("shows the dates also when storing them fails", async () => {
    // arrange
    const store: FakeStore = {
      ...fakeStore(),
      setItem: () => Promise.reject(new Error("storage is full")),
    };

    // act
    await openExams([chosenMechanics], answering(sampleCalendar), { store });

    // assert
    expect(shownSubjects()[0][1]).toBe("18/01/2027 · 09:00 · Aula 1");
  });

  it("is in English too", async () => {
    // act
    await openExams([chosenMechanics, byHand], neverAnswering(), {
      settings: { language: "en" },
    });

    // assert
    expect(screen.getByRole("header", { name: "Next exams" })).toBeTruthy();
    expect(
      screen.getByText("Loading the dates. The first time it can take about a minute."),
    ).toBeTruthy();
    expect(screen.getByText("Added by hand, dates not available")).toBeTruthy();
  });
});

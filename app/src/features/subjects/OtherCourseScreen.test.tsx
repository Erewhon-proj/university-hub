import { act, fireEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter, screen } from "expo-router/testing-library";
import { Pressable } from "react-native";

import TabsLayout from "../../../app/(tabs)/_layout";
import * as bookletLayout from "../../../app/(tabs)/booklet/_layout";
import type { SubjectCatalogue } from "../../lib/api/subjects";
import type { DegreeCourse, University } from "../../lib/api/universities";
import { CATALOGUE_KEY, SUBJECTS_KEY } from "../../lib/storage/subjectStorage";
import { SETTINGS_KEY } from "../../lib/storage/settingsStorage";
import type { FetchFunction } from "../../lib/api/dataSource";
import type { Settings } from "../../settings/settings";
import type { SubjectLists } from "../../subjects/chosenSubjects";
import {
  answering,
  answeringPaths,
  failingNetwork,
  replaceGlobalFetch,
} from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { gravity, mechanics, sampleCatalogue } from "../../testing/sampleSubjects";
import {
  artsDepartment,
  sampleCourse,
  sampleOrigin,
  sampleUniversity,
  scienceDepartment,
} from "../../testing/sampleUniversity";
import { withSubjects } from "../../testing/withSubjects";
import { useUniversity } from "../../university/UniversityContext";
import { BookletScreen } from "../booklet/BookletScreen";
import { ManualSubjectScreen } from "./ManualSubjectScreen";
import { OtherCourseScreen } from "./OtherCourseScreen";
import { OtherCourseSubjectsScreen } from "./OtherCourseSubjectsScreen";
import { SubjectsScreen } from "./SubjectsScreen";

/** The student's own course, in the same department as the sample one. */
const ownCourse: DegreeCourse = { ...sampleCourse, id: "lm-01", level: "master" };
const OWN_KEY = "example/science/lm-01";
const ownCatalogue: SubjectCatalogue = { ...sampleCatalogue, subjects: [gravity] };

const university: University = {
  ...sampleUniversity,
  backend: "http://hub.test",
  departments: [{ ...scienceDepartment, degreeCourses: [sampleCourse, ownCourse] }, artsDepartment],
};
/** Another university, that has courses with the same ids and no backend. */
const otherUniversity: University = {
  ...sampleUniversity,
  id: "other",
  name: { it: "Università Altrove" },
};
/** Another university that has its own backend, which the app does not ask. */
const servedUniversity: University = {
  ...otherUniversity,
  id: "served",
  name: { it: "Università Servita" },
  backend: "http://served.test",
};

const backend = {
  "/v1/universities": [university, otherUniversity, servedUniversity],
  "/v1/universities/other": otherUniversity,
  "/v1/universities/served": servedUniversity,
  "/v1/degree-courses/lm-01/subjects": ownCatalogue,
  "/v1/degree-courses/l-01/subjects": sampleCatalogue,
};

const Nothing = () => null;

/** Beside the pages, a button that moves the student to a department without courses. */
function CourseChanger() {
  const { changeCourse } = useUniversity();
  return (
    <Pressable
      role="button"
      aria-label="change course"
      onPress={() => changeCourse(artsDepartment.id, null)}
    />
  );
}

const pages = {
  "(tabs)/index": Nothing,
  "(tabs)/services": Nothing,
  "(tabs)/news": Nothing,
  "(tabs)/news-item": Nothing,
  "(tabs)/maps": Nothing,
  "(tabs)/profile": Nothing,
  "(tabs)/info": Nothing,
  "(tabs)/booklet/_layout": bookletLayout,
  "(tabs)/booklet/index": BookletScreen,
  "(tabs)/booklet/add": SubjectsScreen,
  "(tabs)/booklet/add-by-hand": ManualSubjectScreen,
  "(tabs)/booklet/other-course": OtherCourseScreen,
  "(tabs)/booklet/other-course-subjects": OtherCourseSubjectsScreen,
};

const newCourse: DegreeCourse = { ...sampleCourse, id: "l-02", name: { it: "Geologia" } };
/** The student's university, with a course that the copy on the device does not have. */
const updated: University = {
  ...university,
  departments: [
    { ...scienceDepartment, degreeCourses: [sampleCourse, ownCourse, newCourse] },
    artsDepartment,
  ],
};

type Options = {
  lists?: SubjectLists;
  settings?: Partial<Settings>;
  store?: FakeStore;
  /** The answer to the request for the student's university, which never ends unless given. */
  fetchFunction?: FetchFunction;
};

async function openAt(initialUrl: string, { settings, ...others }: Options = {}) {
  const options = {
    university,
    settings: { degreeCourseId: ownCourse.id, ...settings },
    ...others,
  };
  const Layout = () =>
    withSubjects(
      <>
        <CourseChanger />
        <TabsLayout />
      </>,
      options,
    );
  return renderRouter({ "(tabs)/_layout": Layout, ...pages }, { initialUrl });
}

async function press(name: string) {
  await fireEvent.press(await screen.findByRole("button", { name }));
}

/** Searches a text in the own catalogue, then opens the choice of another course. */
async function searchElsewhere(text: string) {
  await fireEvent.changeText(await screen.findByLabelText("Cerca una materia"), text);
  await press("Cerca in un altro corso");
}

const NO_CATALOGUE = "Queste materie non sono ancora disponibili.";
const mechanicsOption = { name: "Meccanica celeste, 9 CFU" };

describe("the search in another course", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
    replaceGlobalFetch(answeringPaths(backend));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("adds a subject to the own booklet, and the course of the app stays the same", async () => {
    // arrange
    const store = fakeStore();
    await openAt("/booklet/add", { store });
    await searchElsewhere("meccanica");
    await press("Astronomia, triennale, L-01");
    const course = await screen.findByText("Astronomia, triennale, L-01");
    const searched = (await screen.findByLabelText("Cerca una materia")).props.value;

    // act
    await fireEvent.press(await screen.findByRole("checkbox", mechanicsOption));

    // assert
    expect(course).toBeTruthy();
    expect(searched).toBe("meccanica");
    expect(JSON.parse(store.saved.get(SUBJECTS_KEY) ?? "null")).toEqual({
      [OWN_KEY]: [{ ...mechanics, id: mechanics.code, origin: sampleOrigin, result: null }],
    });
    expect(store.saved.has(SETTINGS_KEY)).toBe(false);
  });

  it("offers the whole years of the own course only", async () => {
    // arrange
    await openAt("/booklet/add");
    const inOwnCourse = await screen.findAllByText("Aggiungi tutte");
    await searchElsewhere("");

    // act
    await press("Astronomia, triennale, L-01");

    // assert
    expect(inOwnCourse).toHaveLength(1);
    expect(await screen.findByRole("checkbox", mechanicsOption)).toBeTruthy();
    expect(screen.queryByText("Aggiungi tutte")).toBeNull();
  });

  // The button of the page and the one of the phone, or of the browser.
  it.each([
    ["its button", () => press("Indietro")],
    ["the device", () => act(async () => router.back())],
  ])("goes back one page at a time with %s", async (_case, back) => {
    // arrange
    const { getPathname } = await openAt("/booklet/add");
    await searchElsewhere("meccanica");
    await press("Astronomia, triennale, L-01");
    await screen.findByRole("checkbox", mechanicsOption);
    const visited: string[] = [];

    // act
    for (let page = 0; page < 3; page += 1) {
      await back();
      visited.push(getPathname());
    }

    // assert
    expect(visited).toEqual(["/booklet/other-course", "/booklet/add", "/booklet"]);
  });

  it("starts the form from a text that the other course does not have either", async () => {
    // arrange
    await openAt("/booklet/add");
    await searchElsewhere("Filologia");
    await press("Astronomia, triennale, L-01");
    const message = await screen.findByText("Nessuna materia trovata.");

    // act
    await press("Aggiungi a mano");

    // assert
    expect(message).toBeTruthy();
    expect((await screen.findByLabelText("Nome")).props.value).toBe("Filologia");
  });

  it("goes back to the own catalogue, with its search, when the own course is chosen", async () => {
    // arrange
    await openAt("/booklet/add");
    await searchElsewhere("gravita");

    // act
    await press("Astronomia, magistrale, LM-01");

    // assert
    await waitFor(() => expect(screen).toHavePathname("/booklet/add"));
    expect((await screen.findByLabelText("Cerca una materia")).props.value).toBe("gravita");
  });

  it.each([
    {
      name: "a department without courses",
      way: ["Cambia dipartimento", "Dipartimento di Lettere, DL"],
      heading: "Dipartimento di Lettere",
    },
    {
      name: "a university without a backend",
      way: [
        "Cambia dipartimento",
        "Cambia ateneo",
        "Università Altrove, Esempio, UNIES",
        "Dipartimento di Scienze, DS",
        "Astronomia, triennale, L-01",
      ],
      heading: "Dipartimento di Scienze",
    },
    {
      name: "another university with its own backend",
      way: [
        "Cambia dipartimento",
        "Cambia ateneo",
        "Università Servita, Esempio, UNIES",
        "Dipartimento di Scienze, DS",
        "Astronomia, triennale, L-01",
      ],
      heading: "Dipartimento di Scienze",
    },
  ])("offers to add by hand in $name", async ({ way, heading }) => {
    // arrange
    await openAt("/booklet/add");
    await searchElsewhere("Filologia");

    // act
    for (const step of way) {
      await press(step);
    }
    const title = await screen.findByRole("heading", { name: heading });
    const message = screen.queryByText(NO_CATALOGUE);
    await press("Aggiungi a mano");

    // assert
    expect(title).toBeTruthy();
    expect(message).not.toBeNull();
    expect((await screen.findByLabelText("Nome")).props.value).toBe("Filologia");
  });

  it("asks for another course again after one without subjects", async () => {
    // arrange
    await openAt("/booklet/other-course");
    await press("Cambia dipartimento");
    await press("Dipartimento di Lettere, DL");

    // act
    await press("Scegli un altro corso");

    // assert
    expect(await screen.findByRole("button", { name: "Astronomia, triennale, L-01" })).toBeTruthy();
  });

  it("shows an error, never the own subjects, when the backend fails", async () => {
    // arrange
    const copy = JSON.stringify({ key: OWN_KEY, catalogue: ownCatalogue });
    const store = fakeStore({ [CATALOGUE_KEY]: copy });
    replaceGlobalFetch(failingNetwork());
    await openAt("/booklet/add", { store });
    await searchElsewhere("Meccanica");

    // act
    await press("Astronomia, triennale, L-01");
    const error = await screen.findByRole("alert");
    const shown = screen.queryAllByRole("checkbox");
    replaceGlobalFetch(answeringPaths(backend));
    await press("Riprova");

    // assert
    expect(error).toBeTruthy();
    expect(shown).toHaveLength(0);
    expect(await screen.findByRole("checkbox", mechanicsOption)).toBeTruthy();
    expect(store.saved.get(CATALOGUE_KEY)).toBe(copy);
  });

  it("starts the form from the searched text when the backend fails", async () => {
    // arrange
    replaceGlobalFetch(failingNetwork());
    await openAt("/booklet/other-course?search=Filologia");
    await press("Astronomia, triennale, L-01");
    await screen.findByRole("alert");

    // act
    await press("Aggiungi a mano");

    // assert
    expect((await screen.findByLabelText("Nome")).props.value).toBe("Filologia");
  });

  it("offers to add by hand, not to retry, when the backend does not serve the course", async () => {
    // arrange
    const { "/v1/degree-courses/l-01/subjects": _notServed, ...others } = backend;
    replaceGlobalFetch(answeringPaths(others));
    await openAt("/booklet/other-course?search=Filologia");

    // act
    await press("Astronomia, triennale, L-01");
    const message = await screen.findByText(NO_CATALOGUE);
    const retry = screen.queryByRole("button", { name: "Riprova" });
    await press("Aggiungi a mano");

    // assert
    expect(message).toBeTruthy();
    expect(retry).toBeNull();
    expect((await screen.findByLabelText("Nome")).props.value).toBe("Filologia");
  });

  it("shows a course that the backend has added since the page opened", async () => {
    // act
    await openAt("/booklet/other-course", { fetchFunction: answering(updated) });

    // assert
    expect(await screen.findByRole("button", { name: "Geologia, triennale, L-02" })).toBeTruthy();
  });

  it("shows the data just downloaded when the own university is chosen again", async () => {
    // arrange
    replaceGlobalFetch(answeringPaths({ ...backend, "/v1/universities/example": updated }));
    await openAt("/booklet/other-course");

    // act
    for (const step of [
      "Cambia dipartimento",
      "Cambia ateneo",
      "Università di Esempio, Esempio, UNIES",
      "Dipartimento di Scienze, DS",
    ]) {
      await press(step);
    }

    // assert
    expect(await screen.findByRole("button", { name: "Geologia, triennale, L-02" })).toBeTruthy();
  });

  it("starts the choice again when the student's own course changes", async () => {
    // arrange
    await openAt("/booklet/other-course");
    await screen.findByRole("heading", { name: "Corso di laurea" });

    // act
    await press("change course");

    // assert
    expect(await screen.findByRole("heading", { name: "Dipartimento" })).toBeTruthy();
  });

  it("opens the own catalogue from an address that holds the own course", async () => {
    // arrange
    const { id, name, level } = ownCourse;
    const origin = JSON.stringify({ ...sampleOrigin, course: { id, name, level } });

    // act
    await openAt(`/booklet/other-course-subjects?origin=${encodeURIComponent(origin)}`);

    // assert
    await waitFor(() => expect(screen).toHavePathname("/booklet/add"));
  });

  it("can be reached by a student whose department has no courses", async () => {
    // arrange
    await openAt("/booklet/add-by-hand", {
      settings: { departmentId: artsDepartment.id, degreeCourseId: null },
    });

    // act
    await press("Cerca in un altro corso");
    await press("Dipartimento di Scienze, DS");
    await press("Astronomia, triennale, L-01");

    // assert
    expect(await screen.findByRole("checkbox", mechanicsOption)).toBeTruthy();
  });

  it("is not offered by the form of a student with a course", async () => {
    // act
    await openAt("/booklet/add-by-hand");

    // assert
    expect(await screen.findByLabelText("Nome")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cerca in un altro corso" })).toBeNull();
  });

  it.each([
    { name: "without a course", address: "/booklet/other-course-subjects" },
    { name: "with a broken course", address: "/booklet/other-course-subjects?origin=%7B" },
    {
      name: "with a course of another university",
      address: `/booklet/other-course-subjects?origin=${encodeURIComponent(
        JSON.stringify({ ...sampleOrigin, universityId: "served" }),
      )}`,
    },
  ])("asks for the course when its page is opened $name", async ({ address }) => {
    // act
    await openAt(address);

    // assert
    await waitFor(() => expect(screen).toHavePathname("/booklet/other-course"));
  });

  it("goes back to the booklet when the student has no department", async () => {
    // act
    await openAt("/booklet/other-course", {
      settings: { departmentId: null, degreeCourseId: null },
    });

    // assert
    await waitFor(() => expect(screen).toHavePathname("/booklet"));
  });
});

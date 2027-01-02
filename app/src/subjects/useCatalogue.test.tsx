import { act, fireEvent, screen } from "@testing-library/react-native";
import { router, Stack } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { useState } from "react";
import { Pressable, Text } from "react-native";

import { REQUEST_TIMEOUT_MS } from "../lib/api/dataSource";
import type { SubjectCatalogue } from "../lib/api/subjects";
import { CATALOGUE_KEY } from "../lib/storage/subjectStorage";
import {
  answering,
  failingNetwork,
  replaceGlobalFetch,
  type FakeFetch,
} from "../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../testing/fakeStore";
import { gravity, mechanics, sampleCatalogue } from "../testing/sampleSubjects";
import type { CatalogueCopy } from "./catalogue";
import { SubjectsProvider } from "./SubjectsContext";
import { useCatalogue } from "./useCatalogue";

const firstCourse = { key: "example/science/l-01", courseId: "l-01" };
type Course = { key: string | null; courseId: string };
const secondCourse = { key: "example/science/l-02", courseId: "l-02" };

const savedCatalogue: SubjectCatalogue = { ...sampleCatalogue, subjects: [mechanics] };
const newCatalogue: SubjectCatalogue = { ...sampleCatalogue, subjects: [mechanics, gravity] };

/** Shows the codes of the catalogue and its status, and can try again and change course. */
function Probe({ initial = firstCourse }: { initial?: Course }) {
  const [{ key, courseId }, setCourse] = useState(initial);
  const { catalogue, status, retry } = useCatalogue(key, courseId);
  const codes = catalogue?.subjects.map(({ code }) => code).join(" ") ?? "none";
  return (
    <>
      <Text>{`${codes}, ${status}`}</Text>
      <Pressable role="button" aria-label="retry" onPress={retry} />
      <Pressable role="button" aria-label="change" onPress={() => setCourse(secondCourse)} />
    </>
  );
}

function storeWithCopy(key: string = firstCourse.key): FakeStore {
  const copy: CatalogueCopy = { key, catalogue: savedCatalogue };
  return fakeStore({ [CATALOGUE_KEY]: JSON.stringify(copy) });
}

function storedCopy(store: FakeStore): unknown {
  return JSON.parse(store.saved.get(CATALOGUE_KEY) ?? "null");
}

/** Opens the app at an address: the probe is a page, and there is another one to come from. */
async function openPage(
  store: FakeStore,
  fakeFetch: FakeFetch,
  initialUrl = "/",
  initial: Course = firstCourse,
) {
  replaceGlobalFetch(fakeFetch);
  const Layout = () => (
    <SubjectsProvider initial={{}} store={store}>
      <Stack />
    </SubjectsProvider>
  );
  await renderRouter(
    { _layout: Layout, index: () => <Probe initial={initial} />, other: () => null },
    { initialUrl },
  );
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

/** A backend that answers only when the test says so, one request at a time. */
function answeringOnDemand() {
  const waiting: ((response: Response) => void)[] = [];
  const fakeFetch: FakeFetch = jest.fn(
    (_request: Request) => new Promise<Response>((resolve) => waiting.push(resolve)),
  );
  /** Answers one request, and waits until the app has handled the answer. */
  async function answer(request: number, catalogue: SubjectCatalogue) {
    await act(async () => {
      waiting[request](Response.json(catalogue));
      await jest.advanceTimersByTimeAsync(0);
    });
  }
  return { fakeFetch, answer };
}

describe("useCatalogue", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("shows the copy, then replaces and stores it when the backend answers", async () => {
    // arrange
    const store = storeWithCopy();
    const { fakeFetch, answer } = answeringOnDemand();

    // act
    await openPage(store, fakeFetch);
    const shownBefore = await screen.findByText("1001, loading");
    await answer(0, newCatalogue);

    // assert
    expect(shownBefore).toBeTruthy();
    expect(screen.getByText("1001 1002, current")).toBeTruthy();
    expect(storedCopy(store)).toEqual({ key: firstCourse.key, catalogue: newCatalogue });
  });

  it.each([
    { name: "keeps the copy", store: storeWithCopy(), shown: "1001, failed" },
    { name: "has nothing to show without a copy", store: fakeStore(), shown: "none, failed" },
    {
      name: "does not use the copy of another course",
      store: storeWithCopy(secondCourse.key),
      shown: "none, failed",
    },
  ])("$name when the backend fails", async ({ store, shown }) => {
    // act
    await openPage(store, failingNetwork());

    // assert
    expect(await screen.findByText(shown)).toBeTruthy();
  });

  it.each([
    { name: "the backend fails", fakeFetch: failingNetwork(), shown: "none, failed" },
    { name: "it answers", fakeFetch: answering(newCatalogue), shown: "1001 1002, current" },
  ])("neither shows nor replaces the copy without its key when $name", async (example) => {
    // arrange
    const store = storeWithCopy();

    // act
    await openPage(store, example.fakeFetch, "/", { ...secondCourse, key: null });

    // assert
    expect(await screen.findByText(example.shown)).toBeTruthy();
    expect(storedCopy(store)).toEqual({ key: firstCourse.key, catalogue: savedCatalogue });
  });

  it.each([
    { name: "a course that the backend does not know", status: 404, shown: "none, notServed" },
    { name: "a backend that cannot read the source", status: 502, shown: "none, failed" },
  ])("tells apart $name", async ({ status, shown }) => {
    // act
    await openPage(fakeStore(), answering({ detail: "No subjects" }, status));

    // assert
    expect(await screen.findByText(shown)).toBeTruthy();
  });

  it("asks again after a failure", async () => {
    // arrange
    const fakeFetch = answering(newCatalogue).mockRejectedValueOnce(new TypeError("no network"));
    await openPage(storeWithCopy(), fakeFetch);
    await screen.findByText("1001, failed");

    // act
    await press("retry");

    // assert
    expect(await screen.findByText("1001 1002, current")).toBeTruthy();
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("accepts an answer slower than the other requests may be", async () => {
    // arrange
    const { fakeFetch, answer } = answeringOnDemand();
    await openPage(fakeStore(), fakeFetch);

    // act
    await act(() => jest.advanceTimersByTimeAsync(2 * REQUEST_TIMEOUT_MS));
    await answer(0, newCatalogue);

    // assert
    expect(screen.getByText("1001 1002, current")).toBeTruthy();
  });

  it("does not show the catalogue of the course of before", async () => {
    // arrange
    const { fakeFetch, answer } = answeringOnDemand();
    await openPage(fakeStore(), fakeFetch);
    await answer(0, newCatalogue);
    const shownBefore = screen.queryByText("1001 1002, current");

    // act
    await press("change");

    // assert
    expect(shownBefore).not.toBeNull();
    expect(screen.getByText("none, loading")).toBeTruthy();
  });

  it("ignores the answer for the course of before", async () => {
    // arrange
    const store = fakeStore();
    const { fakeFetch, answer } = answeringOnDemand();
    await openPage(store, fakeFetch);
    await press("change");

    // act
    await answer(0, newCatalogue);

    // assert
    expect(screen.getByText("none, loading")).toBeTruthy();
    expect(storedCopy(store)).toBeNull();
    expect(fakeFetch.mock.calls[1][0].url).toMatch("/v1/degree-courses/l-02/subjects");
  });

  it("ignores an answer after the page closed, and asks again when it opens", async () => {
    // arrange
    const store = fakeStore();
    const { fakeFetch, answer } = answeringOnDemand();
    await openPage(store, fakeFetch, "/other");
    await act(async () => router.push("/"));

    // act
    await act(async () => router.back());
    await answer(0, newCatalogue);
    const storedWhileClosed = storedCopy(store);
    await act(async () => router.push("/"));

    // assert
    expect(storedWhileClosed).toBeNull();
    expect(fakeFetch).toHaveBeenCalledTimes(2);
    expect(screen.getByText("none, loading")).toBeTruthy();
  });

  it("shows the new catalogue also when storing it fails", async () => {
    // arrange
    const store: FakeStore = {
      ...fakeStore(),
      setItem: () => Promise.reject(new Error("storage is full")),
    };

    // act
    await openPage(store, answering(newCatalogue));

    // assert
    expect(await screen.findByText("1001 1002, current")).toBeTruthy();
  });
});

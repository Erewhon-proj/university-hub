import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

import type { Service } from "../../lib/api/catalogue";
import type { University } from "../../lib/api/universities";
import { BAR_KEY, FAVOURITES_KEY, SERVICE_VIEW_KEY } from "../../lib/storage/catalogueStorage";
import { useSettings } from "../../settings/SettingsContext";
import { answeringPaths, failingNetwork, type FakeFetch } from "../../testing/fakeBackend";
import { fakeStore } from "../../testing/fakeStore";
import { makeModuleService, makeService } from "../../testing/sampleCatalogue";
import { artsDepartment, sampleUniversity } from "../../testing/sampleUniversity";
import { withCatalogue } from "../../testing/withCatalogue";
import { useCatalogue } from "./CatalogueContext";
import { BOOKLET_SERVICE } from "./catalogueRules";
import { SAMPLE_SERVICES } from "./sampleCatalogue";

const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };
const news = makeModuleService("news");
const radio = makeModuleService("radio");
const bot = makeService({ id: "bot", kind: "telegram" });

/** Shows the state on lines of text and has a button for each change. */
function Probe() {
  const catalogue = useCatalogue();
  const { updateSettings } = useSettings();
  const { services } = catalogue;
  const state =
    services === "loading"
      ? "loading"
      : services.source === "error"
        ? "error"
        : `${services.source}: ${services.data.map((service) => service.id).join(",")}`;
  const buttons = {
    "star bot": () => catalogue.toggleFavourite(bot),
    "star news": () => catalogue.toggleFavourite(news),
    grid: () => catalogue.setView("grid"),
    "bar with bot": () => catalogue.setBar(["module:booklet", "service:bot"]),
    "empty bar": () => catalogue.setBar([]),
    reload: catalogue.reload,
    arts: () => updateSettings({ departmentId: artsDepartment.id }),
    science: () => updateSettings({ departmentId: sampleUniversity.departments[0].id }),
  };
  return (
    <>
      <Text>{state}</Text>
      <Text>{`favourites: ${[...catalogue.favourites].join(",")}`}</Text>
      <Text>{`view: ${catalogue.view}`}</Text>
      <Text>{`bar: ${catalogue.bar.join(",")}`}</Text>
      {Object.entries(buttons).map(([name, onPress]) => (
        <Pressable key={name} role="button" aria-label={name} onPress={onPress} />
      ))}
    </>
  );
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

function backendWith(services: Service[], department = "science"): FakeFetch {
  return answeringPaths({ [`/v1/departments/${department}/services`]: services });
}

describe("CatalogueProvider", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("gives the sample catalogue, marked demo, and the full bar for a university without a backend", async () => {
    // act
    await render(withCatalogue(<Probe />));

    // assert
    const ids = [...SAMPLE_SERVICES, BOOKLET_SERVICE].map((service) => service.id).join(",");
    expect(await screen.findByText(`demo: ${ids}`)).toBeTruthy();
    expect(screen.getByText("bar: module:news,module:maps,module:booklet")).toBeTruthy();
  });

  it("gives the services of the backend that the app can show, and the default bar", async () => {
    // arrange
    const fetchFunction = backendWith([news, radio, bot]);

    // act
    await render(withCatalogue(<Probe />, { copy: withBackend, fetchFunction }));

    // assert
    expect(await screen.findByText("backend: news,bot,booklet")).toBeTruthy();
    expect(screen.getByText("bar: module:news,module:booklet")).toBeTruthy();
    expect(fetchFunction.mock.calls[0][0].url).toBe(
      "http://localhost:8000/v1/departments/science/services",
    );
  });

  it("asks for nothing while no department is chosen", async () => {
    // arrange
    const fetchFunction = backendWith([bot]);

    // act
    await render(
      withCatalogue(<Probe />, {
        copy: withBackend,
        settings: { departmentId: null },
        fetchFunction,
      }),
    );

    // assert
    expect(screen.getByText("loading")).toBeTruthy();
    expect(fetchFunction).not.toHaveBeenCalled();
  });

  it("shows the usual bar while the services are loading", async () => {
    // act
    await render(withCatalogue(<Probe />, { copy: withBackend }));

    // assert
    expect(screen.getByText("loading")).toBeTruthy();
    expect(screen.getByText("bar: module:news,module:maps,module:booklet")).toBeTruthy();
  });

  it("gives the error when the backend fails, and loads again on reload", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await render(withCatalogue(<Probe />, { copy: withBackend, fetchFunction }));
    await screen.findByText("error");
    fetchFunction.mockImplementation(backendWith([bot]));

    // act
    await press("reload");

    // assert
    expect(await screen.findByText("backend: bot,booklet")).toBeTruthy();
  });

  it("loads the services of a new department, and drops a late answer for the old one", async () => {
    // arrange
    let answerScience: (response: Response) => void = () => {};
    const fetchFunction: FakeFetch = jest.fn((request: Request) =>
      request.url.includes("/science/")
        ? new Promise<Response>((resolve) => {
            answerScience = resolve;
          })
        : Promise.resolve(Response.json([bot])),
    );
    await render(withCatalogue(<Probe />, { copy: withBackend, fetchFunction }));

    // act
    await press("arts");
    await screen.findByText("backend: bot,booklet");
    await act(async () => answerScience(Response.json([news])));

    // assert
    expect(screen.getByText("backend: bot,booklet")).toBeTruthy();
  });

  it("stores the favourites, the view and the bar", async () => {
    // arrange
    const store = fakeStore();
    await render(
      withCatalogue(<Probe />, { copy: withBackend, store, fetchFunction: backendWith([bot]) }),
    );
    await screen.findByText("backend: bot,booklet");

    // act
    await press("star bot");
    await press("grid");
    await press("bar with bot");

    // assert
    expect(screen.getByText("favourites: bot")).toBeTruthy();
    expect(screen.getByText("view: grid")).toBeTruthy();
    expect(screen.getByText("bar: module:booklet,service:bot")).toBeTruthy();
    expect(JSON.parse(store.saved.get(FAVOURITES_KEY) ?? "null")).toEqual(["bot"]);
    expect(JSON.parse(store.saved.get(SERVICE_VIEW_KEY) ?? "null")).toBe("grid");
    expect(JSON.parse(store.saved.get(BAR_KEY) ?? "null")).toEqual([
      "module:booklet",
      "service:bot",
    ]);
  });

  it("takes a service out of the bar when it leaves the favourites", async () => {
    // arrange
    const store = fakeStore();
    await render(
      withCatalogue(<Probe />, {
        copy: withBackend,
        store,
        stored: { favourites: ["bot"], bar: ["module:booklet", "service:bot"] },
        fetchFunction: backendWith([bot]),
      }),
    );
    await screen.findByText("bar: module:booklet,service:bot");

    // act
    await press("star bot");

    // assert
    expect(screen.getByText("bar: module:booklet")).toBeTruthy();
    expect(JSON.parse(store.saved.get(BAR_KEY) ?? "null")).toEqual(["module:booklet"]);
  });

  it("keeps in the bar a service of another department across an edit of the bar", async () => {
    // arrange
    const store = fakeStore();
    const fetchFunction = answeringPaths({
      "/v1/departments/science/services": [bot],
      "/v1/departments/arts/services": [news],
    });
    await render(
      withCatalogue(<Probe />, {
        copy: withBackend,
        store,
        stored: { favourites: ["bot"], bar: ["module:booklet", "service:bot"] },
        fetchFunction,
      }),
    );
    await screen.findByText("bar: module:booklet,service:bot");
    await press("arts");
    await screen.findByText("backend: news,booklet");

    // act
    await press("empty bar");
    await press("science");

    // assert
    expect(await screen.findByText("bar: service:bot")).toBeTruthy();
    expect(JSON.parse(store.saved.get(BAR_KEY) ?? "null")).toEqual(["service:bot"]);
  });

  it("keeps a bar never edited unstored when a favourite is removed", async () => {
    // arrange
    const store = fakeStore();
    await render(
      withCatalogue(<Probe />, {
        copy: withBackend,
        store,
        stored: { favourites: ["news"] },
        fetchFunction: backendWith([news]),
      }),
    );
    await screen.findByText("backend: news,booklet");

    // act
    await press("star news");

    // assert
    expect(screen.getByText("favourites: ")).toBeTruthy();
    expect(screen.getByText("bar: module:news,module:booklet")).toBeTruthy();
    expect(store.saved.has(BAR_KEY)).toBe(false);
  });
});

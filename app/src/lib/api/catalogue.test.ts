import { SAMPLE_CHANNELS, SAMPLE_SERVICES } from "../../features/services/sampleCatalogue";
import { answeringPaths, failingNetwork } from "../../testing/fakeBackend";
import { loadChannels, loadServices, type Channel, type Service } from "./catalogue";

const bot: Service = {
  id: "bot",
  department: "science",
  name: { it: "Bot", en: "Bot" },
  description: { it: "Un bot.", en: "A bot." },
  category: "information",
  tags: [],
  kind: "telegram",
  author: "Esempio",
  code: null,
  icon: null,
  access: "guest",
  url: "https://t.me/example_bot",
  module: null,
  official: false,
  app: null,
  logo: null,
};

const site: Channel = {
  id: "site",
  department: null,
  name: { it: "Sito", en: "Site" },
  platform: "website",
  form: "site",
  category: "university",
  official: true,
  maintainer: "Esempio",
  url: "https://example.test",
};

describe.each([
  ["loadServices", loadServices, "services", [bot], SAMPLE_SERVICES],
  ["loadChannels", loadChannels, "channels", [site], SAMPLE_CHANNELS],
] as const)("%s", (_name, load, path, entries, sample) => {
  it("gives the entries of the department from the backend", async () => {
    // arrange
    const fakeFetch = answeringPaths({ [`/v1/departments/science/${path}`]: entries });

    // act
    const result = await load("http://hub.test", "science", fakeFetch);

    // assert
    expect(result).toEqual({ source: "backend", data: entries });
  });

  it("gives the sample catalogue, marked demo, without a backend", async () => {
    // arrange
    const fakeFetch = failingNetwork();

    // act
    const result = await load(null, "science", fakeFetch);

    // assert
    expect(result).toEqual({ source: "demo", data: sample });
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it.each([
    ["the department is unknown", answeringPaths({}), { source: "error", answered: true }],
    ["the network fails", failingNetwork(), { source: "error" }],
  ])("gives the error, never sample data, when %s", async (_case, fakeFetch, expected) => {
    // act
    const result = await load("http://hub.test", "science", fakeFetch);

    // assert
    expect(result).toEqual(expected);
  });
});

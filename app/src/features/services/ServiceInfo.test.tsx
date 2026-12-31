import { fireEvent, render, screen } from "@testing-library/react-native";
import { Linking } from "react-native";

import { FAVOURITES_KEY } from "../../lib/storage/catalogueStorage";
import { fakeStore } from "../../testing/fakeStore";
import { makeChannel, makeModuleService, makeService } from "../../testing/sampleCatalogue";
import { withCatalogue } from "../../testing/withCatalogue";
import { ChannelDetails, ChannelSummary, ServiceDetails, ServiceSummary } from "./ServiceInfo";

const bot = makeService({
  id: "bot",
  kind: "telegram",
  url: "https://t.me/example_bot",
  code: "https://github.com/example/bot",
  access: "verified",
  tags: [{ it: "Domande", en: "Questions" }],
});

// The time limit of the university's request, which never ends, must not outlive its test.
beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("ServiceSummary", () => {
  it.each([
    ["a web app", makeService(), "Si apre nel browser interno"],
    ["a Telegram service", bot, "Si apre in Telegram"],
    ["a native service", makeModuleService("news"), "Si apre nell'app"],
  ])("shows the name, the author and how %s opens", async (_case, service, way) => {
    // act
    await render(withCatalogue(<ServiceSummary service={service} />));

    // assert
    expect(screen.getByRole("heading", { name: service.name.it })).toBeTruthy();
    expect(screen.getByText(service.author)).toBeTruthy();
    expect(screen.getByText(way)).toBeTruthy();
  });

  it("says nothing about opening a service that opens nothing", async () => {
    // act
    await render(withCatalogue(<ServiceSummary service={makeModuleService("radio")} />));

    // assert
    expect(screen.queryByText(/Si apre/)).toBeNull();
  });
});

describe("ServiceDetails", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows every detail of a service", async () => {
    // act
    await render(withCatalogue(<ServiceDetails service={bot} />));

    // assert
    for (const text of [
      "Telegram",
      "Studio",
      "Domande",
      "Verificato dalla community",
      bot.author,
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it("leaves out the tags, the code and the report when there are none", async () => {
    // act
    await render(
      withCatalogue(<ServiceDetails service={makeModuleService("radio", { tags: [] })} />),
    );

    // assert
    expect(screen.queryByText("Etichette")).toBeNull();
    expect(screen.queryByText("Codice")).toBeNull();
    expect(screen.queryByText("Come si apre")).toBeNull();
  });

  it("has no report flag at the top for a service with no code", async () => {
    // act
    await render(withCatalogue(<ServiceSummary service={makeModuleService("radio")} />));

    // assert
    expect(screen.queryByRole("link", { name: "Segnala un problema" })).toBeNull();
  });

  it.each([
    [
      "the code",
      ServiceDetails,
      "https://github.com/example/bot",
      "https://github.com/example/bot",
    ],
    [
      "Report a problem, from the top",
      ServiceSummary,
      "Segnala un problema",
      "https://github.com/example/bot/issues",
    ],
  ])("opens %s outside the app", async (_case, Part, name, url) => {
    // arrange
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await render(withCatalogue(<Part service={bot} />));

    // act
    await fireEvent.press(screen.getByRole("link", { name }));

    // assert
    expect(open).toHaveBeenCalledWith(url);
  });

  it("stars the service from the top and stores it", async () => {
    // arrange
    const store = fakeStore();
    await render(withCatalogue(<ServiceSummary service={bot} />, { store }));

    // act
    await fireEvent.press(screen.getByRole("checkbox", { name: "Aggiungi ai preferiti" }));

    // assert
    expect(
      screen.getByRole("checkbox", { name: "Togli dai preferiti", checked: true }),
    ).toBeTruthy();
    expect(JSON.parse(store.saved.get(FAVOURITES_KEY) ?? "null")).toEqual(["bot"]);
  });
});

describe("ChannelSummary and ChannelDetails", () => {
  it("show who runs a link, its platform, the official mark and its address", async () => {
    // arrange
    const channel = makeChannel({ platform: "instagram", maintainer: "Studenti" });

    // act
    await render(
      withCatalogue(
        <>
          <ChannelSummary channel={channel} />
          <ChannelDetails channel={channel} />
        </>,
      ),
    );

    // assert
    for (const text of [
      "Gestito da Studenti",
      "Si apre fuori dall'hub",
      "Instagram",
      "Ufficiale",
      channel.url,
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it("show no official mark for a link that is not official", async () => {
    // act
    await render(withCatalogue(<ChannelDetails channel={makeChannel({ official: false })} />));

    // assert
    expect(screen.queryByText("Ufficiale")).toBeNull();
  });
});

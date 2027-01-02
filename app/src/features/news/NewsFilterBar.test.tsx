import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text } from "react-native";

import { NEWS_FILTERS_KEY } from "../../lib/storage/newsStorage";
import { fakeStore } from "../../testing/fakeStore";
import { withNews } from "../../testing/withNews";
import { withSettings } from "../../testing/withSettings";
import { defaultFilters } from "./filters";
import { NewsFilterBar } from "./NewsFilterBar";
import { SourceSheet } from "./SourceSheet";
import { sampleCourse } from "../../testing/sampleUniversity";
import { letSheetClose } from "../../testing/sheet";

/** The bar with the search and the saved switch kept here, as the News screen keeps them. */
function Bar() {
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  return (
    <>
      <NewsFilterBar
        query={query}
        onQueryChange={setQuery}
        savedOnly={savedOnly}
        onSavedOnlyChange={setSavedOnly}
      />
      <Text>{`query ${query}`}</Text>
    </>
  );
}

async function openBar(store = fakeStore()) {
  await render(withNews(<Bar />, { store }));
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

describe("NewsFilterBar", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 30, 10, 0) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("passes the search text on", async () => {
    // arrange
    await openBar();

    // act
    await fireEvent.changeText(
      screen.getByRole("searchbox", { name: "Cerca nelle notizie" }),
      "esame",
    );

    // assert
    expect(screen.getByText("query esame")).toBeTruthy();
  });

  it("turns the saved news on and off", async () => {
    // arrange
    await openBar();

    // act
    await press("Salvate");

    // assert
    expect(screen.getByRole("button", { name: "Salvate", selected: true })).toBeTruthy();
  });

  it("starts from the university, the whole department and the chosen course", async () => {
    // act
    await openBar();
    await press("Sorgente: 3");

    // assert
    expect(
      screen.getByRole("checkbox", { name: "Università di Esempio", checked: true }),
    ).toBeTruthy();
    expect(
      screen.getByRole("checkbox", { name: "Dipartimento di Scienze", checked: true }),
    ).toBeTruthy();
    expect(
      screen.getByRole("checkbox", { name: "Generali del dipartimento", checked: true }),
    ).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Astronomia (L-01)", checked: true })).toBeTruthy();
  });

  it("marks the department partly chosen when one of its sources is cleared", async () => {
    // arrange
    await openBar();
    await press("Sorgente: 3");

    // act
    await fireEvent.press(screen.getByRole("checkbox", { name: "Astronomia (L-01)" }));

    // assert
    expect(
      screen.getByRole("checkbox", { name: "Dipartimento di Scienze", checked: "mixed" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sorgente: 2" })).toBeTruthy();
  });

  it("clears the department and its courses together", async () => {
    // arrange
    await openBar();
    await press("Sorgente: 3");

    // act
    await fireEvent.press(screen.getByRole("checkbox", { name: "Dipartimento di Scienze" }));

    // assert
    expect(
      screen.getByRole("checkbox", { name: "Generali del dipartimento", checked: false }),
    ).toBeTruthy();
    expect(
      screen.getByRole("checkbox", { name: "Astronomia (L-01)", checked: false }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sorgente: 1" })).toBeTruthy();
  });

  it("counts the types when not all of them are chosen", async () => {
    // arrange
    await openBar();
    await press("Tipologia");

    // act
    await fireEvent.press(screen.getByRole("checkbox", { name: "Esami" }));

    // assert
    expect(screen.getByRole("checkbox", { name: "Esami", checked: false })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tipologia: 6" })).toBeTruthy();
  });

  it("closes a sheet with Fatto", async () => {
    // arrange
    await openBar();
    await press("Tipologia");

    // act
    await press("Fatto");
    await letSheetClose();

    // assert
    expect(screen.queryByRole("checkbox", { name: "Esami" })).toBeNull();
  });

  it.each([
    ["Ultimi 7 giorni", "Periodo: 7 gg"],
    ["Ultimi 30 giorni", "Periodo: 30 gg"],
  ])("shows the period chosen with %s on its button", async (choice, button) => {
    // arrange
    await openBar();
    await press("Periodo");

    // act
    await fireEvent.press(screen.getByRole("radio", { name: choice }));

    // assert
    expect(screen.getByRole("radio", { name: choice, checked: true })).toBeTruthy();
    expect(screen.getByRole("button", { name: button })).toBeTruthy();
  });

  it("asks for the last day once the first is tapped", async () => {
    // arrange
    await openBar();
    await press("Periodo");
    await fireEvent.press(screen.getByRole("radio", { name: "Scegli le date" }));
    expect(screen.getByRole("heading", { name: "dicembre 2026" })).toBeTruthy();
    expect(screen.getByText("Tocca il primo giorno")).toBeTruthy();

    // act
    await press("mercoledì 9 dicembre 2026");

    // assert
    expect(screen.getByText("Tocca l'ultimo giorno")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Periodo" })).toBeTruthy();
  });

  it("picks a range of days on the calendar of this month", async () => {
    // arrange
    await openBar();
    await press("Periodo");
    await fireEvent.press(screen.getByRole("radio", { name: "Scegli le date" }));

    // act
    await press("mercoledì 9 dicembre 2026");
    await press("sabato 5 dicembre 2026");

    // assert
    expect(screen.getByRole("button", { name: "Periodo: 5 dic – 9 dic" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "lunedì 7 dicembre 2026", selected: true }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "giovedì 10 dicembre 2026", selected: false }),
    ).toBeTruthy();
  });

  it("moves the calendar to the month before and after", async () => {
    // arrange
    await openBar();
    await press("Periodo");
    await fireEvent.press(screen.getByRole("radio", { name: "Scegli le date" }));

    // act
    await press("Mese precedente");
    await press("Mese precedente");
    await press("Mese successivo");

    // assert
    expect(screen.getByRole("heading", { name: "novembre 2026" })).toBeTruthy();
  });

  it("goes back to every news item and hides the calendar with Tutte", async () => {
    // arrange
    await openBar();
    await press("Periodo");
    await fireEvent.press(screen.getByRole("radio", { name: "Scegli le date" }));
    await press("sabato 5 dicembre 2026");
    await press("mercoledì 9 dicembre 2026");

    // act
    await fireEvent.press(screen.getByRole("radio", { name: "Tutte" }));

    // assert
    expect(screen.getByRole("button", { name: "Periodo" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "dicembre 2026" })).toBeNull();
  });

  it("opens the calendar on the stored range", async () => {
    // arrange
    const stored = {
      departmentId: "science",
      courseId: sampleCourse.id,
      filters: {
        ...defaultFilters("science", sampleCourse),
        period: { kind: "range", from: "2026-10-03", to: "2026-10-04" },
      },
    };
    await openBar(fakeStore({ [NEWS_FILTERS_KEY]: JSON.stringify(stored) }));

    // act
    await press("Periodo: 3 ott – 4 ott");

    // assert
    expect(screen.getByRole("radio", { name: "Scegli le date", checked: true })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "ottobre 2026" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "sabato 3 ottobre 2026", selected: true }),
    ).toBeTruthy();
  });

  it("lists no source before a university is chosen", async () => {
    // act
    await render(withSettings(<SourceSheet visible onClose={() => {}} />));

    // assert
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("opens another department to pick one of its sources", async () => {
    // arrange
    await openBar();
    await press("Sorgente: 3");
    expect(screen.getByRole("heading", { name: "Altri dipartimenti" })).toBeTruthy();
    expect(screen.getAllByRole("checkbox", { name: "Generali del dipartimento" })).toHaveLength(1);

    // act
    await press("Mostra le sorgenti di Dipartimento di Lettere");
    await fireEvent.press(
      screen.getAllByRole("checkbox", { name: "Generali del dipartimento" })[1],
    );

    // assert
    expect(
      screen.getByRole("checkbox", { name: "Dipartimento di Lettere", checked: true }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sorgente: 4" })).toBeTruthy();
  });

  it("closes another department again", async () => {
    // arrange
    await openBar();
    await press("Sorgente: 3");
    await press("Mostra le sorgenti di Dipartimento di Lettere");

    // act
    await press("Nascondi le sorgenti di Dipartimento di Lettere");

    // assert
    expect(screen.getAllByRole("checkbox", { name: "Generali del dipartimento" })).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Mostra le sorgenti di Dipartimento di Lettere" }),
    ).toBeTruthy();
  });
});

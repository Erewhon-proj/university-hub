import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import { NOTHING_YET, nextCopyState, type CopyEvent } from "../lib/api/copyState";
import { loadExams, type ExamCalendar } from "../lib/api/exams";
import { loadExamCopy, saveExamCopy } from "../lib/storage/examStorage";
import { backendAddress } from "../settings/backendAddress";
import { useSettings } from "../settings/SettingsContext";
import { useSubjects } from "../subjects/SubjectsContext";
import { isNotUpdated, type ExamStates } from "./examList";
import { examPlaceKey, type ExamPlace } from "./examPlace";

type StatesEvent =
  /** The page opened, or the courses it needs changed: nothing of before is kept. */
  | { type: "opened" }
  /** Something happened to one course. The others stay as they are. */
  | { type: "course"; key: string; event: CopyEvent<ExamCalendar> };

function nextStates(states: ExamStates, event: StatesEvent): ExamStates {
  if (event.type === "opened") {
    return {};
  }
  const state = states[event.key] ?? NOTHING_YET;
  return { ...states, [event.key]: nextCopyState(state, event.event) };
}

type ExamCalendars = {
  /** What is known of each course. A course without a state is still to be asked for. */
  states: ExamStates;
  /** Asks the backend again, only for the courses that were not updated. */
  retry: () => void;
};

/**
 * The exam calendars of some courses, for the page that shows them. When the page opens, the copy
 * of each course is shown at once and the backend is asked for one course after the other. Each
 * answer replaces its copy as soon as it arrives, and a failure touches only its own course.
 *
 * The backend reads one page of the site at a time, so two new courses asked for together would
 * both stay silent for longer, and a phone may close a request that is silent for about a minute.
 * The price is that a course which the backend already has waits for the ones before it.
 */
export function useExamCalendars(places: ExamPlace[]): ExamCalendars {
  const { settings } = useSettings();
  const { store } = useSubjects();
  const address = backendAddress(settings);
  const [states, dispatch] = useReducer(nextStates, {});
  const opening = useRef(0);
  // Ends when every course asked for since the page opened has its answer.
  const queue = useRef(Promise.resolve());

  function load(asked: ExamPlace[]) {
    const ofThisOpening = opening.current;
    // An answer is old when the page has closed, or has opened again, since it was asked for.
    const isOld = () => ofThisOpening !== opening.current;
    const tell = (place: ExamPlace, event: CopyEvent<ExamCalendar>) => {
      if (!isOld()) {
        dispatch({ type: "course", key: examPlaceKey(place), event });
      }
    };

    async function ask(place: ExamPlace) {
      const result = await loadExams(address, place.courseId);
      if (result.source === "error") {
        tell(place, { type: result.answered ? "notServed" : "failed" });
        return;
      }
      tell(place, { type: "answered", data: result.data });
      if (!isOld()) {
        // A failed save is not shown: the dates still apply until the page is closed.
        saveExamCopy(store, place, result.data).catch(() => {});
      }
    }

    async function askInTurn(before: Promise<void>) {
      await before;
      for (const place of asked) {
        if (isOld()) {
          return;
        }
        await ask(place);
      }
    }

    for (const place of asked) {
      void loadExamCopy(store, place).then((copy) => {
        if (copy !== null) {
          tell(place, { type: "copyRead", data: copy });
        }
      });
    }
    queue.current = askInTurn(queue.current);
  }

  const open = useEffectEvent(() => {
    dispatch({ type: "opened" });
    // The courses asked for before the page closed are not waited for.
    queue.current = Promise.resolve();
    load(places);
  });

  // The list of places is new at every render, so the effect follows its text.
  const wanted = places.map(examPlaceKey).join(" ");
  useEffect(() => {
    open();
    return () => {
      opening.current += 1;
    };
  }, [address, store, wanted]);

  function retry() {
    const failed = places.filter((place) => {
      const state = states[examPlaceKey(place)];
      return state !== undefined && isNotUpdated(state);
    });
    for (const place of failed) {
      dispatch({ type: "course", key: examPlaceKey(place), event: { type: "retried" } });
    }
    load(failed);
  }

  return { states, retry };
}

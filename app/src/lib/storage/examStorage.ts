import { parseExamCalendar } from "../../exams/examCalendar";
import { examPlaceKey, type ExamPlace } from "../../exams/examPlace";
import type { ExamCalendar } from "../api/exams";
import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/**
 * The key of the last calendar received for a course. Each course has its own, so saving one never
 * replaces another.
 */
export function examCopyKey(place: ExamPlace): string {
  return `hub.exams.${examPlaceKey(place)}`;
}

/** Reads the copy of a calendar. Nothing stored, or nothing readable, gives `null`. */
export function loadExamCopy(store: KeyValueStore, place: ExamPlace): Promise<ExamCalendar | null> {
  return loadStoredJson(store, examCopyKey(place), parseExamCalendar, null);
}

/** Writes the copy of a calendar, in place of the one before. */
export function saveExamCopy(
  store: KeyValueStore,
  place: ExamPlace,
  calendar: ExamCalendar,
): Promise<void> {
  return saveStoredJson(store, examCopyKey(place), calendar);
}

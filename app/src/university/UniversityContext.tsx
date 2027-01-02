import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { BackendResult, FetchFunction } from "../lib/api/dataSource";
import {
  loadUniversity,
  type DegreeCourse,
  type Department,
  type University,
} from "../lib/api/universities";
import type { KeyValueStore } from "../lib/storage/keyValueStore";
import { saveUniversity } from "../lib/storage/universityStorage";
import { backendAddress } from "../settings/backendAddress";
import { useSettings } from "../settings/SettingsContext";
import { chosenCourse, chosenDepartment } from "./choice";
import { INITIAL_CONNECTION, nextConnection, type Connection } from "./connection";

type UniversityContextValue = {
  /** The chosen university, or `null` when none is chosen or its data is not on the device yet. */
  university: University | null;
  department: Department | null;
  /** The chosen course. `null` also when the department has none. */
  course: DegreeCourse | null;
  /** Whether the backend answered the last request for the chosen university. */
  connection: Connection;
  /** Whether the message about an unreachable backend is open. */
  messageOpen: boolean;
  openMessage: () => void;
  closeMessage: () => void;
  /** Asks the backend for the current data of the chosen university. */
  refresh: () => Promise<void>;
  /**
   * Chooses a university from data just loaded from the backend, with a department and a course.
   * The course is `null` for a department without courses.
   */
  choose: (university: University, departmentId: string, courseId: string | null) => void;
  /** Changes the department and the course, or only the course, inside the chosen university. */
  changeCourse: (departmentId: string, courseId: string | null) => void;
};

// Without a provider, as in the tests of single components, no university is chosen and changes
// are ignored.
const UniversityContext = createContext<UniversityContextValue>({
  university: null,
  department: null,
  course: null,
  connection: "unknown",
  messageOpen: false,
  openMessage: () => {},
  closeMessage: () => {},
  refresh: async () => {},
  choose: () => {},
  changeCourse: () => {},
});

type UniversityProviderProps = {
  /** The copy read from the store at start. */
  initial: University | null;
  store: KeyValueStore;
  /** Replaces the global `fetch`, so tests never reach the network. */
  fetchFunction?: FetchFunction;
  children: ReactNode;
};

/**
 * Shares the chosen university with every screen. The copy on the device is shown at once, and
 * the backend is asked for the current data in the background, which replaces the copy.
 */
export function UniversityProvider({
  initial,
  store,
  fetchFunction,
  children,
}: UniversityProviderProps) {
  const { settings, updateSettings } = useSettings();
  const { universityId } = settings;
  const address = backendAddress(settings);
  const [copy, setCopy] = useState(initial);
  const [state, dispatch] = useReducer(nextConnection, INITIAL_CONNECTION);
  const lastRequest = useRef(0);

  // The copy and the settings are stored apart: a copy of another university is not used.
  const university = copy !== null && copy.id === universityId ? copy : null;
  const department = university && chosenDepartment(university, settings);
  const course = department && chosenCourse(department, settings);

  function keepCopy(next: University) {
    setCopy(next);
    // A failed save is not shown: the data still applies until the app is closed.
    saveUniversity(store, next).catch(() => {});
  }

  function receive(result: BackendResult<University>) {
    // Any error counts as a failure, also one the backend gave itself, such as a university that
    // left its index: the saved copy is then the only data the student has, and the icon of the
    // backend is the sign that it may be old.
    if (result.source === "error") {
      dispatch({ type: "failed", hasCopy: university !== null });
      return;
    }
    keepCopy(result.data);
    dispatch({ type: "answered" });
  }

  async function refresh(): Promise<void> {
    lastRequest.current += 1;
    const request = lastRequest.current;
    if (universityId === null) {
      return;
    }
    if (university === null) {
      dispatch({ type: "waiting" });
    }
    await loadUniversity(address, universityId, fetchFunction).then((result) => {
      // An answer is old when a newer request has started, for example for another university.
      if (request === lastRequest.current) {
        receive(result);
      }
    });
  }

  function choose(next: University, departmentId: string, courseId: string | null) {
    // The data is newer than any answer still on its way, and shows that the backend answers.
    lastRequest.current += 1;
    receive({ source: "backend", data: next });
    updateSettings({ universityId: next.id, departmentId, degreeCourseId: courseId });
  }

  function changeCourse(departmentId: string, courseId: string | null) {
    updateSettings({ departmentId, degreeCourseId: courseId });
  }

  const refreshInBackground = useEffectEvent(() => void refresh());

  // At start, and again when the university or the address of the backend changes.
  useEffect(() => {
    refreshInBackground();
  }, [universityId, address]);

  return (
    <UniversityContext
      value={{
        university,
        department,
        course,
        connection: state.connection,
        messageOpen: state.messageOpen,
        openMessage: () => dispatch({ type: "messageOpened" }),
        closeMessage: () => dispatch({ type: "messageClosed" }),
        refresh,
        choose,
        changeCourse,
      }}
    >
      {children}
    </UniversityContext>
  );
}

/** The chosen university, the state of the connection and the functions that change them. */
export function useUniversity(): UniversityContextValue {
  return use(UniversityContext);
}

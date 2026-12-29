/** Whether the backend answers, and when the user is told that it does not. */

/** `unknown` until the first request ends, and while a request is the only way to get the data. */
export type Connection = "unknown" | "reached" | "unreachable";

export type ConnectionState = {
  connection: Connection;
  messageOpen: boolean;
  /** Whether the message has already opened by itself: it does so once for each opening. */
  announced: boolean;
};

export type ConnectionEvent =
  /** A request started and the device has no saved data to show meanwhile. */
  | { type: "waiting" }
  | { type: "answered" }
  /** `hasCopy`: whether the device has saved data to show in place of the answer. */
  | { type: "failed"; hasCopy: boolean }
  | { type: "messageOpened" }
  | { type: "messageClosed" };

export const INITIAL_CONNECTION: ConnectionState = {
  connection: "unknown",
  messageOpen: false,
  announced: false,
};

/**
 * The state after an event. The message says that the saved data is shown, so it opens by itself
 * only when there is a copy, and only at the first failure. An answer closes it.
 */
export function nextConnection(state: ConnectionState, event: ConnectionEvent): ConnectionState {
  switch (event.type) {
    case "waiting":
      return { ...state, connection: "unknown" };
    case "answered":
      return { ...state, connection: "reached", messageOpen: false };
    case "failed": {
      const announce = event.hasCopy && !state.announced;
      return {
        connection: "unreachable",
        messageOpen: state.messageOpen || announce,
        announced: state.announced || announce,
      };
    }
    case "messageOpened":
      return { ...state, messageOpen: true };
    case "messageClosed":
      return { ...state, messageOpen: false };
  }
}

import {
  INITIAL_CONNECTION,
  nextConnection,
  type ConnectionEvent,
  type ConnectionState,
} from "./connection";

const failedWithCopy: ConnectionEvent = { type: "failed", hasCopy: true };

/** The state after a first failure with a copy: the message is open. */
const announced: ConnectionState = {
  connection: "unreachable",
  messageOpen: true,
  announced: true,
};

/** The same state after the user pressed "OK". */
const dismissed: ConnectionState = { ...announced, messageOpen: false };

describe("nextConnection", () => {
  it.each<[string, ConnectionState, ConnectionEvent, ConnectionState]>([
    ["opens the message at the first failure", INITIAL_CONNECTION, failedWithCopy, announced],
    [
      "does not open it without a copy to show",
      INITIAL_CONNECTION,
      { type: "failed", hasCopy: false },
      { connection: "unreachable", messageOpen: false, announced: false },
    ],
    ["does not open it again at a later failure", dismissed, failedWithCopy, dismissed],
    ["keeps it open when a retry fails", announced, failedWithCopy, announced],
    [
      "closes it when the backend answers",
      announced,
      { type: "answered" },
      { connection: "reached", messageOpen: false, announced: true },
    ],
    ["closes it when the user asks", announced, { type: "messageClosed" }, dismissed],
    [
      "is unknown again while the data can only come from the backend",
      { ...INITIAL_CONNECTION, connection: "unreachable" },
      { type: "waiting" },
      INITIAL_CONNECTION,
    ],
    ["opens it when the user asks", dismissed, { type: "messageOpened" }, announced],
  ])("%s", (_case, state, event, expected) => {
    // act
    const next = nextConnection(state, event);

    // assert
    expect(next).toEqual(expected);
  });
});

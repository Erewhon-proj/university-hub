import { NOTHING_YET, nextCopyState, type CopyEvent, type CopyState } from "./copyState";

describe("nextCopyState", () => {
  const withCopy: CopyState<string> = { data: "copy", status: "loading" };
  const current: CopyState<string> = { data: "answer", status: "current" };
  const copyRead: CopyEvent<string> = { type: "copyRead", data: "copy" };

  it.each<{
    name: string;
    state: CopyState<string>;
    event: CopyEvent<string>;
    expected: CopyState<string>;
  }>([
    { name: "shows the copy", state: NOTHING_YET, event: copyRead, expected: withCopy },
    {
      name: "shows a copy read after the failure",
      state: { data: null, status: "failed" },
      event: copyRead,
      expected: { data: "copy", status: "failed" },
    },
    {
      name: "ignores a copy read after the answer",
      state: current,
      event: copyRead,
      expected: current,
    },
    {
      name: "replaces the copy with the answer",
      state: withCopy,
      event: { type: "answered", data: "answer" },
      expected: current,
    },
    {
      name: "keeps the copy after a failure",
      state: withCopy,
      event: { type: "failed" },
      expected: { data: "copy", status: "failed" },
    },
    {
      name: "keeps the copy of data that is no longer served",
      state: withCopy,
      event: { type: "notServed" },
      expected: { data: "copy", status: "notServed" },
    },
    {
      name: "keeps the copy while it tries again",
      state: { data: "copy", status: "failed" },
      event: { type: "retried" },
      expected: withCopy,
    },
    {
      name: "forgets the data of before when the page opens",
      state: current,
      event: { type: "opened" },
      expected: NOTHING_YET,
    },
  ])("$name", ({ state, event, expected }) => {
    // act
    const next = nextCopyState(state, event);

    // assert
    expect(next).toEqual(expected);
  });
});

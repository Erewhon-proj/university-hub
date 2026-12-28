import { goBack, type BackNavigator } from "./goBack";

describe("goBack", () => {
  it.each([
    ["the previous page when there is one", true, 1, []],
    ["Home when there is no history", false, 0, [["/"]]],
  ])("goes to %s", (_case, hasHistory, backCalls, replaceCalls) => {
    // arrange
    const back = jest.fn();
    const replace = jest.fn();
    const navigator: BackNavigator = { canGoBack: () => hasHistory, back, replace };

    // act
    goBack(navigator);

    // assert
    expect(back).toHaveBeenCalledTimes(backCalls);
    expect(replace.mock.calls).toEqual(replaceCalls);
  });
});

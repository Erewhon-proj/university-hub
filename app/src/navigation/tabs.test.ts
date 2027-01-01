import { moduleTabs, tabRoutes } from "./tabs";

describe("the tabs", () => {
  it("give the Spotted module its route, its label and its icon", () => {
    // act
    const tab = moduleTabs.spotted;

    // assert
    expect(tab).toEqual({
      route: "spotted",
      href: "/spotted",
      labelKey: "spotted",
      icon: "eye-outline",
    });
    expect(tabRoutes).toContainEqual({ name: "spotted", href: "/spotted" });
  });
});

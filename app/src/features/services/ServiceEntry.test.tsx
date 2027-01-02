import { fireEvent, render, screen } from "@testing-library/react-native";
import { Animated, StyleSheet } from "react-native";

import { makeService } from "../../testing/sampleCatalogue";
import { withSettings } from "../../testing/withSettings";
import { PRESSED_SCALE } from "../../ui/animation";
import { ServiceEntry } from "./ServiceEntry";

describe("ServiceEntry", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(["list", "grid"] as const)(
    "shrinks the whole card in the %s while its open area is pressed",
    async (layout) => {
      // arrange
      const spring = jest.spyOn(Animated, "spring");
      await render(
        withSettings(
          <ServiceEntry
            service={makeService({ name: { it: "Portale", en: "Portal" } })}
            layout={layout}
            starred={false}
            locked={false}
            onOpen={() => {}}
            onStar={() => {}}
            onInfo={() => {}}
          />,
        ),
      );

      // act
      await fireEvent(screen.getByRole("button", { name: /^Portale/ }), "pressIn");

      // assert
      expect(spring).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: PRESSED_SCALE }),
      );
      const card = StyleSheet.flatten(screen.getByTestId("service-card").props.style);
      expect(card.transform).toEqual([{ scale: expect.anything() }]);
    },
  );
});

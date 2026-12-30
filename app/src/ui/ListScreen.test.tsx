import { render, screen } from "@testing-library/react-native";
import { FlatList, Text } from "react-native";

import { withSafeArea } from "../testing/withSafeArea";
import { ListScreen } from "./ListScreen";

describe("ListScreen", () => {
  it("shows the title as a header, the fixed header and the list", async () => {
    // act
    await render(
      withSafeArea(
        <ListScreen title="News" header={<Text>Cerca</Text>}>
          <FlatList data={["Prima", "Seconda"]} renderItem={({ item }) => <Text>{item}</Text>} />
        </ListScreen>,
      ),
    );

    // assert
    expect(screen.getByRole("header", { name: "News" })).toBeTruthy();
    expect(screen.getByText("Cerca")).toBeTruthy();
    expect(screen.getByText("Seconda")).toBeTruthy();
  });
});

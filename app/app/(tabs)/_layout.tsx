import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { StyleSheet } from "react-native";

import { BarPlaces } from "../../src/navigation/BarPlaces";
import { TabBar } from "../../src/navigation/TabBar";
import { tabRoutes } from "../../src/navigation/tabs";

// Tabs reads its routes from the triggers written here, so they are written here and not inside
// TabBar. They are never drawn: the routes stay the same while the places of the bar change, and
// BarPlaces draws the buttons, which switch tabs through the same names.
export default function TabsLayout() {
  return (
    // Back goes to the page seen before, such as Services after opening Channels from it, not
    // always to Home, the first tab.
    <Tabs options={{ backBehavior: "history" }}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <TabBar>
          {tabRoutes.map((route) => (
            <TabTrigger
              key={route.name}
              name={route.name}
              href={route.href}
              style={styles.hidden}
            />
          ))}
          <BarPlaces />
        </TabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  // Without it the slot grows with its screen on web, so the page never scrolls.
  slot: { flexShrink: 1 },
  hidden: { display: "none" },
});

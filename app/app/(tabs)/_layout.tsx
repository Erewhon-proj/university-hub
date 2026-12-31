import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { StyleSheet } from "react-native";

import { TabBar } from "../../src/navigation/TabBar";
import { TabButton } from "../../src/navigation/TabButton";
import { tabs } from "../../src/navigation/tabs";

// Tabs reads its triggers from this JSX, so they are written here and not inside TabBar.
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <TabBar>
          {/* Coming back to a tab opens its first page: a page left open could hold a search or a
              form that belongs to the degree course chosen before. */}
          {tabs.map((tab) => (
            <TabTrigger key={tab.route} name={tab.route} href={tab.href} resetOnFocus asChild>
              <TabButton tab={tab} />
            </TabTrigger>
          ))}
          {/* The profile and the contacts are routes of the tabs, so the tab bar stays visible on
              them. Their triggers are never drawn: these pages open from Home, and no tab is
              selected on them. The detail of a news item opens from the News list. */}
          <TabTrigger name="profile" href="/profile" style={styles.hidden} />
          <TabTrigger name="info" href="/info" style={styles.hidden} />
          <TabTrigger name="news-item" href="/news-item" style={styles.hidden} />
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

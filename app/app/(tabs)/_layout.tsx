import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";

import { TabBar } from "../../src/navigation/TabBar";
import { TabButton } from "../../src/navigation/TabButton";
import { tabs } from "../../src/navigation/tabs";

// Tabs reads its triggers from this JSX, so they are written here and not inside TabBar.
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot />
      <TabList asChild>
        <TabBar>
          {tabs.map((tab) => (
            <TabTrigger key={tab.route} name={tab.route} href={tab.href} asChild>
              <TabButton tab={tab} />
            </TabTrigger>
          ))}
        </TabBar>
      </TabList>
    </Tabs>
  );
}

import { Pressable, StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { addMonths, isInRange, monthGrid, type DayRange, type Month } from "./calendar";
import { fullDay, monthName, weekdayNames } from "./dates";
import { PressableScale } from "../../ui/PressableScale";

type MonthCalendarProps = {
  month: Month;
  onMonthChange: (month: Month) => void;
  range: DayRange;
  onDayPress: (day: string) => void;
};

/** One month, Monday first, where each day is a button and the picked range is highlighted. */
export function MonthCalendar({ month, onMonthChange, range, onDayPress }: MonthCalendarProps) {
  const texts = useTexts();
  const { language } = useSettings();
  const { colors } = useTheme();

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <MonthButton
          label={texts.news.calendar.previous}
          symbol="‹"
          onPress={() => onMonthChange(addMonths(month, -1))}
        />
        <Text role="heading" style={[styles.month, { color: colors.ink }]}>
          {monthName(month.year, month.month, language)}
        </Text>
        <MonthButton
          label={texts.news.calendar.next}
          symbol="›"
          onPress={() => onMonthChange(addMonths(month, 1))}
        />
      </View>
      <View style={styles.week}>
        {weekdayNames(language).map((name, index) => (
          <Text key={index} style={[styles.cell, styles.weekday, { color: colors.muted }]}>
            {name}
          </Text>
        ))}
      </View>
      {monthGrid(month).map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((day, column) => {
            if (day === null) {
              return <View key={column} style={styles.cell} />;
            }
            const picked = isInRange(range, day);
            return (
              <Pressable
                key={day}
                role="button"
                aria-label={fullDay(day, language)}
                aria-selected={picked}
                onPress={() => onDayPress(day)}
                style={[styles.cell, picked && { backgroundColor: colors.activeBackground }]}
              >
                <Text style={[styles.day, { color: picked ? colors.activeTint : colors.ink }]}>
                  {Number(day.slice(8))}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function MonthButton({
  label,
  symbol,
  onPress,
}: {
  label: string;
  symbol: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      role="button"
      aria-label={label}
      onPress={onPress}
      style={[styles.monthButton, { backgroundColor: colors.surface }]}
    >
      <Text style={[styles.month, { color: colors.ink }]}>{symbol}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  calendar: { gap: 4 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  month: { fontFamily: fontFamily.semiBold, fontSize: 17 },
  monthButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  week: { flexDirection: "row" },
  cell: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  weekday: { fontFamily: fontFamily.semiBold, fontSize: 13, textAlign: "center" },
  day: { fontFamily: fontFamily.regular, fontSize: 15 },
});

import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { monthOf, rangeAfterTap, type DayRange, type Month } from "./calendar";
import { RadioRow } from "./CheckRow";
import { MonthCalendar } from "./MonthCalendar";
import { useNews } from "./NewsContext";
import { ALL_TIME, dateOfDay, type Period } from "./periods";

type PeriodSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Today, where the calendar opens when no range is chosen. */
  now?: Date;
};

/** All the news, the last 7 or 30 days, or a range of days picked on a calendar. */
export function PeriodSheet({ visible, onClose, now = new Date() }: PeriodSheetProps) {
  const texts = useTexts();
  const { colors } = useTheme();
  const { filters, setFilters } = useNews();
  const { period } = filters;
  const chosen = period.kind === "range" ? { from: period.from, to: period.to } : null;
  // The range being picked, `null` when none is: the calendar then shows the chosen one. Both are
  // worked out from the filters, which are read from the phone after the sheet first appears.
  const [draft, setDraft] = useState<DayRange | null>(null);
  const [shownMonth, setShownMonth] = useState<Month | null>(null);
  const range = draft ?? chosen ?? { from: null, to: null };
  const month = shownMonth ?? monthOf(chosen ? dateOfDay(chosen.from) : now);

  function choose(next: Period) {
    setDraft(null);
    setShownMonth(null);
    setFilters({ ...filters, period: next });
  }

  function tap(day: string) {
    const next = rangeAfterTap(range, day);
    if (next.from !== null && next.to !== null) {
      setDraft(null);
      setFilters({ ...filters, period: { kind: "range", from: next.from, to: next.to } });
    } else {
      setDraft(next);
    }
  }

  const showCalendar = draft !== null || period.kind === "range";
  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle text={texts.news.filters.period} />
      <RadioRow
        label={texts.news.periods.all}
        checked={!showCalendar && period.kind === "all"}
        onPress={() => choose(ALL_TIME)}
      />
      {([7, 30] as const).map((days) => (
        <RadioRow
          key={days}
          label={days === 7 ? texts.news.periods.last7 : texts.news.periods.last30}
          checked={!showCalendar && period.kind === "lastDays" && period.days === days}
          onPress={() => choose({ kind: "lastDays", days })}
        />
      ))}
      <RadioRow
        label={texts.news.periods.range}
        checked={showCalendar}
        onPress={() => setDraft(range)}
      />
      {showCalendar && (
        <>
          <Text style={[styles.hint, { color: colors.muted }]}>
            {range.from === null || range.to !== null
              ? texts.news.calendar.pickFirst
              : texts.news.calendar.pickLast}
          </Text>
          <MonthCalendar
            month={month}
            onMonthChange={setShownMonth}
            range={range}
            onDayPress={tap}
          />
        </>
      )}
      <SheetButton primary label={texts.news.done} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hint: { fontFamily: fontFamily.regular, fontSize: 14 },
});

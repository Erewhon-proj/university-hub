import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useSettings } from "../../settings/SettingsContext";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { Sheet, SheetButton, SheetTitle } from "../../ui/Sheet";
import { useUniversity } from "../../university/UniversityContext";
import { CheckRow } from "./CheckRow";
import { useNews } from "./NewsContext";
import { selectionOf, sourceTree, toggleSource, type SourceNode } from "./sources";
import { PressableScale } from "../../ui/PressableScale";

type FilterSheetProps = { visible: boolean; onClose: () => void };

const CHECKED = { all: true, some: "mixed", none: false } as const;

/**
 * The tree of the sources: the university, the chosen department and its courses, then the
 * other departments, each opened with its arrow.
 */
export function SourceSheet({ visible, onClose }: FilterSheetProps) {
  const texts = useTexts();
  const { language } = useSettings();
  const { colors } = useTheme();
  const { university, department } = useUniversity();
  const { filters, setFilters } = useNews();
  // The labels of the departments opened in this sheet.
  const [opened, setOpened] = useState<string[]>([]);
  const tree =
    university && department ? sourceTree(university, department, language, texts.news) : [];

  function toggleOpen(label: string) {
    setOpened((current) =>
      current.includes(label) ? current.filter((other) => other !== label) : [...current, label],
    );
  }

  function rows(nodes: SourceNode[], depth: number): ReactNode[] {
    return nodes.flatMap((node) => {
      const key = `${depth} ${node.label}`;
      if (node.heading === true) {
        return [
          <Text key={key} role="heading" style={[styles.heading, { color: colors.muted }]}>
            {node.label}
          </Text>,
          ...rows(node.children, depth),
        ];
      }
      const open = node.closable !== true || opened.includes(node.label);
      const row = (
        <CheckRow
          label={node.label}
          depth={depth}
          checked={CHECKED[selectionOf(node, filters.sources)]}
          onPress={() => setFilters({ ...filters, sources: toggleSource(filters.sources, node) })}
        />
      );
      return [
        node.closable === true ? (
          <View key={key} style={styles.closable}>
            <View style={styles.grow}>{row}</View>
            <PressableScale
              role="button"
              aria-label={
                open
                  ? texts.news.closeDepartment(node.label)
                  : texts.news.openDepartment(node.label)
              }
              aria-expanded={open}
              onPress={() => toggleOpen(node.label)}
              style={[styles.arrow, { backgroundColor: colors.surface }]}
            >
              <Text style={[styles.arrowText, { color: colors.ink }]}>{open ? "▾" : "▸"}</Text>
            </PressableScale>
          </View>
        ) : (
          <View key={key}>{row}</View>
        ),
        ...(open ? rows(node.children, depth + 1) : []),
      ];
    });
  }

  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle text={texts.news.filters.source} />
      {rows(tree, 0)}
      <SheetButton primary label={texts.news.done} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: fontFamily.semiBold, fontSize: 14, marginTop: 8 },
  closable: { flexDirection: "row", alignItems: "center", gap: 8 },
  grow: { flex: 1 },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: { fontFamily: fontFamily.bold, fontSize: 18 },
});

import { useId, type ReactElement } from "react";
import { StyleSheet } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

import type { Theme } from "../theme/themes";
import { useTheme } from "../theme/useTheme";
import type { BundledCover } from "./cover";

type Palette = Theme["cover"];

// Every illustration is a flat scene on a 320 × 180 canvas, the 16:9 shape of the cover, in the
// style of the UI prototype: a sky that fades towards the horizon, then layers from far to near.
// Colours come by role from the theme, so the same scene is a day in Mattina and a night with
// lit windows in Notte.
//
// The whole scene always shows, sitting on the bottom edge. A frame wider than 16:9 (the cover of
// Home on a wide screen) shows more on each side: there the sky goes on, and the land of the scene
// repeats, mirrored, so its hills and shores join without a step.

/** How many copies of the land go on past each side of the canvas: enough for a very wide band. */
const SIDE_COPIES = 4;

/**
 * A scene in three parts, from back to front: the sky (sun and clouds) and the details are drawn
 * once, the land between them repeats on the sides. The land is drawn layer by layer, each layer
 * in every copy before the next one, so no copy covers the edge of its neighbour.
 */
type Scene = {
  Sky: (props: { c: Palette }) => ReactElement;
  /** The layers of the land, from back to front. */
  Land: (props: { c: Palette }) => ReactElement[];
  Details: (props: { c: Palette }) => ReactElement;
};

/** A grid of windows: `columns` × `rows` small rectangles from the top left corner (x, y). */
function Windows({
  x,
  y,
  columns,
  rows,
  c,
}: {
  x: number;
  y: number;
  columns: number;
  rows: number;
  c: Palette;
}) {
  const windows = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      windows.push(
        <Rect
          key={`${row}-${column}`}
          x={x + column * 10}
          y={y + row * 12}
          width={5}
          height={7}
          rx={1}
          fill={c.window}
        />,
      );
    }
  }
  return <G>{windows}</G>;
}

/** A round tree: a trunk and two crowns, the lighter one on top. */
function Tree({ x, y, size, c }: { x: number; y: number; size: number; c: Palette }) {
  return (
    <G>
      <Rect x={x - 1.5} y={y - size * 0.6} width={3} height={size * 0.6} fill={c.buildingShade} />
      <Ellipse cx={x} cy={y - size * 0.8} rx={size * 0.55} ry={size * 0.5} fill={c.tree} />
      <Ellipse
        cx={x - size * 0.12}
        cy={y - size * 0.9}
        rx={size * 0.35}
        ry={size * 0.28}
        fill={c.treeLight}
      />
    </G>
  );
}

/** A soft cloud of three overlapping ellipses. */
function Cloud({ x, y, c }: { x: number; y: number; c: Palette }) {
  return (
    <G fill={c.cloud}>
      <Ellipse cx={x} cy={y} rx={22} ry={8} />
      <Ellipse cx={x - 10} cy={y - 5} rx={10} ry={8} />
      <Ellipse cx={x + 6} cy={y - 8} rx={12} ry={10} />
    </G>
  );
}

/** Calm rolling hills under a large sun: the neutral default. */
const NEUTRAL: Scene = {
  Sky: ({ c }) => (
    <G>
      <Circle cx={240} cy={60} r={34} fill={c.sun} opacity={0.35} />
      <Circle cx={240} cy={60} r={22} fill={c.sun} />
      <Cloud x={84} y={46} c={c} />
    </G>
  ),
  Land: ({ c }) => [
    <Path key="0" d="M0 118 Q60 92 120 110 T240 102 T320 108 V180 H0 Z" fill={c.far} />,
    <Path key="1" d="M0 136 Q80 112 160 132 T320 126 V180 H0 Z" fill={c.mid} />,
    <Path key="2" d="M0 156 Q90 136 180 152 T320 148 V180 H0 Z" fill={c.near} />,
  ],
  Details: ({ c }) => (
    <G>
      <Tree x={58} y={150} size={18} c={c} />
      <Tree x={74} y={152} size={13} c={c} />
      <Tree x={268} y={148} size={16} c={c} />
    </G>
  ),
};

/** Countryside: mountains far away, striped fields, a farmhouse among trees. */
const HILLS: Scene = {
  Sky: ({ c }) => (
    <G>
      <Circle cx={66} cy={50} r={18} fill={c.sun} />
      <Cloud x={226} y={40} c={c} />
    </G>
  ),
  Land: ({ c }) => [
    <Path
      key="0"
      d="M0 112 L52 74 L92 100 L140 62 L196 104 L240 80 L320 114 V180 H0 Z"
      fill={c.far}
    />,
    <Path key="1" d="M0 130 Q70 108 150 124 T320 118 V180 H0 Z" fill={c.mid} />,
    <Path key="2" d="M0 150 Q100 128 200 146 T320 140 V180 H0 Z" fill={c.near} />,
  ],
  Details: ({ c }) => (
    <G>
      <G stroke={c.treeLight} strokeWidth={3} strokeLinecap="round" fill="none">
        <Path d="M20 166 Q100 146 190 160" />
        <Path d="M40 176 Q130 156 230 170" />
      </G>
      <Rect x={198} y={118} width={34} height={22} fill={c.building} />
      <Path d="M194 120 L215 104 L236 120 Z" fill={c.roof} />
      <Rect x={211} y={128} width={7} height={12} fill={c.buildingShade} />
      <Rect x={202} y={124} width={5} height={6} fill={c.window} />
      <Tree x={182} y={142} size={20} c={c} />
      <Tree x={250} y={140} size={16} c={c} />
      <Tree x={36} y={140} size={22} c={c} />
    </G>
  ),
};

/** A town: a skyline far away, then houses, a domed hall and a tower, with trees in front. */
const CITY: Scene = {
  Sky: ({ c }) => (
    <G>
      <Circle cx={262} cy={44} r={16} fill={c.sun} />
      <Cloud x={70} y={36} c={c} />
    </G>
  ),
  Land: ({ c }) => [
    <G key="0" fill={c.far}>
      <Rect x={10} y={92} width={30} height={60} />
      <Rect x={44} y={80} width={22} height={72} />
      <Rect x={250} y={86} width={26} height={66} />
      <Rect x={280} y={96} width={34} height={56} />
    </G>,
    <Rect key="1" x={0} y={160} width={320} height={20} fill={c.ground} />,
  ],
  Details: ({ c }) => (
    <G>
      <Rect x={18} y={112} width={46} height={48} fill={c.building} />
      <Windows x={24} y={118} columns={4} rows={3} c={c} />
      <Rect x={70} y={100} width={34} height={60} fill={c.buildingShade} />
      <Windows x={75} y={106} columns={3} rows={4} c={c} />
      <Rect x={124} y={112} width={72} height={48} fill={c.building} />
      <Rect x={132} y={102} width={56} height={10} fill={c.buildingShade} />
      <Path d="M138 102 C138 70 182 70 182 102 Z" fill={c.mid} />
      <Rect x={157} y={68} width={6} height={10} fill={c.building} />
      <Windows x={131} y={120} columns={7} rows={2} c={c} />
      <Rect x={214} y={84} width={20} height={76} fill={c.building} />
      <Path d="M212 84 L224 66 L236 84 Z" fill={c.roof} />
      <Windows x={219} y={92} columns={2} rows={5} c={c} />
      <Rect x={244} y={118} width={44} height={42} fill={c.buildingShade} />
      <Windows x={250} y={124} columns={4} rows={3} c={c} />
      <Tree x={112} y={166} size={18} c={c} />
      <Tree x={204} y={166} size={16} c={c} />
      <Tree x={300} y={166} size={20} c={c} />
    </G>
  ),
};

/** The coast: a low sun on the sea, a headland with a lighthouse, a sailing boat and a beach. */
const SEA: Scene = {
  Sky: ({ c }) => (
    <G>
      <Circle cx={214} cy={108} r={34} fill={c.sun} opacity={0.35} />
      <Circle cx={214} cy={108} r={22} fill={c.sun} />
      <Cloud x={92} y={44} c={c} />
      <Cloud x={276} y={58} c={c} />
    </G>
  ),
  Land: ({ c }) => [
    <Rect key="0" x={0} y={106} width={320} height={74} fill={c.water} />,
    <Path key="1" d="M0 84 Q30 78 52 92 L80 112 Q96 122 92 128 Q50 124 0 130 Z" fill={c.mid} />,
    <Path key="2" d="M0 84 Q30 78 52 92 L60 98 Q30 90 0 96 Z" fill={c.near} />,
    <Path key="3" d="M180 180 Q240 158 320 164 V180 Z" fill={c.ground} />,
  ],
  Details: ({ c }) => (
    <G>
      <G stroke={c.waterLight} strokeWidth={2.5} strokeLinecap="round" fill="none">
        <Path d="M150 122 Q160 118 170 122 T190 122" />
        <Path d="M220 132 Q232 128 244 132 T268 132" />
        <Path d="M120 146 Q134 142 148 146 T176 146" />
        <Path d="M240 156 Q254 152 268 156 T296 156" />
      </G>
      <Rect x={30} y={62} width={10} height={24} fill={c.building} />
      <Path d="M28 62 L35 52 L42 62 Z" fill={c.roof} />
      <Rect x={32} y={66} width={6} height={4} fill={c.window} />
      <Path d="M158 138 H190 L184 146 H164 Z" fill={c.buildingShade} />
      <Path d="M174 136 V108 L192 136 Z" fill={c.cloud} />
      <Path d="M172 136 V114 L160 136 Z" fill={c.building} />
    </G>
  ),
};

const SCENES: Record<BundledCover, Scene> = {
  neutral: NEUTRAL,
  hills: HILLS,
  city: CITY,
  sea: SEA,
};

/** How far each copy of the land reaches over its neighbour, so no thin line shows between them. */
const OVERLAP = 1;

/**
 * Where the copy `index` of the land goes: copy 0 is the canvas itself, the others sit side by
 * side, every second one mirrored, so each copy meets its neighbour with the same edge.
 */
export function landCopy(index: number): string {
  const shift = -Math.sign(index) * OVERLAP * Math.abs(index);
  return index % 2 === 0
    ? `translate(${index * 320 + shift} 0)`
    : `translate(${(index + 1) * 320 + shift} 0) scale(-1 1)`;
}

const LAND_COPIES = Array.from({ length: 2 * SIDE_COPIES + 1 }, (_, i) => i - SIDE_COPIES);

/** A bundled cover, filling its parent. It is decoration, hidden from screen readers. */
export function CoverArt({ cover }: { cover: BundledCover }) {
  const { cover: palette } = useTheme();
  const { Sky, Land, Details } = SCENES[cover];
  // On web every drawing lands in the same page, so each one needs its own gradient id: a shared
  // one would point at the first drawing, which may sit in a hidden tab and paint nothing.
  // React ids hold characters that `url(#…)` does not accept, so only letters, digits, _ and - stay.
  const skyId = `cover-sky-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <Svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax meet"
      // Without a size the web takes the height from the shape of the canvas, not from the frame.
      width="100%"
      height="100%"
      style={StyleSheet.absoluteFill}
      aria-hidden
      testID={`cover-art-${cover}`}
    >
      <Defs>
        <LinearGradient id={skyId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="180">
          <Stop offset="0" stopColor={palette.skyTop} />
          <Stop offset="1" stopColor={palette.skyBottom} />
        </LinearGradient>
      </Defs>
      <Rect
        x={-320 * SIDE_COPIES}
        y={-320}
        width={320 * (2 * SIDE_COPIES + 1)}
        height={500}
        fill={`url(#${skyId})`}
      />
      <Sky c={palette} />
      {Land({ c: palette }).map((layer) =>
        LAND_COPIES.map((index) => (
          <G key={`${layer.key}-${index}`} transform={landCopy(index)}>
            {layer}
          </G>
        )),
      )}
      <Details c={palette} />
    </Svg>
  );
}

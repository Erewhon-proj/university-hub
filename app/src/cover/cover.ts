/**
 * The cover of Home: which ones exist, what is stored, which one to show, and how an own image is
 * cropped to the size of the cover.
 */

/** The covers drawn for the app. "neutral" is the default. */
export const BUNDLED_COVERS = ["neutral", "hills", "city", "sea"] as const;

export type BundledCover = (typeof BUNDLED_COVERS)[number];

/** A bundled cover, or "own" for the image the user picked. */
export type CoverChoice = BundledCover | "own";

/** What is stored: the choice, and the own image, kept even when a bundled cover is chosen. */
export type CoverState = { choice: CoverChoice; image: string | null };

export const DEFAULT_COVER: CoverState = { choice: "neutral", image: null };

/** The start of an own image, stored as a JPEG data URI so it works the same on every platform. */
export const JPEG_DATA_PREFIX = "data:image/jpeg;base64,";

/** The shape of the cover, wide, and the size an own image is reduced to. */
export const COVER_ASPECT = 16 / 9;
export const COVER_SIZE = { width: 1280, height: 720 };

/** The largest share of the screen height that the cover of Home takes, on a wide screen. */
export const COVER_MAX_SCREEN_SHARE = 0.4;

/** The cover to draw: a bundled one, or the own image. */
export type ShownCover = { kind: "bundled"; cover: BundledCover } | { kind: "own"; image: string };

/** The part of an image to keep, in whole pixels. */
export type CropRect = { originX: number; originY: number; width: number; height: number };

function isCoverChoice(value: unknown): value is CoverChoice {
  return value === "own" || BUNDLED_COVERS.some((cover) => cover === value);
}

function isJpegDataUri(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(JPEG_DATA_PREFIX);
}

/** Reads a stored cover. Each field is checked on its own: an invalid one takes its default. */
export function parseCover(raw: unknown): CoverState {
  if (typeof raw !== "object" || raw === null) {
    return DEFAULT_COVER;
  }
  const stored = raw as Record<string, unknown>;
  return {
    choice: isCoverChoice(stored.choice) ? stored.choice : DEFAULT_COVER.choice,
    image: isJpegDataUri(stored.image) ? stored.image : DEFAULT_COVER.image,
  };
}

/** The cover to draw. An own choice whose image is missing shows the neutral cover. */
export function shownCover(state: CoverState): ShownCover {
  if (state.choice !== "own") {
    return { kind: "bundled", cover: state.choice };
  }
  return state.image === null
    ? { kind: "bundled", cover: "neutral" }
    : { kind: "own", image: state.image };
}

/**
 * The widest centred part of an image with the shape of the cover. A wider image loses its sides,
 * a taller one its top and bottom.
 */
export function centerCrop(width: number, height: number): CropRect {
  if (width / height > COVER_ASPECT) {
    const cropWidth = Math.round(height * COVER_ASPECT);
    return { originX: Math.floor((width - cropWidth) / 2), originY: 0, width: cropWidth, height };
  }
  const cropHeight = Math.round(width / COVER_ASPECT);
  return { originX: 0, originY: Math.floor((height - cropHeight) / 2), width, height: cropHeight };
}

/**
 * The height of the cover of Home on a screen of this size: the 16:9 shape, but never more than
 * a share of the screen height, so on a wide screen the cover is a band and the page stays in view.
 */
export function coverHeight(screenWidth: number, screenHeight: number): number {
  return Math.round(Math.min(screenWidth / COVER_ASPECT, screenHeight * COVER_MAX_SCREEN_SHARE));
}

/**
 * Where the info sheet can stop, as a share of the window: a quarter, half and three quarters.
 * The sheet drops from the top, so a drag down opens it more and a drag up closes it.
 */
export const INFO_SHEET_STOPS = [0.25, 0.5, 0.75] as const;

export type InfoSheetStop = (typeof INFO_SHEET_STOPS)[number];

/** The share of the window the sheet opens at. */
export const FIRST_STOP: InfoSheetStop = INFO_SHEET_STOPS[0];

const LAST_STOP: InfoSheetStop = INFO_SHEET_STOPS[INFO_SHEET_STOPS.length - 1];

/** A finger faster than this, in points per millisecond, flings the sheet to the next stop. */
export const FLING_VELOCITY = 0.5;

/** A sheet let go below this share of the window closes, even with no fling. */
export const CLOSE_BELOW = 0.15;

/** The share of the window a drag shows, kept between closed and the last stop. */
export function clampShare(share: number): number {
  return Math.min(Math.max(share, 0), LAST_STOP);
}

/**
 * Where the sheet goes when the finger lets it go at `share` of the window, moving at `velocity`
 * points per millisecond (more than zero is down). A fling goes to the next stop in its
 * direction, and up from the first stop closes the sheet. A slow release goes to the nearest
 * stop, or closes the sheet when it is let go near the top.
 */
export function settleShare(share: number, velocity: number): InfoSheetStop | "closed" {
  if (velocity > FLING_VELOCITY) {
    return INFO_SHEET_STOPS.find((stop) => stop > share) ?? LAST_STOP;
  }
  if (velocity < -FLING_VELOCITY) {
    return [...INFO_SHEET_STOPS].reverse().find((stop) => stop < share) ?? "closed";
  }
  if (share < CLOSE_BELOW) {
    return "closed";
  }
  return nearestStop(share);
}

/** The stop after `stop`, for "Show more", or the last stop when it is already there. */
export function nextStop(stop: InfoSheetStop): InfoSheetStop {
  return INFO_SHEET_STOPS.find((candidate) => candidate > stop) ?? LAST_STOP;
}

/** Whether the sheet has room for more than the summary at `stop`. */
export function showsDetails(stop: InfoSheetStop): boolean {
  return stop > FIRST_STOP;
}

function nearestStop(share: number): InfoSheetStop {
  return INFO_SHEET_STOPS.reduce((nearest, stop) =>
    Math.abs(stop - share) < Math.abs(nearest - share) ? stop : nearest,
  );
}

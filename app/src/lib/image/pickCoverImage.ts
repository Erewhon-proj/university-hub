import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { launchImageLibraryAsync } from "expo-image-picker";

import { centerCrop, COVER_SIZE, JPEG_DATA_PREFIX } from "../../cover/cover";

/** How picking an image ended: with the cropped image, cancelled, or failed. */
export type PickResult =
  { kind: "picked"; image: string } | { kind: "cancelled" } | { kind: "failed" };

/**
 * Lets the user pick an image from the gallery (on web, a file), keeps its centre in the shape of
 * the cover and reduces it to the size of the cover. The image comes back as a JPEG data URI, which
 * can be stored and shown the same way on Android, iOS and web.
 */
export async function pickCoverImage(): Promise<PickResult> {
  try {
    // No editing in the picker: on iOS it only crops to a square, and web has no editor.
    const result = await launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    if (result.canceled) {
      return { kind: "cancelled" };
    }
    const asset = result.assets[0];
    // The system can leave the size at 0, and then there is no centre to keep.
    if (asset === undefined || asset.width === 0 || asset.height === 0) {
      return { kind: "failed" };
    }
    const context = ImageManipulator.manipulate(asset.uri)
      .crop(centerCrop(asset.width, asset.height))
      .resize(COVER_SIZE);
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
    return saved.base64 === undefined
      ? { kind: "failed" }
      : { kind: "picked", image: JPEG_DATA_PREFIX + saved.base64 };
  } catch {
    // A picker or an image that fails leaves the cover as it was: the screen says so.
    return { kind: "failed" };
  }
}

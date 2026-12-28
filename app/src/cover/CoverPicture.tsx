import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { COVER_ASPECT, shownCover, type CoverState } from "./cover";
import { CoverArt } from "./CoverArt";

type CoverPictureProps = {
  cover: CoverState;
  style?: StyleProp<ViewStyle>;
  /** A fixed height, for a frame of any width. Without it the frame has the 16:9 shape. */
  height?: number;
};

/**
 * A cover, the bundled illustration or the own image, in the 16:9 shape or at a given height.
 * The own image fills the frame and loses what does not fit.
 */
export function CoverPicture({ cover, style, height }: CoverPictureProps) {
  const shown = shownCover(cover);
  const size = height === undefined ? styles.shape : { height };
  return (
    <View style={[styles.frame, size, style]}>
      {shown.kind === "bundled" ? (
        <CoverArt cover={shown.cover} />
      ) : (
        <Image
          source={{ uri: shown.image }}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
          aria-hidden
          testID="cover-image"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "hidden" },
  shape: { aspectRatio: COVER_ASPECT },
});

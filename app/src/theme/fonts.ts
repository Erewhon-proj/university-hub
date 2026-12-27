import {
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_600SemiBold,
  SchibstedGrotesk_700Bold,
} from "@expo-google-fonts/schibsted-grotesk";

/** The font files to load when the app starts. */
export const fonts = {
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_600SemiBold,
  SchibstedGrotesk_700Bold,
};

/** Font family names for styles, so that no style repeats them. */
export const fontFamily = {
  regular: "SchibstedGrotesk_400Regular",
  semiBold: "SchibstedGrotesk_600SemiBold",
  bold: "SchibstedGrotesk_700Bold",
} as const satisfies Record<string, keyof typeof fonts>;

// mobile/src/theme/finovaTheme.js
import { Platform, StatusBar } from "react-native";

export const TOP_INSET =
  Platform.OS === "android" ? (StatusBar.currentHeight || 28) + 10 : 54;

export const TAB_BAR_OFFSET = Platform.OS === "ios" ? 114 : 102;

export const FONT = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
};

export const FINOVA = {
  // Canvas & Surfaces
  canvas: "#F6F7F6",
  card: "#FFFFFF",
  surfaceMuted: "#F2F4F2",
  surfaceSubtle: "#EAECEA",

  // Ambient Botanical Green Wash (Finova Header)
  greenDeep: "#4A8236",
  greenPrimary: "#5F9848",
  greenMid: "#7DB265",
  greenSoft: "#EDF5E9",

  // Deep Obsidian (Primary CTAs, Hero Card, Active Pill)
  obsidian: "#131514",
  obsidianSoft: "#1E211F",
  obsidianBorder: "rgba(255, 255, 255, 0.10)",

  // Subtle PickleMatch Accents (used sparingly)
  lime: "#84CC16",
  limeDeep: "#4D7C0F",
  limeSoft: "#F1F8E6",

  // Typography
  text: "#121513",
  textSecondary: "#4B534E",
  textMuted: "#747D77",
  textSubtle: "#9CA49F",

  // Hairline Borders
  border: "rgba(18, 21, 19, 0.055)",
  borderStrong: "rgba(18, 21, 19, 0.11)",

  // Glass Overlays (on top of green ambient header)
  glass: "rgba(255, 255, 255, 0.18)",
  glassStrong: "rgba(255, 255, 255, 0.28)",
  glassBorder: "rgba(255, 255, 255, 0.25)",

  // Semantics
  amber: "#C97A12",
  amberBg: "#FDF6EB",
  indigo: "#4F46E5",
  indigoBg: "#EEF2FF",
  danger: "#D93838",
  dangerBg: "#FEF3F2",
  dangerBorder: "#FECDCA",
  star: "#F59E0B",
};

export const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: "#131514",
    shadowOpacity: 0.045,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  android: {
    elevation: 2,
  },
});

export const FLOAT_SHADOW = Platform.select({
  ios: {
    shadowColor: "#131514",
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
  },
  android: {
    elevation: 8,
  },
});
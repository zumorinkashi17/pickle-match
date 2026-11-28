// mobile/src/components/AmbientHeader.js
import React from "react";
import { View, StyleSheet } from "react-native";
import { FINOVA, TOP_INSET } from "../theme/finovaTheme";

const BAND_COUNT = 22;
const BANDS = Array.from({ length: BAND_COUNT }, (_, i) => {
  const t = i / (BAND_COUNT - 1);
  // Smooth ease-out curve from rich botanical green into transparent
  const alpha = Number(Math.max(0, Math.pow(1 - t, 1.75) * 0.96).toFixed(3));
  return { key: i, alpha };
});

export function AmbientWash({ height = 310, style }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.washContainer, { height }, style]}
    >
      {BANDS.map((band) => (
        <View
          key={band.key}
          style={{
            flex: 1,
            backgroundColor: `rgba(93, 150, 70, ${band.alpha})`,
          }}
        />
      ))}
    </View>
  );
}

export function AmbientHeader({ children, style, compact = false }) {
  return (
    <View style={[styles.headerOuter, compact && styles.headerCompact, style]}>
      <AmbientWash height={compact ? 210 : 260} />
      <View style={styles.headerContent}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  washContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
  },
  limeOrb: {
    position: "absolute",
    top: -40,
    right: -30,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: "rgba(163, 230, 53, 0.20)",
  },
  headerOuter: {
    backgroundColor: FINOVA.canvas,
    paddingTop: TOP_INSET,
    paddingHorizontal: 18,
    paddingBottom: 16,
    overflow: "hidden",
    zIndex: 5,
  },
  headerCompact: {
    paddingBottom: 12,
  },
  headerContent: {
    zIndex: 2,
  },
});

export default AmbientHeader;
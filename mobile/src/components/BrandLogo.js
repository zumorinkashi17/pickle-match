// mobile/src/components/BrandLogo.js
import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import { FINOVA, FONT } from "../theme/finovaTheme";

const LOGO_MARK = require("../../assets/logo-mark.png");

export function BrandMark({ size = 32, style }) {
  return (
    <Image
      source={LOGO_MARK}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
    />
  );
}

export function BrandLogo({
  tone = "light",
  size = 22,
  showWordmark = true,
  uppercase = false,
}) {
  const textColor =
    tone === "light"
      ? "#FFFFFF"
      : tone === "subtle"
        ? FINOVA.textMuted
        : FINOVA.text;

  const iconSize = Math.max(30, Math.round(size * 1.45));

  return (
    <View style={styles.row}>
      <BrandMark size={iconSize} />
      {showWordmark && (
        <Text
          style={[
            styles.wordmark,
            {
              color: textColor,
              fontSize: Math.round(size * 0.9),
              letterSpacing: uppercase ? 1.4 : -0.5,
            },
          ]}
        >
          {uppercase ? "PICKLEMATCH" : "PickleMatch"}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  wordmark: {
    fontFamily: FONT.semibold,
  },
});

export default BrandLogo;
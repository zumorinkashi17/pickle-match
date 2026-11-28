// mobile/src/components/CourtPreviewImage.js
import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const COLORS = {
  dark: "#0f172a",
  darkElevated: "#1e293b",
  border: "#e2e8f0",
  lime: "#84cc16",
  limeBg: "#f7fee7",
  textSubtle: "#94a3b8",
};

function getValidCoords(court) {
  if (
    !court ||
    court.latitude == null ||
    court.longitude == null ||
    court.latitude === "" ||
    court.longitude === ""
  ) {
    return null;
  }
  const lat = Number(court.latitude);
  const lng = Number(court.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function buildStreetViewUrl(court, { width = 640, height = 320 } = {}) {
  const apiKey =
    process.env.EXPO_PUBLIC_GOOGLE_STREETVIEW_API_KEY ||
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const coords = getValidCoords(court);

  if (!apiKey || !coords) return null;

  const params = [
    `size=${width}x${height}`,
    `location=${coords.lat},${coords.lng}`,
    "fov=90",
    "pitch=5",
    "radius=120",
    "source=outdoor",
    "return_error_code=true",
    `key=${encodeURIComponent(apiKey)}`,
  ].join("&");

  return `https://maps.googleapis.com/maps/api/streetview?${params}`;
}

export default function CourtPreviewImage({
  court,
  height = 132,
  style,
  compact = false,
}) {
  const uri = useMemo(
    () =>
      buildStreetViewUrl(court, {
        width: 640,
        height: compact ? 240 : 320,
      }),
    [court?.id, court?.latitude, court?.longitude, compact]
  );

  const [loading, setLoading] = useState(Boolean(uri));
  const [failed, setFailed] = useState(!uri);

  // Reset image state when switching from one pin to another
  useEffect(() => {
    setLoading(Boolean(uri));
    setFailed(!uri);
  }, [uri]);

  if (!uri || failed) {
    return (
      <View style={[styles.fallbackWrap, { height }, style]}>
        <View style={styles.fallbackBadge}>
          <Ionicons name="tennisball" size={compact ? 16 : 20} color={COLORS.lime} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.fallbackTitle} numberOfLines={1}>
            {court?.name || "Pickleball Court"}
          </Text>
          <Text style={styles.fallbackSub} numberOfLines={1}>
            Street View preview unavailable nearby
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.imageWrap, { height }, style]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setFailed(true);
        }}
      />

      {loading && (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="small" color={COLORS.lime} />
        </View>
      )}

      {!loading && (
        <View style={styles.tagPill}>
          <Ionicons name="eye-outline" size={11} color="#ffffff" />
          <Text style={styles.tagText}>Street View</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  imageWrap: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: COLORS.darkElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: "relative",
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.darkElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  tagPill: {
    position: "absolute",
    top: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  fallbackWrap: {
    width: "100%",
    borderRadius: 12,
    backgroundColor: COLORS.dark,
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  fallbackBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.darkElevated,
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  fallbackSub: {
    color: COLORS.textSubtle,
    fontSize: 11,
    marginTop: 2,
  },
});
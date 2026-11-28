// mobile/src/screens/VenuesScreen.js
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Platform,
  Linking,
  PermissionsAndroid,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { courtApi } from "../api";
import { useRealtime } from "../hooks/useRealtime";
import CourtPreviewImage from "../components/CourtPreviewImage";
import { AmbientHeader } from "../components/AmbientHeader";
import {
  FINOVA,
  FONT,
  TAB_BAR_OFFSET,
  CARD_SHADOW,
  FLOAT_SHADOW,
} from "../theme/finovaTheme";

const DEFAULT_REGION = {
  latitude: 10.3157,
  longitude: 123.8854,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

const CLEAN_MAP_STYLE = [
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  {
    featureType: "transit",
    elementType: "labels.icon",
    stylers: [{ visibility: "off" }],
  },
];

const COURT_SUBSCRIPTIONS = [{ table: "pickleball_courts" }];

function openDirections(court) {
  if (!court) return;
  const lat = Number(court.latitude);
  const lng = Number(court.longitude);
  const hasCoords =
    court.latitude != null &&
    court.longitude != null &&
    court.latitude !== "" &&
    court.longitude !== "" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng);
  const destination = hasCoords
    ? `${lat},${lng}`
    : encodeURIComponent([court.name, court.address].filter(Boolean).join(", "));

  const url = `[https://www.google.com/maps/dir/?api=1&destination=$](https://www.google.com/maps/dir/?api=1&destination=$){destination}`;
  Linking.openURL(url).catch((err) =>
    console.error("Failed to open maps:", err)
  );
}

export default function VenuesScreen({ navigation }) {
  const mapRef = useRef(null);
  const [courts, setCourts] = useState([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("map"); // "map" | "list"
  const [mapType, setMapType] = useState("hybrid"); // "hybrid" | "standard"
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [hasLocationPerm, setHasLocationPerm] = useState(false);
  const [userCoord, setUserCoord] = useState(null);

  useEffect(() => {
    (async () => {
      if (Platform.OS === "android") {
        try {
          const already = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );
          if (already) {
            setHasLocationPerm(true);
            return;
          }
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );
          setHasLocationPerm(granted === PermissionsAndroid.RESULTS.GRANTED);
        } catch (err) {
          console.warn("Location permission error:", err);
        }
      } else {
        setHasLocationPerm(true);
      }
    })();
  }, []);

  const loadCourts = useCallback(async (mode = "initial") => {
    if (mode === "initial") setLoading(true);
    else if (mode === "refresh") setRefreshing(true);

    try {
      const res = await courtApi.list({ limit: 200, status: "active" });
      const list = res?.courts ?? res?.data ?? (Array.isArray(res) ? res : []);
      setCourts(list);
    } catch (err) {
      console.error("Failed to load courts:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCourts("initial");
  }, [loadCourts]);

  const handleSilentReload = useCallback(() => {
    loadCourts("silent");
  }, [loadCourts]);

  useRealtime("venues-courts-live", COURT_SUBSCRIPTIONS, handleSilentReload, true);

  const filteredCourts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courts;
    return courts.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.address || "").toLowerCase().includes(q)
    );
  }, [courts, search]);

  const mappableCourts = useMemo(
    () =>
      filteredCourts
        .map((c) => {
          if (
            c.latitude == null ||
            c.longitude == null ||
            c.latitude === "" ||
            c.longitude === ""
          ) {
            return null;
          }
          const lat = Number(c.latitude);
          const lng = Number(c.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
          return { ...c, lat, lng };
        })
        .filter(Boolean),
    [filteredCourts]
  );

  const fitAllCourts = useCallback(() => {
    if (!mapRef.current || mappableCourts.length === 0) return;
    if (mappableCourts.length === 1) {
      mapRef.current.animateToRegion(
        {
          latitude: mappableCourts[0].lat,
          longitude: mappableCourts[0].lng,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        450
      );
      return;
    }

    mapRef.current.fitToCoordinates(
      mappableCourts.map((c) => ({ latitude: c.lat, longitude: c.lng })),
      {
        edgePadding: {
          top: 70,
          right: 50,
          bottom: selectedCourt ? 360 : 150,
          left: 50,
        },
        animated: true,
      }
    );
  }, [mappableCourts, selectedCourt]);

  const focusCourtOnMap = useCallback((court) => {
    const lat = Number(court.latitude);
    const lng = Number(court.longitude);
    setSelectedCourt(court);
    setViewMode("map");
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setTimeout(() => {
        mapRef.current?.animateToRegion(
          {
            latitude: lat,
            longitude: lng,
            latitudeDelta: 0.012,
            longitudeDelta: 0.012,
          },
          450
        );
      }, 100);
    }
  }, []);

  const centerOnUser = () => {
    if (userCoord && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: userCoord.latitude,
          longitude: userCoord.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        450
      );
    } else {
      fitAllCourts();
    }
  };

  const handleHostHere = (court) => {
    navigation?.navigate?.("Create", { preselectedCourt: court });
  };

  const renderCourt = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => focusCourtOnMap(item)}
      activeOpacity={0.9}
    >
      <View style={styles.cardTop}>
        <View style={styles.iconBox}>
          <Ionicons name="location-outline" size={18} color={FINOVA.obsidian} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.courtName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.courtAddress} numberOfLines={2}>
            {item.address || "Address not specified"}
          </Text>
        </View>
        <View style={styles.activeBadge}>
          <Text style={styles.activeBadgeText}>Active</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.directionsBtn}
          onPress={() => openDirections(item)}
          activeOpacity={0.85}
        >
          <Ionicons name="navigate" size={14} color="#FFFFFF" />
          <Text style={styles.directionsBtnText}>Directions</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryPillBtn}
          onPress={() => focusCourtOnMap(item)}
          activeOpacity={0.85}
        >
          <Ionicons name="map-outline" size={14} color={FINOVA.text} />
          <Text style={styles.secondaryPillText}>Map</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryPillBtn}
          onPress={() => handleHostHere(item)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={15} color={FINOVA.text} />
          <Text style={styles.secondaryPillText}>Host</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Finova Botanical-Green Ambient Header */}
      <AmbientHeader style={styles.headerWrap}>
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Courts</Text>
            <Text style={styles.subtitle}>
              {filteredCourts.length} active court
              {filteredCourts.length !== 1 ? "s" : ""} nearby
            </Text>
          </View>

          {/* Frosted Map / List Segmented Toggle */}
          <View style={styles.segmentWrap}>
            <TouchableOpacity
              style={[
                styles.segmentBtn,
                viewMode === "map" && styles.segmentBtnActive,
              ]}
              onPress={() => setViewMode("map")}
              activeOpacity={0.85}
            >
              <Ionicons name="map-outline" size={14} color="#FFFFFF" />
              <Text
                style={[
                  styles.segmentText,
                  viewMode === "map" && styles.segmentTextActive,
                ]}
              >
                Map
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.segmentBtn,
                viewMode === "list" && styles.segmentBtnActive,
              ]}
              onPress={() => setViewMode("list")}
              activeOpacity={0.85}
            >
              <Ionicons name="list-outline" size={14} color="#FFFFFF" />
              <Text
                style={[
                  styles.segmentText,
                  viewMode === "list" && styles.segmentTextActive,
                ]}
              >
                List
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Crisp White Pill Search Box */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={FINOVA.textSubtle} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search court name or address..."
            placeholderTextColor={FINOVA.textSubtle}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={17}
                color={FINOVA.textSubtle}
              />
            </TouchableOpacity>
          )}
        </View>
      </AmbientHeader>

      {/* Main Content */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
          <Text style={styles.loadingText}>Loading pickleball courts...</Text>
        </View>
      ) : viewMode === "map" ? (
        <View style={styles.mapWrap}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={StyleSheet.absoluteFill}
            initialRegion={DEFAULT_REGION}
            mapType={mapType}
            customMapStyle={
              mapType === "standard" ? CLEAN_MAP_STYLE : undefined
            }
            showsUserLocation={hasLocationPerm}
            showsMyLocationButton={false}
            showsCompass={false}
            onMapReady={fitAllCourts}
            onUserLocationChange={(e) => {
              const coord = e.nativeEvent?.coordinate;
              if (coord) setUserCoord(coord);
            }}
            onPress={() => setSelectedCourt(null)}
          >
            {mappableCourts.map((court) => {
              const isSelected = selectedCourt?.id === court.id;
              return (
                <Marker
                  key={`${court.id}-${isSelected ? "sel" : "def"}`}
                  coordinate={{ latitude: court.lat, longitude: court.lng }}
                  onPress={(e) => {
                    e.stopPropagation();
                    focusCourtOnMap(court);
                  }}
                  tracksViewChanges={false}
                  zIndex={isSelected ? 10 : 1}
                >
                  <View
                    style={[
                      styles.pinOuter,
                      isSelected && styles.pinOuterSelected,
                    ]}
                  >
                    <Ionicons
                      name="tennisball"
                      size={isSelected ? 15 : 13}
                      color={isSelected ? FINOVA.lime : FINOVA.obsidian}
                    />
                  </View>
                </Marker>
              );
            })}
          </MapView>

          {/* Floating Map Controls */}
          <View style={styles.fabStack}>
            <TouchableOpacity
              style={styles.fabBtn}
              onPress={() =>
                setMapType((t) => (t === "standard" ? "hybrid" : "standard"))
              }
              activeOpacity={0.85}
            >
              <Ionicons
                name={mapType === "standard" ? "layers-outline" : "map-outline"}
                size={19}
                color={FINOVA.obsidian}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.fabBtn}
              onPress={fitAllCourts}
              activeOpacity={0.85}
            >
              <Ionicons name="scan-outline" size={19} color={FINOVA.obsidian} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.fabBtn}
              onPress={centerOnUser}
              activeOpacity={0.85}
            >
              <Ionicons name="locate" size={19} color={FINOVA.greenDeep} />
            </TouchableOpacity>
          </View>

          {/* Selected Court Floating Preview Card (Above Floating Tab Bar) */}
          {selectedCourt ? (
            <View style={styles.floatingCard}>
              <CourtPreviewImage
                court={selectedCourt}
                height={124}
                style={{ marginBottom: 12 }}
              />

              <View style={styles.floatingHeader}>
                <View style={styles.iconBox}>
                  <Ionicons
                    name="location-outline"
                    size={18}
                    color={FINOVA.obsidian}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.courtName} numberOfLines={1}>
                    {selectedCourt.name}
                  </Text>
                  <Text style={styles.courtAddress} numberOfLines={2}>
                    {selectedCourt.address || "Address not specified"}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedCourt(null)}
                  hitSlop={10}
                >
                  <Ionicons name="close" size={20} color={FINOVA.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.floatingActions}>
                <TouchableOpacity
                  style={styles.directionsBtn}
                  onPress={() => openDirections(selectedCourt)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="navigate" size={15} color="#FFFFFF" />
                  <Text style={styles.directionsBtnText}>Directions</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryPillBtn}
                  onPress={() => handleHostHere(selectedCourt)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="add" size={16} color={FINOVA.text} />
                  <Text style={styles.secondaryPillText}>Host Session</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.mapHintPill}>
              <Ionicons name="hand-left-outline" size={13} color={FINOVA.lime} />
              <Text style={styles.mapHintText}>
                Tap a pin to view court details
              </Text>
            </View>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredCourts}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={renderCourt}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCourts("refresh")}
              tintColor={FINOVA.greenPrimary}
              colors={[FINOVA.greenPrimary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons
                  name="location-outline"
                  size={24}
                  color={FINOVA.obsidian}
                />
              </View>
              <Text style={styles.emptyTitle}>No courts found</Text>
              <Text style={styles.emptyText}>
                {search.trim()
                  ? "No pickleball courts match your search."
                  : "There are no active courts listed right now."}
              </Text>
              {search.trim() ? (
                <TouchableOpacity
                  style={styles.emptyBtn}
                  onPress={() => setSearch("")}
                >
                  <Text style={styles.emptyBtnText}>Clear Search</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: FINOVA.canvas },
  headerWrap: {
    borderBottomWidth: 1,
    borderBottomColor: FINOVA.border,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  title: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 22,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: FONT.regular,
    color: "rgba(255, 255, 255, 0.82)",
    fontSize: 12,
    marginTop: 1,
  },
  segmentWrap: {
    flexDirection: "row",
    backgroundColor: FINOVA.glass,
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
  },
  segmentBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  segmentBtnActive: {
    backgroundColor: FINOVA.obsidian,
  },
  segmentText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.88)",
  },
  segmentTextActive: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 11 : 6,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderWidth: 1,
    borderColor: FINOVA.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  mapWrap: { flex: 1, position: "relative" },
  pinOuter: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.lime,
    borderWidth: 2.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  pinOuterSelected: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: FINOVA.obsidian,
    borderColor: FINOVA.lime,
    borderWidth: 2.5,
  },
  fabStack: {
    position: "absolute",
    top: 14,
    right: 14,
    gap: 9,
  },
  fabBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderWidth: 1,
    borderColor: FINOVA.border,
    alignItems: "center",
    justifyContent: "center",
    ...CARD_SHADOW,
  },
  mapHintPill: {
    position: "absolute",
    bottom: TAB_BAR_OFFSET - 6,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(19, 21, 20, 0.88)",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  mapHintText: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 12,
  },
  floatingCard: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: TAB_BAR_OFFSET - 8,
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: FINOVA.border,
    ...FLOAT_SHADOW,
  },
  floatingHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },
  floatingActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  listContent: {
    padding: 16,
    paddingBottom: TAB_BAR_OFFSET,
    flexGrow: 1,
  },
  card: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 17,
    ...CARD_SHADOW,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  courtName: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.25,
  },
  courtAddress: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
    marginTop: 3,
    lineHeight: 18,
  },
  activeBadge: {
    backgroundColor: FINOVA.greenSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  activeBadgeText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.greenDeep,
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  directionsBtn: {
    flex: 1.3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 11,
    borderRadius: 999,
  },
  directionsBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: "#FFFFFF",
  },
  secondaryPillBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: FINOVA.surfaceMuted,
    borderWidth: 1,
    borderColor: FINOVA.border,
    paddingVertical: 11,
    borderRadius: 999,
  },
  secondaryPillText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.text,
  },
  emptyCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 28,
    alignItems: "center",
    marginTop: 8,
    ...CARD_SHADOW,
  },
  emptyIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: FONT.semibold,
    fontSize: 16,
    color: FINOVA.text,
  },
  emptyText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
    textAlign: "center",
    marginTop: 5,
  },
  emptyBtn: {
    marginTop: 15,
    backgroundColor: FINOVA.obsidian,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
  },
  emptyBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: "#FFFFFF",
  },
});
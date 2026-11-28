// mobile/src/screens/BrowseSessionsScreen.js
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Modal,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Platform,
  Linking,
  PermissionsAndroid,
  Dimensions,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { sessionApi } from "../api";
import { useRealtime } from "../hooks/useRealtime";
import SessionCard from "../components/SessionCard";
import CourtPreviewImage from "../components/CourtPreviewImage";
import { AmbientHeader } from "../components/AmbientHeader";
import { formatDate, formatTime } from "../utils/format";
import {
  FINOVA,
  FONT,
  TAB_BAR_OFFSET,
  CARD_SHADOW,
  FLOAT_SHADOW,
} from "../theme/finovaTheme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const MULTI_CARD_WIDTH = SCREEN_WIDTH - 64;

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

const SKILL_OPTIONS = [
  { value: "", label: "All Levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

const FORMAT_OPTIONS = [
  { value: "", label: "Any Format" },
  { value: "singles", label: "Singles" },
  { value: "doubles", label: "Doubles" },
  { value: "mixed", label: "Mixed Doubles" },
  { value: "open_play", label: "Open Play" },
];

const BROWSE_SUBSCRIPTIONS = [
  { table: "sessions" },
  { table: "session_participants" },
];

function formatTagLabel(value, fallback = "") {
  if (!value) return fallback;
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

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

function getSpotsLabel(session) {
  const max = Number(session?.max_players);
  if (!Number.isFinite(max) || max <= 0) return null;
  const joined =
    session.confirmed_count ??
    session.accepted_count ??
    session.participant_count ??
    (Array.isArray(session.participants)
      ? session.participants.filter(
          (p) =>
            p.status === "approved" ||
            p.status === "accepted" ||
            p.status === "confirmed"
        ).length
      : null);

  if (joined != null && Number.isFinite(Number(joined))) {
    return `${Number(joined)}/${max} players`;
  }
  return `Max ${max} players`;
}

function openDirections(court) {
  if (!court) return;
  const coords = getValidCoords(court);
  const destination = coords
    ? `${coords.lat},${coords.lng}`
    : encodeURIComponent([court.name, court.address].filter(Boolean).join(", "));

  const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
  Linking.openURL(url).catch((err) =>
    console.error("Failed to open maps:", err)
  );
}

export default function BrowseSessionsScreen({ navigation }) {
  const mapRef = useRef(null);
  const pageRef = useRef(1);

  const [sessions, setSessions] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });

  // View & Map states
  const [viewMode, setViewMode] = useState("map"); // "map" | "list"
  const [mapType, setMapType] = useState("hybrid"); // "hybrid" | "standard"
  const [selectedCourtId, setSelectedCourtId] = useState(null);
  const [hasLocationPerm, setHasLocationPerm] = useState(false);
  const [userCoord, setUserCoord] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [skillLevel, setSkillLevel] = useState("");
  const [playingFormat, setPlayingFormat] = useState("");
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Request location permission on Android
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

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const activeFilterCount =
    (debouncedSearch ? 1 : 0) + (skillLevel ? 1 : 0) + (playingFormat ? 1 : 0);

  const fetchSessions = useCallback(
    async (pageNum = 1, mode = "initial") => {
      if (mode === "initial") setLoading(true);
      else if (mode === "refresh") setRefreshing(true);
      else if (mode === "more") setLoadingMore(true);

      const pageLimit = viewMode === "map" ? 50 : 12;

      try {
        const queryParams = { page: pageNum, limit: pageLimit };
        if (debouncedSearch) queryParams.search = debouncedSearch;
        if (skillLevel) queryParams.skill_level = skillLevel;
        if (playingFormat) queryParams.playing_format = playingFormat;

        const response = await sessionApi.list(queryParams);
        const list = response?.data ?? [];
        const meta = response?.pagination ?? {
          total: list.length,
          page: pageNum,
          limit: pageLimit,
          totalPages: 1,
        };

        pageRef.current = meta.page;
        setPagination(meta);
        setSessions((prev) => (pageNum === 1 ? list : [...prev, ...list]));
      } catch (error) {
        console.error("Failed to load sessions:", error);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [debouncedSearch, skillLevel, playingFormat, viewMode]
  );

  // Refetch from page 1 whenever filters or viewMode change
  useEffect(() => {
    fetchSessions(1, "initial");
  }, [fetchSessions]);

  // Realtime silent refresh
  const handleSilentReload = useCallback(() => {
    fetchSessions(1, "silent");
  }, [fetchSessions]);

  useRealtime(
    "browse-sessions-live",
    BROWSE_SUBSCRIPTIONS,
    handleSilentReload,
    true
  );

  // Group sessions by court for Map pins
  const courtGroups = useMemo(() => {
    const byCourt = new Map();

    sessions.forEach((session) => {
      const court = session.court;
      const coords = getValidCoords(court);
      if (!court?.id || !coords) return;

      const key = String(court.id);
      if (!byCourt.has(key)) {
        byCourt.set(key, {
          court,
          lat: coords.lat,
          lng: coords.lng,
          sessions: [],
        });
      }
      byCourt.get(key).sessions.push(session);
    });

    return Array.from(byCourt.values());
  }, [sessions]);

  const selectedGroup = useMemo(() => {
    if (!selectedCourtId) return null;
    return (
      courtGroups.find((g) => String(g.court.id) === String(selectedCourtId)) ||
      null
    );
  }, [courtGroups, selectedCourtId]);

  const fitAllMarkers = useCallback(() => {
    if (!mapRef.current || courtGroups.length === 0) return;

    if (courtGroups.length === 1) {
      mapRef.current.animateToRegion(
        {
          latitude: courtGroups[0].lat,
          longitude: courtGroups[0].lng,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        450
      );
      return;
    }

    mapRef.current.fitToCoordinates(
      courtGroups.map((g) => ({ latitude: g.lat, longitude: g.lng })),
      {
        edgePadding: {
          top: 70,
          right: 50,
          bottom: selectedGroup ? 380 : 150,
          left: 50,
        },
        animated: true,
      }
    );
  }, [courtGroups, selectedGroup]);

  const focusCourtGroup = useCallback((group) => {
    if (!group) return;
    setSelectedCourtId(String(group.court.id));
    setTimeout(() => {
      mapRef.current?.animateToRegion(
        {
          latitude: group.lat,
          longitude: group.lng,
          latitudeDelta: 0.014,
          longitudeDelta: 0.014,
        },
        420
      );
    }, 60);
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
      fitAllMarkers();
    }
  };

  const handleLoadMore = () => {
    if (loading || loadingMore || refreshing) return;
    if (pagination.page >= pagination.totalPages) return;
    fetchSessions(pagination.page + 1, "more");
  };

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSkillLevel("");
    setPlayingFormat("");
  };

  const renderMapSessionCard = (item, isMulti) => {
    const cost = item.estimated_cost_per_player;
    const costLabel =
      cost != null && Number(cost) > 0
        ? `₱${Number(cost).toFixed(0)}`
        : "Free";
    const spotsLabel = getSpotsLabel(item);
    const skillLabel = item.skill_level
      ? formatTagLabel(
          item.skill_level === "all" ? "All Levels" : item.skill_level
        )
      : null;
    const formatLabel = item.playing_format
      ? formatTagLabel(item.playing_format)
      : null;

    return (
      <View
        style={[
          styles.deckSessionCard,
          isMulti && { width: MULTI_CARD_WIDTH },
        ]}
      >
        <View style={styles.deckTopRow}>
          <Text style={styles.deckSessionTitle} numberOfLines={1}>
            {item.session_title}
          </Text>
          <Text style={styles.costText}>{costLabel}</Text>
        </View>

        {/* Badges */}
        <View style={styles.deckBadgeRow}>
          {skillLabel ? (
            <View style={styles.badgeSoft}>
              <Text style={styles.badgeSoftText}>{skillLabel}</Text>
            </View>
          ) : null}
          {formatLabel ? (
            <View style={styles.badgeMuted}>
              <Text style={styles.badgeMutedText}>{formatLabel}</Text>
            </View>
          ) : null}
          {spotsLabel ? (
            <View style={styles.badgeMuted}>
              <Text style={styles.badgeMutedText}>{spotsLabel}</Text>
            </View>
          ) : null}
        </View>

        {/* Schedule */}
        <View style={styles.deckMetaRow}>
          <Ionicons
            name="calendar-outline"
            size={13}
            color={FINOVA.textSubtle}
          />
          <Text style={styles.deckMetaText} numberOfLines={1}>
            {formatDate(item.session_date)} · {formatTime(item.start_time)} -{" "}
            {formatTime(item.end_time)}
          </Text>
        </View>

        {/* Footer CTA */}
        <View style={styles.deckFooter}>
          <Text style={styles.deckHostText} numberOfLines={1}>
            {item.organizer?.display_name
              ? `Host · ${item.organizer.display_name}`
              : "Open Pickleball Session"}
          </Text>
          <TouchableOpacity
            style={styles.joinBtn}
            onPress={() =>
              navigation?.navigate?.("SessionDetails", { sessionId: item.id })
            }
            activeOpacity={0.85}
          >
            <Text style={styles.joinBtnText}>View & Join</Text>
            <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyCard}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="search-outline" size={24} color={FINOVA.obsidian} />
        </View>
        <Text style={styles.emptyTitle}>No sessions found</Text>
        <Text style={styles.emptyText}>
          {activeFilterCount > 0
            ? "No sessions match your current filters."
            : "There are no open sessions available right now."}
        </Text>
        {activeFilterCount > 0 ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleResetFilters}
            activeOpacity={0.85}
          >
            <Text style={styles.emptyActionText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => navigation?.navigate?.("Create")}
            activeOpacity={0.85}
          >
            <Text style={styles.emptyActionText}>Create a Session</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return <View style={{ height: 18 }} />;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
        <Text style={styles.footerLoaderText}>Loading more sessions...</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Finova Botanical-Green Ambient Header */}
      <AmbientHeader style={styles.headerWrap}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Find a Game</Text>
            <Text style={styles.subtitle}>
              {pagination.total} session{pagination.total !== 1 ? "s" : ""}{" "}
              available
            </Text>
          </View>

          <View style={styles.headerControls}>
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

            {/* Frosted Filter Icon Button */}
            <TouchableOpacity
              style={[
                styles.filterIconBtn,
                playingFormat && styles.filterBtnActive,
              ]}
              onPress={() => setFilterModalVisible(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="options-outline" size={18} color="#FFFFFF" />
              {playingFormat ? <View style={styles.filterCornerDot} /> : null}
            </TouchableOpacity>
          </View>
        </View>

        {/* Crisp White Pill Search Input */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={FINOVA.textSubtle} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by title, court, or city..."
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

        {/* Quick Skill-Level Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {SKILL_OPTIONS.map((opt) => {
            const selected = skillLevel === opt.value;
            return (
              <TouchableOpacity
                key={opt.label}
                style={[styles.chip, selected && styles.chipActive]}
                onPress={() => setSkillLevel(opt.value)}
                activeOpacity={0.85}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextActive]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </AmbientHeader>

      {/* Active Filter Summary Bar (List mode only) */}
      {viewMode === "list" && activeFilterCount > 0 && (
        <View style={styles.activeFiltersBar}>
          <Text style={styles.activeFiltersText}>
            Showing filtered results ({pagination.total})
          </Text>
          <TouchableOpacity onPress={handleResetFilters} hitSlop={8}>
            <Text style={styles.clearLink}>Clear all</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Main Content */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
          <Text style={styles.loadingText}>Finding open games...</Text>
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
            onMapReady={fitAllMarkers}
            onUserLocationChange={(e) => {
              const coord = e.nativeEvent?.coordinate;
              if (coord) setUserCoord(coord);
            }}
            onPress={() => setSelectedCourtId(null)}
          >
            {courtGroups.map((group) => {
              const isSelected =
                String(selectedCourtId) === String(group.court.id);
              const count = group.sessions.length;
              return (
                <Marker
                  key={`${group.court.id}-${isSelected ? "sel" : "def"}-${count}`}
                  coordinate={{ latitude: group.lat, longitude: group.lng }}
                  onPress={(e) => {
                    e.stopPropagation();
                    focusCourtGroup(group);
                  }}
                  tracksViewChanges={false}
                  zIndex={isSelected ? 10 : 1}
                >
                  <View
                    style={[
                      styles.gamePinPill,
                      isSelected && styles.gamePinPillSelected,
                    ]}
                  >
                    <Ionicons
                      name="tennisball"
                      size={13}
                      color={isSelected ? FINOVA.lime : FINOVA.obsidian}
                    />
                    <Text
                      style={[
                        styles.gamePinCount,
                        isSelected && styles.gamePinCountSelected,
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                </Marker>
              );
            })}
          </MapView>

          {/* Active Filters Pill on Map */}
          {activeFilterCount > 0 && (
            <TouchableOpacity
              style={styles.mapFilterResetPill}
              onPress={handleResetFilters}
              activeOpacity={0.85}
            >
              <Ionicons name="funnel" size={12} color="#FFFFFF" />
              <Text style={styles.mapFilterResetText}>
                {courtGroups.length} court{courtGroups.length !== 1 ? "s" : ""}{" "}
                · Clear
              </Text>
              <Ionicons name="close-circle" size={14} color={FINOVA.lime} />
            </TouchableOpacity>
          )}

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
              onPress={fitAllMarkers}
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

            <TouchableOpacity
              style={styles.fabBtn}
              onPress={() => fetchSessions(1, "refresh")}
              activeOpacity={0.85}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
              ) : (
                <Ionicons name="refresh" size={18} color={FINOVA.obsidian} />
              )}
            </TouchableOpacity>
          </View>

          {/* Bottom Floating Session Deck (Above Floating Tab Bar) */}
          {selectedGroup ? (
            <View style={styles.floatingDeckWrap}>
              {/* Court Street View Preview + Venue Header */}
              <View style={styles.deckCourtCard}>
                <CourtPreviewImage
                  court={selectedGroup.court}
                  height={92}
                  compact
                  style={{ marginBottom: 10 }}
                />
                <View style={styles.deckCourtRow}>
                  <View style={styles.deckCourtIcon}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={FINOVA.obsidian}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.deckCourtName} numberOfLines={1}>
                      {selectedGroup.court.name}
                    </Text>
                    <Text style={styles.deckCourtSub} numberOfLines={1}>
                      {selectedGroup.sessions.length} open game
                      {selectedGroup.sessions.length !== 1 ? "s" : ""}
                      {selectedGroup.court.address
                        ? ` · ${selectedGroup.court.address}`
                        : ""}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.deckDirBtn}
                    onPress={() => openDirections(selectedGroup.court)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="navigate" size={14} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setSelectedCourtId(null)}
                    hitSlop={10}
                  >
                    <Ionicons
                      name="close"
                      size={20}
                      color={FINOVA.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Single Card vs Swipeable Horizontal Deck */}
              {selectedGroup.sessions.length === 1 ? (
                <View style={styles.deckSingleWrap}>
                  {renderMapSessionCard(selectedGroup.sessions[0], false)}
                </View>
              ) : (
                <FlatList
                  data={selectedGroup.sessions}
                  keyExtractor={(item) => String(item.id)}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={MULTI_CARD_WIDTH + 10}
                  decelerationRate="fast"
                  contentContainerStyle={styles.deckMultiList}
                  ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
                  renderItem={({ item }) => renderMapSessionCard(item, true)}
                />
              )}
            </View>
          ) : courtGroups.length === 0 ? (
            <View style={styles.mapEmptyCard}>
              <Text style={styles.mapEmptyTitle}>
                No open games on the map
              </Text>
              <Text style={styles.mapEmptySub}>
                {activeFilterCount > 0
                  ? "Try clearing your filters or switching to List view."
                  : "Host a session to put the first game on the map."}
              </Text>
              <View style={styles.mapEmptyActions}>
                {activeFilterCount > 0 ? (
                  <TouchableOpacity
                    style={styles.mapEmptyBtn}
                    onPress={handleResetFilters}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.mapEmptyBtnText}>Clear Filters</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.mapEmptyBtn}
                    onPress={() => navigation?.navigate?.("Create")}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={15} color="#FFFFFF" />
                    <Text style={styles.mapEmptyBtnText}>Create Session</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ) : (
            <View style={styles.mapHintPill}>
              <Ionicons name="hand-left-outline" size={13} color={FINOVA.lime} />
              <Text style={styles.mapHintText}>
                Tap a pin to browse games at that court
              </Text>
            </View>
          )}
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <SessionCard
              session={item}
              showOrganizer
              onPress={() =>
                navigation?.navigate?.("SessionDetails", {
                  sessionId: item.id,
                })
              }
            />
          )}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchSessions(1, "refresh")}
              tintColor={FINOVA.greenPrimary}
              colors={[FINOVA.greenPrimary]}
            />
          }
        />
      )}

      {/* Playing Format & Skill Filter Modal */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setFilterModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.modalSheet}
            onPress={() => {}}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Sessions</Text>
              <TouchableOpacity
                onPress={() => setFilterModalVisible(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color={FINOVA.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSectionLabel}>PLAYING FORMAT</Text>
            <View style={styles.modalChipGrid}>
              {FORMAT_OPTIONS.map((opt) => {
                const selected = playingFormat === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[
                      styles.modalChip,
                      selected && styles.modalChipSelected,
                    ]}
                    onPress={() => setPlayingFormat(opt.value)}
                  >
                    <Text
                      style={[
                        styles.modalChipText,
                        selected && styles.modalChipTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.modalSectionLabel, { marginTop: 20 }]}>
              SKILL LEVEL
            </Text>
            <View style={styles.modalChipGrid}>
              {SKILL_OPTIONS.map((opt) => {
                const selected = skillLevel === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[
                      styles.modalChip,
                      selected && styles.modalChipSelected,
                    ]}
                    onPress={() => setSkillLevel(opt.value)}
                  >
                    <Text
                      style={[
                        styles.modalChipText,
                        selected && styles.modalChipTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={() => {
                  handleResetFilters();
                  setFilterModalVisible(false);
                }}
              >
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyBtn}
                onPress={() => setFilterModalVisible(false)}
              >
                <Text style={styles.applyBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FINOVA.canvas,
  },
  headerWrap: {
    paddingHorizontal: 0,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: FINOVA.border,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    marginBottom: 12,
    gap: 10,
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
  headerControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  filterIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: FINOVA.glass,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  filterBtnActive: {
    backgroundColor: FINOVA.obsidian,
    borderColor: FINOVA.obsidian,
  },
  filterCornerDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: FINOVA.lime,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 18,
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
  chipsRow: {
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 7,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.86)",
    borderWidth: 1,
    borderColor: FINOVA.border,
  },
  chipActive: {
    backgroundColor: FINOVA.obsidian,
    borderColor: FINOVA.obsidian,
  },
  chipText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textSecondary,
  },
  chipTextActive: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  activeFiltersBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  activeFiltersText: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  clearLink: {
    fontFamily: FONT.semibold,
    fontSize: 12,
    color: FINOVA.greenDeep,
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

  // Map View Styles
  mapWrap: {
    flex: 1,
    position: "relative",
  },
  gamePinPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minWidth: 46,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 17,
    backgroundColor: FINOVA.lime,
    borderWidth: 2.5,
    borderColor: "#FFFFFF",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.24,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  gamePinPillSelected: {
    height: 38,
    borderRadius: 19,
    backgroundColor: FINOVA.obsidian,
    borderColor: FINOVA.lime,
    borderWidth: 2.5,
  },
  gamePinCount: {
    fontFamily: FONT.bold,
    fontSize: 12,
    color: FINOVA.obsidian,
    fontVariant: ["tabular-nums"],
  },
  gamePinCountSelected: {
    color: "#FFFFFF",
  },
  mapFilterResetPill: {
    position: "absolute",
    top: 14,
    left: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: FINOVA.obsidian,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    ...FLOAT_SHADOW,
  },
  mapFilterResetText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: "#FFFFFF",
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
  mapEmptyCard: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: TAB_BAR_OFFSET - 6,
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: FINOVA.border,
    alignItems: "center",
    ...FLOAT_SHADOW,
  },
  mapEmptyTitle: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
  },
  mapEmptySub: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    textAlign: "center",
    marginTop: 4,
  },
  mapEmptyActions: {
    marginTop: 12,
  },
  mapEmptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: FINOVA.obsidian,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  mapEmptyBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 12,
    color: "#FFFFFF",
  },

  // Floating Bottom Session Deck
  floatingDeckWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: TAB_BAR_OFFSET - 8,
  },
  deckCourtCard: {
    marginHorizontal: 14,
    marginBottom: 8,
    padding: 11,
    backgroundColor: FINOVA.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: FINOVA.border,
    ...FLOAT_SHADOW,
  },
  deckCourtRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  deckCourtIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  deckCourtName: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
    letterSpacing: -0.25,
  },
  deckCourtSub: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    marginTop: 1,
  },
  deckDirBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.obsidian,
    alignItems: "center",
    justifyContent: "center",
  },
  deckSingleWrap: {
    paddingHorizontal: 14,
  },
  deckMultiList: {
    paddingHorizontal: 14,
  },
  deckSessionCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 15,
    ...FLOAT_SHADOW,
  },
  deckTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  deckSessionTitle: {
    flex: 1,
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.3,
  },
  costText: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
    fontVariant: ["tabular-nums"],
  },
  deckBadgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  badgeSoft: {
    backgroundColor: FINOVA.greenSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeSoftText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.greenDeep,
  },
  badgeMuted: {
    backgroundColor: FINOVA.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeMutedText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.textSecondary,
  },
  deckMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  deckMetaText: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    flex: 1,
  },
  deckFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  deckHostText: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  joinBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: FINOVA.obsidian,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
  },
  joinBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 12,
    color: "#FFFFFF",
  },

  // List View & Modal Styles
  listContent: {
    padding: 16,
    paddingBottom: TAB_BAR_OFFSET,
    flexGrow: 1,
  },
  footerLoader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 18,
  },
  footerLoaderText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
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
    lineHeight: 19,
  },
  emptyActionBtn: {
    marginTop: 16,
    backgroundColor: FINOVA.obsidian,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
  },
  emptyActionText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: "#FFFFFF",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(19, 21, 20, 0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: FINOVA.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 34 : 24,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: FINOVA.surfaceSubtle,
    alignSelf: "center",
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  modalTitle: {
    fontFamily: FONT.semibold,
    fontSize: 18,
    color: FINOVA.text,
    letterSpacing: -0.35,
  },
  modalSectionLabel: {
    fontFamily: FONT.semibold,
    fontSize: 11,
    color: FINOVA.textSubtle,
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  modalChipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  modalChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.card,
  },
  modalChipSelected: {
    borderColor: FINOVA.obsidian,
    backgroundColor: FINOVA.obsidian,
  },
  modalChipText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textSecondary,
  },
  modalChipTextSelected: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  modalFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    alignItems: "center",
  },
  resetBtnText: {
    fontFamily: FONT.medium,
    fontSize: 14,
    color: FINOVA.textSecondary,
  },
  applyBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: FINOVA.obsidian,
    alignItems: "center",
  },
  applyBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },
});
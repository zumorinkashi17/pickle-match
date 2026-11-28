// mobile/src/screens/VenuesScreen.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Platform,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { courtApi } from "../api";
import { useRealtime } from "../hooks/useRealtime";

const TOP_INSET =
  Platform.OS === "android" ? (StatusBar.currentHeight || 28) + 10 : 54;

const COLORS = {
  bg: "#f8fafc",
  card: "#ffffff",
  dark: "#0f172a",
  darkElevated: "#1e293b",
  mutedBg: "#f1f5f9",
  border: "#e2e8f0",
  text: "#0f172a",
  textMuted: "#64748b",
  textSubtle: "#94a3b8",
  lime: "#84cc16",
  limeHover: "#4d7c0f",
  limeBg: "#f7fee7",
};

const COURT_SUBSCRIPTIONS = [{ table: "pickleball_courts" }];

function openDirections(court) {
  if (!court) return;
  const hasCoords = court.latitude != null && court.longitude != null;
  const destination = hasCoords
    ? `${court.latitude},${court.longitude}`
    : encodeURIComponent([court.name, court.address].filter(Boolean).join(", "));

  const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
  Linking.openURL(url).catch((err) =>
    console.error("Failed to open maps:", err)
  );
}

export default function VenuesScreen({ navigation }) {
  const [courts, setCourts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCourt, setSelectedCourt] = useState(null);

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

  const renderCourt = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => setSelectedCourt(item)}
      activeOpacity={0.85}
    >
      <View style={styles.cardTop}>
        <View style={styles.iconBox}>
          <Ionicons name="location" size={20} color={COLORS.limeHover} />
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
          <Ionicons name="navigate-outline" size={15} color={COLORS.dark} />
          <Text style={styles.directionsBtnText}>Directions</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.hostBtn}
          onPress={() => navigation?.navigate?.("Create")}
          activeOpacity={0.85}
        >
          <Ionicons
            name="add-circle-outline"
            size={15}
            color={COLORS.text}
          />
          <Text style={styles.hostBtnText}>Host Here</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {/* Dark Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Pickleball Courts</Text>
        <Text style={styles.subtitle}>
          {filteredCourts.length} court{filteredCourts.length !== 1 ? "s" : ""} in
          our community database
        </Text>

        {/* Search Input */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSubtle} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search court name or address..."
            placeholderTextColor={COLORS.textSubtle}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={18}
                color={COLORS.textSubtle}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Courts List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.lime} />
          <Text style={styles.loadingText}>Loading pickleball courts...</Text>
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
              tintColor={COLORS.lime}
              colors={[COLORS.lime]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons
                  name="location-outline"
                  size={28}
                  color={COLORS.limeHover}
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

      {/* Court Details Modal */}
      <Modal
        visible={!!selectedCourt}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedCourt(null)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedCourt(null)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.modalSheet}
            onPress={() => {}}
          >
            {selectedCourt && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.iconBox}>
                    <Ionicons
                      name="location"
                      size={22}
                      color={COLORS.limeHover}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>{selectedCourt.name}</Text>
                    <Text style={styles.modalSub}>
                      {selectedCourt.address || "Address not specified"}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedCourt(null)}
                    hitSlop={8}
                  >
                    <Ionicons name="close" size={22} color={COLORS.textMuted} />
                  </TouchableOpacity>
                </View>

                {selectedCourt.latitude != null &&
                  selectedCourt.longitude != null && (
                    <View style={styles.coordsBox}>
                      <Ionicons
                        name="compass-outline"
                        size={16}
                        color={COLORS.textMuted}
                      />
                      <Text style={styles.coordsText}>
                        {Number(selectedCourt.latitude).toFixed(5)},{" "}
                        {Number(selectedCourt.longitude).toFixed(5)}
                      </Text>
                    </View>
                  )}

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.modalPrimaryBtn}
                    onPress={() => openDirections(selectedCourt)}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="navigate"
                      size={17}
                      color={COLORS.dark}
                    />
                    <Text style={styles.modalPrimaryText}>Get Directions</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modalSecondaryBtn}
                    onPress={() => {
                      setSelectedCourt(null);
                      navigation?.navigate?.("Create");
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="add-circle-outline"
                      size={17}
                      color={COLORS.text}
                    />
                    <Text style={styles.modalSecondaryText}>
                      Create Session
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.dark,
    paddingTop: TOP_INSET,
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  title: { color: "#ffffff", fontSize: 22, fontWeight: "800" },
  subtitle: { color: "#94a3b8", fontSize: 13, marginTop: 3, marginBottom: 14 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 11 : 6,
    borderRadius: 12,
    backgroundColor: COLORS.darkElevated,
    borderWidth: 1,
    borderColor: "#334155",
  },
  searchInput: { flex: 1, fontSize: 14, color: "#ffffff" },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: { fontSize: 14, color: COLORS.textMuted },
  listContent: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.limeBg,
    alignItems: "center",
    justifyContent: "center",
  },
  courtName: { fontSize: 15, fontWeight: "700", color: COLORS.text },
  courtAddress: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 3,
    lineHeight: 18,
  },
  activeBadge: {
    backgroundColor: COLORS.limeBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.limeHover,
  },
  cardActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  directionsBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.lime,
    paddingVertical: 10,
    borderRadius: 10,
  },
  directionsBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.dark },
  hostBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.mutedBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    borderRadius: 10,
  },
  hostBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.text },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: "center",
    marginTop: 12,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.limeBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: COLORS.text },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 6,
  },
  emptyBtn: {
    marginTop: 14,
    backgroundColor: COLORS.lime,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.dark },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 24,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: "700", color: COLORS.text },
  modalSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 3, lineHeight: 18 },
  coordsBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
    backgroundColor: COLORS.mutedBg,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  coordsText: { fontSize: 12, color: COLORS.textMuted, fontWeight: "500" },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 18 },
  modalPrimaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.lime,
    paddingVertical: 13,
    borderRadius: 12,
  },
  modalPrimaryText: { fontSize: 14, fontWeight: "700", color: COLORS.dark },
  modalSecondaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.mutedBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 13,
    borderRadius: 12,
  },
  modalSecondaryText: { fontSize: 14, fontWeight: "600", color: COLORS.text },
});
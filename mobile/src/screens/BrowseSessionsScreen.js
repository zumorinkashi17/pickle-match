// mobile/src/screens/BrowseSessionsScreen.js
import React, { useState, useEffect, useCallback, useRef } from "react";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { sessionApi } from "../api";
import { useRealtime } from "../hooks/useRealtime";
import SessionCard from "../components/SessionCard";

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
  danger: "#dc2626",
};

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

export default function BrowseSessionsScreen({ navigation }) {
  const [sessions, setSessions] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });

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

  const pageRef = useRef(1);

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

      try {
        const queryParams = { page: pageNum, limit: 12 };
        if (debouncedSearch) queryParams.search = debouncedSearch;
        if (skillLevel) queryParams.skill_level = skillLevel;
        if (playingFormat) queryParams.playing_format = playingFormat;

        const response = await sessionApi.list(queryParams);
        const list = response?.data ?? [];
        const meta = response?.pagination ?? {
          total: list.length,
          page: pageNum,
          limit: 12,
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
    [debouncedSearch, skillLevel, playingFormat]
  );

  // Refetch from page 1 whenever filters change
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

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyCard}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="search-outline" size={28} color={COLORS.limeHover} />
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
            <Ionicons name="close-circle-outline" size={17} color={COLORS.dark} />
            <Text style={styles.emptyActionText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => navigation?.navigate?.("Create")}
            activeOpacity={0.85}
          >
            <Ionicons name="add-circle-outline" size={17} color={COLORS.dark} />
            <Text style={styles.emptyActionText}>Create a Session</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return <View style={{ height: 24 }} />;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={COLORS.lime} />
        <Text style={styles.footerLoaderText}>Loading more sessions...</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {/* Dark Header + Search Bar */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>Find a Game</Text>
            <Text style={styles.subtitle}>
              {pagination.total} session{pagination.total !== 1 ? "s" : ""} available
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.filterBtn,
              playingFormat && styles.filterBtnActive,
            ]}
            onPress={() => setFilterModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={playingFormat ? COLORS.dark : "#ffffff"}
            />
            <Text
              style={[
                styles.filterBtnText,
                playingFormat && styles.filterBtnTextActive,
              ]}
            >
              Filters
            </Text>
            {playingFormat ? <View style={styles.filterDot} /> : null}
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSubtle} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by title, court, or city..."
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
      </View>

      {/* Active Filter Summary Bar */}
      {activeFilterCount > 0 && (
        <View style={styles.activeFiltersBar}>
          <Text style={styles.activeFiltersText}>
            Showing filtered results ({pagination.total})
          </Text>
          <TouchableOpacity onPress={handleResetFilters} hitSlop={8}>
            <Text style={styles.clearLink}>Clear all</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Sessions List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.lime} />
          <Text style={styles.loadingText}>Finding open games...</Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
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
              tintColor={COLORS.lime}
              colors={[COLORS.lime]}
            />
          }
        />
      )}

      {/* Playing Format Filter Modal */}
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
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Sessions</Text>
              <TouchableOpacity
                onPress={() => setFilterModalVisible(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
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
    backgroundColor: COLORS.bg,
  },
  header: {
    backgroundColor: COLORS.dark,
    paddingTop: TOP_INSET,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  title: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 13,
    marginTop: 2,
  },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.darkElevated,
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  filterBtnActive: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.lime,
  },
  filterBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  filterBtnTextActive: {
    color: COLORS.dark,
    fontWeight: "700",
  },
  filterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.dark,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 18,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 11 : 6,
    borderRadius: 12,
    backgroundColor: COLORS.darkElevated,
    borderWidth: 1,
    borderColor: "#334155",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#ffffff",
  },
  chipsRow: {
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.darkElevated,
    borderWidth: 1,
    borderColor: "#334155",
  },
  chipActive: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.lime,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#cbd5e1",
  },
  chipTextActive: {
    color: COLORS.dark,
    fontWeight: "700",
  },
  activeFiltersBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  activeFiltersText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: "500",
  },
  clearLink: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.limeHover,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  listContent: {
    padding: 16,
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
    fontSize: 13,
    color: COLORS.textMuted,
  },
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
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },
  emptyActionBtn: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.lime,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  emptyActionText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.dark,
  },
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
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  modalSectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textSubtle,
    letterSpacing: 0.6,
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
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  modalChipSelected: {
    borderColor: COLORS.lime,
    backgroundColor: COLORS.limeBg,
  },
  modalChipText: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.textMuted,
  },
  modalChipTextSelected: {
    color: COLORS.limeHover,
    fontWeight: "700",
  },
  modalFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  applyBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.lime,
    alignItems: "center",
  },
  applyBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.dark,
  },
});
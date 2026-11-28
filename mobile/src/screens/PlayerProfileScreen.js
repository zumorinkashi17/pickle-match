// mobile/src/screens/PlayerProfileScreen.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Modal,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { userApi, reportApi, imageUrl } from "../api";
import { useRealtime } from "../hooks/useRealtime";

const COLORS = {
  bg: "#f8fafc",
  card: "#ffffff",
  dark: "#0f172a",
  darkElevated: "#1e293b",
  mutedBg: "#f1f5f9",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  text: "#0f172a",
  textMuted: "#64748b",
  textSubtle: "#94a3b8",
  lime: "#84cc16",
  limeHover: "#4d7c0f",
  limeBg: "#f7fee7",
  amber: "#d97706",
  amberBg: "#fffbeb",
  indigo: "#4f46e5",
  indigoBg: "#eef2ff",
  danger: "#dc2626",
  dangerBg: "#fef2f2",
  dangerBorder: "#fecaca",
  star: "#f59e0b",
};

const SKILL_LEVELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
  all: "All Levels",
};

const SESSION_STATUS = {
  published: { label: "Open", bg: COLORS.limeBg, color: COLORS.limeHover },
  full: { label: "Full", bg: COLORS.amberBg, color: COLORS.amber },
  completed: { label: "Completed", bg: COLORS.indigoBg, color: COLORS.indigo },
  cancelled: { label: "Cancelled", bg: COLORS.dangerBg, color: COLORS.danger },
  draft: { label: "Draft", bg: COLORS.mutedBg, color: COLORS.textMuted },
};

function formatDate(value, options) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, options);
}

function RatingStars({ rating = 0, size = 15 }) {
  const numeric = Number(rating) || 0;
  return (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) => {
        const iconName =
          numeric >= star
            ? "star"
            : numeric >= star - 0.5
              ? "star-half"
              : "star-outline";
        return (
          <Ionicons
            key={star}
            name={iconName}
            size={size}
            color={numeric >= star - 0.5 ? COLORS.star : COLORS.borderStrong}
          />
        );
      })}
    </View>
  );
}

function Avatar({ path, size = 64 }) {
  const uri = imageUrl(path);
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  }
  return (
    <View
      style={[
        styles.avatarFallback,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Ionicons name="person" size={size * 0.48} color={COLORS.textSubtle} />
    </View>
  );
}

function ActivityRow({ session, isFirst, onPress }) {
  const status = SESSION_STATUS[session.status] || {
    label: session.status,
    bg: COLORS.mutedBg,
    color: COLORS.textMuted,
  };
  const dateStr = formatDate(session.session_date, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeStr = session.start_time ? ` · ${String(session.start_time).slice(0, 5)}` : "";

  return (
    <TouchableOpacity
      style={[styles.activityRow, isFirst && { borderTopWidth: 0 }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.activityTitle} numberOfLines={1}>
          {session.session_title}
        </Text>
        <Text style={styles.activityMeta}>
          {dateStr}
          {timeStr}
        </Text>
      </View>
      <View style={[styles.badge, { backgroundColor: status.bg }]}>
        <Text style={[styles.badgeText, { color: status.color }]}>
          {status.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function PlayerProfileScreen({ route, navigation }) {
  const playerId = route?.params?.playerId ?? route?.params?.id;
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [activity, setActivity] = useState({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDesc, setReportDesc] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const openPlayer = (targetId) => {
    if (!targetId) return;
    if (targetId === user?.id) {
      navigation.navigate("Tabs", { screen: "Profile" });
    } else if (targetId !== playerId) {
      navigation.push("PlayerProfile", { playerId: targetId });
    }
  };

  const loadData = useCallback(
    async (mode = "initial") => {
      if (!playerId) return;
      if (mode === "initial") setLoading(true);
      else if (mode === "refresh") setRefreshing(true);

      try {
        const [profileRes, activityRes] = await Promise.all([
          userApi.getProfile(playerId),
          userApi
            .getActivity(playerId)
            .catch(() => ({ data: { upcoming: [], past: [] } })),
        ]);
        setProfile(profileRes?.data ?? profileRes);
        setActivity(activityRes?.data ?? activityRes ?? { upcoming: [], past: [] });
        setError("");
      } catch (err) {
        if (mode === "initial") {
          setError(err.message || "Failed to load player profile");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [playerId]
  );

  useEffect(() => {
    loadData("initial");
  }, [loadData]);

  const subscriptions = useMemo(() => {
    if (!playerId) return [];
    return [
      { table: "users", filter: `id=eq.${playerId}` },
      { table: "reviews", filter: `reviewed_user_id=eq.${playerId}` },
      { table: "sessions" },
    ];
  }, [playerId]);

  const handleSilentReload = useCallback(() => {
    loadData("silent");
  }, [loadData]);

  useRealtime(
    `player-profile-${playerId}`,
    subscriptions,
    handleSilentReload,
    !!playerId
  );

  const handleSubmitReport = async () => {
    if (!reportReason.trim()) {
      Alert.alert("Required", "Please enter a reason for reporting.");
      return;
    }
    setReportSubmitting(true);
    try {
      await reportApi.create({
        reported_user_id: profile.id,
        reason: reportReason.trim(),
        description: reportDesc.trim(),
      });
      setReportOpen(false);
      setReportReason("");
      setReportDesc("");
      Alert.alert("Report Submitted", "Thank you for helping keep the community safe.");
    } catch (err) {
      Alert.alert("Error", err.message || "Failed to submit report.");
    } finally {
      setReportSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centeredScreen}>
        <ActivityIndicator size="large" color={COLORS.lime} />
        <Text style={styles.mutedText}>Loading player profile...</Text>
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={styles.centeredScreen}>
        <Ionicons name="alert-circle-outline" size={40} color={COLORS.danger} />
        <Text style={styles.errorTitle}>Player not found</Text>
        <Text style={styles.mutedText}>
          {error || "This player profile is unavailable."}
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const hasRating = profile.total_reviews > 0 && profile.average_rating != null;
  const upcoming = activity?.upcoming || [];
  const past = activity?.past || [];
  const reviews = profile.recent_reviews || [];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.card} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData("refresh")}
            tintColor={COLORS.lime}
            colors={[COLORS.lime]}
          />
        }
      >
        {/* Player Summary Card */}
        <View style={styles.card}>
          <View style={styles.profileTopRow}>
            <Avatar path={profile.profile_image} size={74} />
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={styles.displayName} numberOfLines={1}>
                  {profile.display_name}
                </Text>
                {user && user.id !== profile.id && (
                  <TouchableOpacity
                    style={styles.reportBtn}
                    onPress={() => setReportOpen(true)}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="flag-outline"
                      size={15}
                      color={COLORS.textSubtle}
                    />
                    <Text style={styles.reportBtnText}>Report</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.metaWrap}>
                {profile.skill_level ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="trophy-outline"
                      size={14}
                      color={COLORS.limeHover}
                    />
                    <Text style={styles.metaText}>
                      {SKILL_LEVELS[profile.skill_level] || profile.skill_level}
                    </Text>
                  </View>
                ) : null}

                {profile.general_location ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="location-outline"
                      size={14}
                      color={COLORS.textMuted}
                    />
                    <Text style={styles.metaText}>
                      {profile.general_location}
                    </Text>
                  </View>
                ) : null}

                {profile.created_at ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={COLORS.textMuted}
                    />
                    <Text style={styles.metaText}>
                      Joined{" "}
                      {formatDate(profile.created_at, {
                        month: "short",
                        year: "numeric",
                      })}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          {/* Rating & Organized Count Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.ratingRow}>
              <RatingStars
                rating={hasRating ? profile.average_rating : 0}
                size={15}
              />
              <Text style={styles.ratingText}>
                {hasRating
                  ? `${parseFloat(profile.average_rating).toFixed(1)} (${profile.total_reviews})`
                  : "No ratings yet"}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons
                name="calendar-clear-outline"
                size={14}
                color={COLORS.textMuted}
              />
              <Text style={styles.metaText}>
                {profile.organized_sessions_count || 0} sessions organized
              </Text>
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About</Text>
          {profile.bio ? (
            <Text style={styles.bioText}>{profile.bio}</Text>
          ) : (
            <Text style={styles.mutedText}>No bio provided yet.</Text>
          )}
        </View>

        {/* Upcoming Sessions */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Upcoming sessions</Text>
          {upcoming.length > 0 ? (
            upcoming.map((s, idx) => (
              <ActivityRow
                key={s.id}
                session={s}
                isFirst={idx === 0}
                onPress={() =>
                  navigation.navigate("SessionDetails", { sessionId: s.id })
                }
              />
            ))
          ) : (
            <Text style={styles.mutedText}>No upcoming sessions.</Text>
          )}
        </View>

        {/* Past Sessions */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Past sessions</Text>
          {past.length > 0 ? (
            past.map((s, idx) => (
              <ActivityRow
                key={s.id}
                session={s}
                isFirst={idx === 0}
                onPress={() =>
                  navigation.navigate("SessionDetails", { sessionId: s.id })
                }
              />
            ))
          ) : (
            <Text style={styles.mutedText}>No past sessions.</Text>
          )}
        </View>

        {/* Reviews */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Reviews</Text>
          {reviews.length > 0 ? (
            reviews.map((review, idx) => (
              <View
                key={review.id}
                style={[styles.reviewItem, idx === 0 && { borderTopWidth: 0 }]}
              >
                <TouchableOpacity
                  style={styles.reviewerRow}
                  onPress={() => openPlayer(review.reviewer?.id)}
                  activeOpacity={0.75}
                >
                  <Avatar path={review.reviewer?.profile_image} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reviewerName} numberOfLines={1}>
                      {review.reviewer?.display_name || "Player"}
                    </Text>
                    <RatingStars rating={review.rating} size={13} />
                  </View>
                  {review.created_at ? (
                    <Text style={styles.reviewDate}>
                      {formatDate(review.created_at, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </Text>
                  ) : null}
                </TouchableOpacity>
                {review.comment ? (
                  <Text style={styles.reviewComment}>{review.comment}</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>No reviews yet for this player.</Text>
          )}
        </View>
      </ScrollView>

      {/* Report Modal */}
      <Modal
        visible={reportOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setReportOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Report Player</Text>
            <Text style={styles.modalSub}>
              Reporting {profile.display_name}.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Reason (e.g., No-show, inappropriate behavior)"
              placeholderTextColor={COLORS.textSubtle}
              value={reportReason}
              onChangeText={setReportReason}
            />
            <TextInput
              style={[styles.modalInput, styles.modalTextarea]}
              placeholder="Additional details (optional)"
              placeholderTextColor={COLORS.textSubtle}
              value={reportDesc}
              onChangeText={setReportDesc}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setReportOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalDangerBtn,
                  reportSubmitting && { opacity: 0.6 },
                ]}
                onPress={handleSubmitReport}
                disabled={reportSubmitting}
              >
                <Text style={styles.modalDangerText}>
                  {reportSubmitting ? "Submitting..." : "Submit Report"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  centeredScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
    backgroundColor: COLORS.bg,
  },
  errorTitle: { fontSize: 18, fontWeight: "700", color: COLORS.text },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.lime,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  primaryBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.dark },
  scrollContent: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 14,
  },
  profileTopRow: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  avatarFallback: {
    backgroundColor: COLORS.mutedBg,
    alignItems: "center",
    justifyContent: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  displayName: { flex: 1, fontSize: 20, fontWeight: "800", color: COLORS.text },
  reportBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  reportBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.textSubtle },
  metaWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 8,
  },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 13, color: COLORS.textMuted },
  statsStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  starsRow: { flexDirection: "row", gap: 2 },
  ratingText: { fontSize: 13, fontWeight: "600", color: COLORS.text },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 10,
  },
  bioText: { fontSize: 14, lineHeight: 21, color: COLORS.textMuted },
  mutedText: { fontSize: 13, color: COLORS.textMuted },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  activityTitle: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  activityMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  reviewItem: {
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  reviewerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  reviewerName: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 2,
  },
  reviewDate: { fontSize: 12, color: COLORS.textSubtle },
  reviewComment: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: "700", color: COLORS.text },
  modalSub: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 14,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  modalTextarea: { marginTop: 10, minHeight: 80 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 16 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  modalCancelText: { fontSize: 14, fontWeight: "600", color: COLORS.textMuted },
  modalDangerBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.danger,
    alignItems: "center",
  },
  modalDangerText: { fontSize: 14, fontWeight: "700", color: "#ffffff" },
});
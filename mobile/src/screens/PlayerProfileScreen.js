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
import { FINOVA, FONT, CARD_SHADOW } from "../theme/finovaTheme";

const SKILL_LEVELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
  all: "All Levels",
};

const SESSION_STATUS = {
  published: { label: "Open", bg: FINOVA.greenSoft, color: FINOVA.greenDeep },
  full: { label: "Full", bg: FINOVA.amberBg, color: FINOVA.amber },
  completed: { label: "Completed", bg: FINOVA.indigoBg, color: FINOVA.indigo },
  cancelled: { label: "Cancelled", bg: FINOVA.dangerBg, color: FINOVA.danger },
  draft: { label: "Draft", bg: FINOVA.surfaceMuted, color: FINOVA.textMuted },
};

function formatDate(value, options) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, options);
}

function RatingStars({ rating = 0, size = 14 }) {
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
            color={numeric >= star - 0.5 ? FINOVA.star : FINOVA.surfaceSubtle}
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
      <Ionicons name="person" size={size * 0.46} color={FINOVA.textSubtle} />
    </View>
  );
}

function ActivityRow({ session, isFirst, onPress }) {
  const status = SESSION_STATUS[session.status] || {
    label: session.status,
    bg: FINOVA.surfaceMuted,
    color: FINOVA.textMuted,
  };
  const dateStr = formatDate(session.session_date, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeStr = session.start_time
    ? ` · ${String(session.start_time).slice(0, 5)}`
    : "";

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
        setActivity(
          activityRes?.data ?? activityRes ?? { upcoming: [], past: [] }
        );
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
      Alert.alert(
        "Report Submitted",
        "Thank you for helping keep the community safe."
      );
    } catch (err) {
      Alert.alert("Error", err.message || "Failed to submit report.");
    } finally {
      setReportSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centeredScreen}>
        <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
        <Text style={styles.mutedText}>Loading player profile...</Text>
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={styles.centeredScreen}>
        <Ionicons
          name="alert-circle-outline"
          size={38}
          color={FINOVA.danger}
        />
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
      <StatusBar barStyle="dark-content" backgroundColor={FINOVA.canvas} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData("refresh")}
            tintColor={FINOVA.greenPrimary}
            colors={[FINOVA.greenPrimary]}
          />
        }
      >
        {/* Player Identity Card */}
        <View style={styles.card}>
          <View style={styles.profileTopRow}>
            <View style={styles.avatarRing}>
              <Avatar path={profile.profile_image} size={68} />
            </View>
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
                      size={14}
                      color={FINOVA.textSubtle}
                    />
                    <Text style={styles.reportBtnText}>Report</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.pillsRow}>
                {profile.skill_level ? (
                  <View style={styles.pillGreen}>
                    <Text style={styles.pillGreenText}>
                      {SKILL_LEVELS[profile.skill_level] || profile.skill_level}
                    </Text>
                  </View>
                ) : null}

                {profile.general_location ? (
                  <View style={styles.pillMuted}>
                    <Text style={styles.pillMutedText}>
                      {profile.general_location}
                    </Text>
                  </View>
                ) : null}
              </View>

              {profile.created_at ? (
                <Text style={styles.joinedText}>
                  Joined{" "}
                  {formatDate(profile.created_at, {
                    month: "short",
                    year: "numeric",
                  })}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        {/* Finova 2-Column Mini Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Player Rating</Text>
            <Text style={styles.statValue}>
              {hasRating
                ? parseFloat(profile.average_rating).toFixed(1)
                : "—"}
            </Text>
            <View style={styles.statSubRow}>
              <RatingStars
                rating={hasRating ? profile.average_rating : 0}
                size={12}
              />
              <Text style={styles.statSubText}>
                {hasRating ? `(${profile.total_reviews})` : "No ratings"}
              </Text>
            </View>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Sessions Hosted</Text>
            <Text style={styles.statValue}>
              {profile.organized_sessions_count || 0}
            </Text>
            <Text style={styles.statSubText}>Organized matches</Text>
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
            <Text style={styles.mutedText}>
              No reviews yet for this player.
            </Text>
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
              placeholderTextColor={FINOVA.textSubtle}
              value={reportReason}
              onChangeText={setReportReason}
            />
            <TextInput
              style={[styles.modalInput, styles.modalTextarea]}
              placeholder="Additional details (optional)"
              placeholderTextColor={FINOVA.textSubtle}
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
  container: { flex: 1, backgroundColor: FINOVA.canvas },
  centeredScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
    backgroundColor: FINOVA.canvas,
  },
  errorTitle: {
    fontFamily: FONT.semibold,
    fontSize: 17,
    color: FINOVA.text,
  },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 999,
  },
  primaryBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 18,
    marginBottom: 14,
    ...CARD_SHADOW,
  },
  profileTopRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatarRing: {
    padding: 2,
    borderRadius: 38,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
  },
  avatarFallback: {
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  displayName: {
    flex: 1,
    fontFamily: FONT.semibold,
    fontSize: 19,
    color: FINOVA.text,
    letterSpacing: -0.4,
  },
  reportBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  reportBtnText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textSubtle,
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  pillGreen: {
    backgroundColor: FINOVA.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillGreenText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.greenDeep,
  },
  pillMuted: {
    backgroundColor: FINOVA.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillMutedText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.textSecondary,
  },
  joinedText: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textSubtle,
    marginTop: 7,
  },

  // 2-Column Stat Cards
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 16,
    ...CARD_SHADOW,
  },
  statLabel: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  statValue: {
    fontFamily: FONT.semibold,
    fontSize: 24,
    color: FINOVA.text,
    letterSpacing: -0.6,
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
  statSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  statSubText: {
    fontFamily: FONT.regular,
    fontSize: 11,
    color: FINOVA.textSubtle,
    marginTop: 2,
  },
  starsRow: { flexDirection: "row", gap: 2 },
  sectionTitle: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.25,
    marginBottom: 10,
  },
  bioText: {
    fontFamily: FONT.regular,
    fontSize: 14,
    lineHeight: 21,
    color: FINOVA.textSecondary,
  },
  mutedText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  activityTitle: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
  },
  activityMeta: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    marginTop: 2,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontFamily: FONT.medium, fontSize: 11 },
  reviewItem: {
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  reviewerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  reviewerName: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
    marginBottom: 2,
  },
  reviewDate: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textSubtle,
  },
  reviewComment: {
    marginTop: 8,
    fontFamily: FONT.regular,
    fontSize: 13,
    lineHeight: 19,
    color: FINOVA.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(19, 21, 20, 0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 24,
    padding: 20,
  },
  modalTitle: {
    fontFamily: FONT.semibold,
    fontSize: 17,
    color: FINOVA.text,
    letterSpacing: -0.3,
  },
  modalSub: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
    marginTop: 4,
    marginBottom: 14,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
    backgroundColor: FINOVA.surfaceMuted,
  },
  modalTextarea: { marginTop: 10, minHeight: 82 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 16 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    alignItems: "center",
  },
  modalCancelText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textSecondary,
  },
  modalDangerBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: FINOVA.danger,
    alignItems: "center",
  },
  modalDangerText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: "#FFFFFF",
  },
});
// mobile/src/screens/SessionDetailsScreen.js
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
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../context/AuthContext";
import {
  sessionApi,
  joinRequestApi,
  reviewApi,
  reportApi,
  imageUrl,
} from "../api";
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

const PLAYING_FORMATS = {
  singles: "Singles",
  doubles: "Doubles",
  mixed: "Mixed Doubles",
  open_play: "Open Play",
};

const SKILL_LEVELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
  all: "All Levels",
};

const STATUS_META = {
  published: { label: "Open", bg: COLORS.limeBg, color: COLORS.limeHover },
  full: { label: "Full", bg: COLORS.amberBg, color: COLORS.amber },
  completed: { label: "Completed", bg: COLORS.indigoBg, color: COLORS.indigo },
  cancelled: { label: "Cancelled", bg: COLORS.dangerBg, color: COLORS.danger },
  draft: { label: "Draft", bg: COLORS.mutedBg, color: COLORS.textMuted },
};

const PARTICIPANT_STATUS_META = {
  approved: { label: "Confirmed", bg: COLORS.limeBg, color: COLORS.limeHover },
  pending: { label: "Waitlisted", bg: COLORS.amberBg, color: COLORS.amber },
  waitlisted: { label: "Waitlisted", bg: COLORS.amberBg, color: COLORS.amber },
  rejected: { label: "Declined", bg: COLORS.dangerBg, color: COLORS.danger },
};

function formatTime12(time) {
  if (!time) return "";
  const [h, m] = String(time).split(":");
  const hour = parseInt(h, 10);
  if (Number.isNaN(hour)) return time;
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

function formatSessionDate(value) {
  if (!value) return "TBD";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function RatingStars({ rating = 0, size = 16, onSelect }) {
  const numeric = Number(rating) || 0;
  return (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = numeric >= star;
        const StarEl = (
          <Ionicons
            name={filled ? "star" : "star-outline"}
            size={size}
            color={filled ? COLORS.star : COLORS.borderStrong}
          />
        );
        if (!onSelect) return <View key={star}>{StarEl}</View>;
        return (
          <TouchableOpacity
            key={star}
            onPress={() => onSelect(star)}
            hitSlop={6}
            activeOpacity={0.7}
          >
            {StarEl}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function DetailRow({ icon, label, value }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIconBox}>
        <Ionicons name={icon} size={18} color={COLORS.limeHover} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

function Avatar({ path, size = 38 }) {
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

export default function SessionDetailsScreen({ route, navigation }) {
  const sessionId = route?.params?.sessionId ?? route?.params?.id;
  const { user } = useAuth();
  const isAuthenticated = !!user;

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  // Payment proof upload
  const [proofAsset, setProofAsset] = useState(null);
  const [proofUploading, setProofUploading] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);

  // Review state
  const [myReview, setMyReview] = useState(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Cancel session modal
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  // Report modal
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDesc, setReportDesc] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const openPlayerProfile = (playerId) => {
    if (!playerId) return;
    if (playerId === user?.id) {
      navigation.navigate("Tabs", { screen: "Profile" });
    } else {
      navigation.navigate("PlayerProfile", { playerId });
    }
  };

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  const loadSession = useCallback(
    async (mode = "initial") => {
      if (!sessionId) return;
      if (mode === "initial") setLoading(true);
      else if (mode === "refresh") setRefreshing(true);

      try {
        const res = await sessionApi.getById(sessionId);
        setSession(res?.data ?? res);
        setError("");
      } catch (err) {
        if (mode === "initial") {
          setError(err.message || "Failed to load session");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [sessionId]
  );

  useEffect(() => {
    loadSession("initial");
  }, [loadSession]);

  // Load existing review if session is completed
  useEffect(() => {
    if (!session || session.status !== "completed" || !user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await reviewApi.getBySession(session.id);
        const list = res?.data ?? res ?? [];
        const mine = list.find(
          (r) =>
            r.reviewer_id === user.id &&
            r.reviewed_user_id === session.organizer_id
        );
        if (!cancelled) setMyReview(mine || null);
      } catch {
        if (!cancelled) setMyReview(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.id, session?.status, session?.organizer_id, user?.id]);

  // Realtime updates
  const subscriptions = useMemo(() => {
    if (!sessionId) return [];
    return [
      { table: "sessions", filter: `id=eq.${sessionId}` },
      { table: "session_participants", filter: `session_id=eq.${sessionId}` },
      { table: "reviews", filter: `session_id=eq.${sessionId}` },
    ];
  }, [sessionId]);

  const handleSilentReload = useCallback(() => {
    loadSession("silent");
  }, [loadSession]);

  useRealtime(
    `session-details-${sessionId}`,
    subscriptions,
    handleSilentReload,
    !!sessionId
  );

  const handleJoin = async () => {
    setActionLoading(true);
    try {
      await joinRequestApi.create(sessionId);
      notify(
        "success",
        user?.id === session?.organizer_id
          ? "You're now confirmed as a player!"
          : "Join request submitted!"
      );
      loadSession("silent");
    } catch (err) {
      notify("error", err.message || "Failed to submit request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = () => {
    if (!session?.user_participation) return;
    Alert.alert("Cancel Request", "Are you sure you want to cancel your spot/request?", [
      { text: "Keep", style: "cancel" },
      {
        text: "Cancel",
        style: "destructive",
        onPress: async () => {
          setActionLoading(true);
          try {
            await joinRequestApi.cancel(session.user_participation.id);
            notify("success", "Request cancelled");
            loadSession("silent");
          } catch (err) {
            notify("error", err.message || "Failed to cancel request");
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const handlePickProof = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permission required",
        "Please allow photo library access to upload proof of payment."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return;
    setProofAsset(result.assets[0]);
  };

  const handleUploadProof = async () => {
    if (!proofAsset || !session?.user_participation) return;
    setProofUploading(true);
    try {
      await joinRequestApi.uploadProof(session.user_participation.id, proofAsset);
      notify("success", "Proof of payment uploaded!");
      setProofAsset(null);
      loadSession("silent");
    } catch (err) {
      notify("error", err.message || "Failed to upload proof");
    } finally {
      setProofUploading(false);
    }
  };

  const handleCompleteSession = () => {
    Alert.alert(
      "Mark Session Complete",
      "Are you sure you want to mark this session as completed?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Complete",
          onPress: async () => {
            setActionLoading(true);
            try {
              await sessionApi.complete(sessionId);
              notify("success", "Session marked as completed");
              loadSession("silent");
            } catch (err) {
              notify("error", err.message || "Failed to complete session");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirmCancelSession = async () => {
    setCancelModalOpen(false);
    setActionLoading(true);
    try {
      await sessionApi.cancel(sessionId, cancelReason.trim());
      Alert.alert("Cancelled", "Session has been cancelled.");
      navigation.goBack();
    } catch (err) {
      notify("error", err.message || "Failed to cancel session");
    } finally {
      setActionLoading(false);
      setCancelReason("");
    }
  };

  const handleRequestAction = (requestId, action, needsProofConfirm = false) => {
    const run = async () => {
      setActionLoading(true);
      try {
        await joinRequestApi[action](requestId);
        notify("success", action === "approve" ? "Request approved" : "Request declined");
        loadSession("silent");
      } catch (err) {
        notify("error", err.message || "Failed to update request");
      } finally {
        setActionLoading(false);
      }
    };

    if (action === "approve" && needsProofConfirm) {
      Alert.alert(
        "Approve without proof?",
        "This player hasn't uploaded proof of payment yet.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Approve", onPress: run },
        ]
      );
      return;
    }

    run();
  };

  const handleSubmitReview = async () => {
    if (!reviewRating) {
      notify("error", "Please select a star rating first");
      return;
    }
    setReviewSubmitting(true);
    try {
      await reviewApi.create(session.id, {
        reviewed_user_id: session.organizer_id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      notify("success", "Thanks! Your rating was submitted.");
      setMyReview({ rating: reviewRating });
      setReviewRating(0);
      setReviewComment("");
    } catch (err) {
      notify("error", err.message || "Failed to submit review");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportReason.trim()) {
      Alert.alert("Required", "Please enter a reason for reporting.");
      return;
    }
    setReportSubmitting(true);
    try {
      await reportApi.create({
        reported_user_id: session.organizer.id,
        session_id: session.id,
        reason: reportReason.trim(),
        description: reportDesc.trim(),
      });
      setReportModalOpen(false);
      setReportReason("");
      setReportDesc("");
      notify("success", "Report submitted. Thank you.");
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
        <Text style={styles.mutedText}>Loading session...</Text>
      </View>
    );
  }

  if (error && !session) {
    return (
      <View style={styles.centeredScreen}>
        <Ionicons name="alert-circle-outline" size={40} color={COLORS.danger} />
        <Text style={styles.errorTitle}>Session not found</Text>
        <Text style={styles.mutedText}>{error}</Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!session) return null;

  const statusMeta = STATUS_META[session.status] || STATUS_META.draft;
  const isOrganizer = isAuthenticated && user?.id === session.organizer_id;
  const isAdmin = user?.role === "admin";
  const isParticipant = session.user_participation?.status === "approved";
  const isPending = session.user_participation?.status === "pending";
  const confirmedCount = session.confirmed_count || 0;
  const openSlots = session.open_slots ?? session.max_players - confirmedCount;
  const canJoin =
    session.status === "published" &&
    openSlots > 0 &&
    !isParticipant &&
    !isPending &&
    !isOrganizer &&
    !isAdmin;
  const canJoinAsOrganizer =
    isOrganizer &&
    !isParticipant &&
    !isPending &&
    session.status === "published" &&
    openSlots > 0 &&
    !isAdmin;
  const canManage =
    isOrganizer && (session.status === "published" || session.status === "full");

  const venueName = session.venue?.venue_name || session.court?.name || "TBD";
  const venueAddress = session.venue?.address || session.court?.address || "";
  const venueArea = session.venue?.city_or_area || "";
  const locationText =
    venueAddress && venueArea && !venueAddress.includes(venueArea)
      ? `${venueAddress}, ${venueArea}`
      : venueAddress || venueArea;

  const mapQuery = [venueName !== "TBD" ? venueName : "", locationText]
    .filter(Boolean)
    .join(", ");
  const directionsUrl = mapQuery
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`
    : null;

  const qrUrl = imageUrl(session.payment_qr_image);
  const proofUrl = imageUrl(session.user_participation?.payment_proof_image);
  const requiresPayment = Boolean(
    session.payment_qr_image || session.estimated_cost_per_player
  );

  const closeReason = (() => {
    if (session.status === "full") return "This session is full.";
    if (session.status === "cancelled") return "This session has been cancelled.";
    if (session.status === "completed") return "This session has been completed.";
    if (isOrganizer) return "You are the organizer of this session.";
    return "Registration is closed.";
  })();

  const participants = (session.participants || []).filter(
    (p) => p.status !== "cancelled"
  );

  const canReviewOrganizer =
    session.status === "completed" &&
    isParticipant &&
    !isOrganizer &&
    Boolean(session.organizer_id);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.card} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadSession("refresh")}
            tintColor={COLORS.lime}
            colors={[COLORS.lime]}
          />
        }
      >
        {/* Feedback Banner */}
        {feedback && (
          <View
            style={[
              styles.feedbackBanner,
              feedback.type === "error"
                ? styles.feedbackError
                : styles.feedbackSuccess,
            ]}
          >
            <Ionicons
              name={
                feedback.type === "error"
                  ? "alert-circle-outline"
                  : "checkmark-circle-outline"
              }
              size={18}
              color={feedback.type === "error" ? COLORS.danger : COLORS.limeHover}
            />
            <Text
              style={[
                styles.feedbackText,
                {
                  color:
                    feedback.type === "error" ? COLORS.danger : COLORS.limeHover,
                },
              ]}
            >
              {feedback.text}
            </Text>
          </View>
        )}

        {/* Header Card */}
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <Text style={styles.sessionTitle}>{session.session_title}</Text>
            <View style={[styles.badge, { backgroundColor: statusMeta.bg }]}>
              <Text style={[styles.badgeText, { color: statusMeta.color }]}>
                {statusMeta.label}
              </Text>
            </View>
          </View>

          {session.organizer && (
            <TouchableOpacity
              onPress={() => openPlayerProfile(session.organizer.id)}
              activeOpacity={0.7}
              hitSlop={6}
            >
              <Text style={styles.organizerSub}>
                Organized by{" "}
                <Text style={styles.organizerSubBold}>
                  {session.organizer.display_name}
                </Text>
              </Text>
            </TouchableOpacity>
          )}

          {canManage && (
            <View style={styles.manageRow}>
              <TouchableOpacity
                style={styles.manageBtn}
                onPress={() =>
                  navigation.navigate("Tabs", {
                    screen: "Create",
                    params: { sessionId: session.id },
                  })
                }
              >
                <Ionicons name="pencil-outline" size={15} color={COLORS.text} />
                <Text style={styles.manageBtnText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.manageBtn}
                onPress={handleCompleteSession}
                disabled={actionLoading}
              >
                <Ionicons
                  name="checkmark-done-outline"
                  size={15}
                  color={COLORS.limeHover}
                />
                <Text style={styles.manageBtnText}>Complete</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.manageBtn, styles.manageBtnDanger]}
                onPress={() => setCancelModalOpen(true)}
                disabled={actionLoading}
              >
                <Ionicons name="close-outline" size={16} color={COLORS.danger} />
                <Text style={[styles.manageBtnText, { color: COLORS.danger }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Join / Status Action Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>Join this session</Text>

          {isAdmin ? (
            <View style={styles.statusBoxMuted}>
              <Ionicons
                name="shield-outline"
                size={18}
                color={COLORS.textMuted}
              />
              <Text style={styles.statusBoxMutedText}>
                Admins can't join sessions.
              </Text>
            </View>
          ) : isParticipant ? (
            <View style={{ gap: 10 }}>
              <View style={styles.statusBoxSuccess}>
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={COLORS.limeHover}
                />
                <Text style={styles.statusBoxSuccessText}>
                  You're confirmed!
                </Text>
              </View>
              {isOrganizer && session.status !== "completed" && (
                <TouchableOpacity
                  style={styles.dangerOutlineBtn}
                  onPress={handleCancelRequest}
                  disabled={actionLoading}
                >
                  <Text style={styles.dangerOutlineBtnText}>Cancel my spot</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : isPending ? (
            <View style={{ gap: 12 }}>
              <View style={styles.statusBoxAmber}>
                <Ionicons
                  name="hourglass-outline"
                  size={18}
                  color={COLORS.amber}
                />
                <Text style={styles.statusBoxAmberText}>
                  Waitlisted — awaiting organizer approval
                </Text>
              </View>

              {requiresPayment && (
                <View style={styles.proofBox}>
                  <Text style={styles.proofTitle}>Proof of payment</Text>
                  <Text style={styles.proofSub}>
                    Upload a screenshot of your payment so the organizer can
                    approve you.
                  </Text>

                  {(proofAsset?.uri || proofUrl) && (
                    <TouchableOpacity
                      onPress={() => setPreviewImageUrl(proofAsset?.uri || proofUrl)}
                    >
                      <Image
                        source={{ uri: proofAsset?.uri || proofUrl }}
                        style={styles.proofThumb}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={handlePickProof}
                  >
                    <Ionicons
                      name="cloud-upload-outline"
                      size={16}
                      color={COLORS.text}
                    />
                    <Text style={styles.secondaryBtnText}>
                      {proofAsset
                        ? "Change selected image"
                        : proofUrl
                          ? "Replace proof"
                          : "Choose payment screenshot"}
                    </Text>
                  </TouchableOpacity>

                  {proofAsset && (
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        proofUploading && styles.btnDisabled,
                      ]}
                      onPress={handleUploadProof}
                      disabled={proofUploading}
                    >
                      {proofUploading ? (
                        <ActivityIndicator size="small" color={COLORS.dark} />
                      ) : (
                        <Text style={styles.primaryBtnText}>Upload Proof</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              )}

              <TouchableOpacity
                style={styles.dangerOutlineBtn}
                onPress={handleCancelRequest}
                disabled={actionLoading}
              >
                <Ionicons name="close-outline" size={17} color={COLORS.danger} />
                <Text style={styles.dangerOutlineBtnText}>Cancel Request</Text>
              </TouchableOpacity>
            </View>
          ) : canJoin || canJoinAsOrganizer ? (
            <TouchableOpacity
              style={[styles.primaryBtn, actionLoading && styles.btnDisabled]}
              onPress={handleJoin}
              disabled={actionLoading}
              activeOpacity={0.85}
            >
              {actionLoading ? (
                <ActivityIndicator size="small" color={COLORS.dark} />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {canJoinAsOrganizer ? "Join as a Player" : "Request to Join"}
                </Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.statusBoxMuted}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={COLORS.textMuted}
              />
              <Text style={styles.statusBoxMutedText}>{closeReason}</Text>
            </View>
          )}

          <Text style={styles.slotsFooter}>
            {openSlots > 0
              ? `${openSlots} slot${openSlots !== 1 ? "s" : ""} available`
              : "No slots available"}
          </Text>
        </View>

        {/* Rate Organizer Card (completed sessions) */}
        {canReviewOrganizer && (
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Rate the organizer</Text>
            {myReview ? (
              <View style={styles.ratedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={COLORS.limeHover}
                />
                <Text style={styles.mutedText}>
                  You rated {session.organizer?.display_name || "the organizer"}
                </Text>
                <RatingStars rating={myReview.rating} size={15} />
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <Text style={styles.mutedText}>
                  How was {session.organizer?.display_name || "the organizer"}?
                </Text>
                <RatingStars
                  rating={reviewRating}
                  size={28}
                  onSelect={setReviewRating}
                />
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Share a few words about the session (optional)"
                  placeholderTextColor={COLORS.textSubtle}
                  value={reviewComment}
                  onChangeText={setReviewComment}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    (!reviewRating || reviewSubmitting) && styles.btnDisabled,
                  ]}
                  onPress={handleSubmitReview}
                  disabled={!reviewRating || reviewSubmitting}
                >
                  {reviewSubmitting ? (
                    <ActivityIndicator size="small" color={COLORS.dark} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Submit Rating</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Session Details Card */}
        <View style={styles.card}>
          {session.description ? (
            <Text style={styles.description}>{session.description}</Text>
          ) : null}

          <Text style={styles.cardHeading}>Session details</Text>
          <View style={styles.detailsGrid}>
            <DetailRow
              icon="calendar-outline"
              label="Date"
              value={formatSessionDate(session.session_date)}
            />
            <DetailRow
              icon="time-outline"
              label="Time"
              value={`${formatTime12(session.start_time)} - ${formatTime12(
                session.end_time
              )}`}
            />
            <DetailRow icon="location-outline" label="Venue" value={venueName} />
            <DetailRow
              icon="map-outline"
              label="Location"
              value={locationText || "TBD"}
            />
            <DetailRow
              icon="people-outline"
              label="Format"
              value={
                PLAYING_FORMATS[session.playing_format] || session.playing_format
              }
            />
            <DetailRow
              icon="trophy-outline"
              label="Skill Level"
              value={SKILL_LEVELS[session.skill_level] || session.skill_level}
            />
            <DetailRow
              icon="person-outline"
              label="Players"
              value={`${confirmedCount} / ${session.max_players}`}
            />
            {session.estimated_cost_per_player ? (
              <DetailRow
                icon="cash-outline"
                label="Est. Cost"
                value={`₱${session.estimated_cost_per_player} per player`}
              />
            ) : null}
          </View>

          {directionsUrl && (
            <TouchableOpacity
              style={[styles.secondaryBtn, { marginTop: 16 }]}
              onPress={() => Linking.openURL(directionsUrl)}
            >
              <Ionicons
                name="navigate-outline"
                size={16}
                color={COLORS.text}
              />
              <Text style={styles.secondaryBtnText}>Get Directions</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Payment QR Card */}
        {qrUrl && (
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Payment QR</Text>
            <Text style={[styles.mutedText, { marginBottom: 14 }]}>
              Scan the QR code to pay your share.
              {session.estimated_cost_per_player
                ? ` Estimated at ₱${session.estimated_cost_per_player} per player.`
                : ""}
            </Text>
            <TouchableOpacity
              style={styles.qrCenter}
              onPress={() => setPreviewImageUrl(qrUrl)}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: qrUrl }}
                style={styles.qrImage}
                resizeMode="contain"
              />
              <Text style={styles.tapHint}>Tap to enlarge</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Participants Card */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.cardHeading}>Participants</Text>
            <Text style={styles.mutedText}>
              {confirmedCount} / {session.max_players} confirmed
            </Text>
          </View>

          {participants.length === 0 ? (
            <Text style={styles.mutedText}>No participants yet.</Text>
          ) : (
            participants.map((p, idx) => {
              const pStatus = PARTICIPANT_STATUS_META[p.status] || {
                label: p.status,
                bg: COLORS.mutedBg,
                color: COLORS.textMuted,
              };
              const pProof = imageUrl(p.payment_proof_image);

              return (
                <View
                  key={p.id}
                  style={[
                    styles.participantRow,
                    idx === 0 && { borderTopWidth: 0 },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.participantProfileBtn}
                    onPress={() => openPlayerProfile(p.user?.id)}
                    disabled={!p.user?.id}
                    activeOpacity={0.75}
                  >
                    <Avatar path={p.user?.profile_image} size={38} />
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameBadgeRow}>
                        <Text style={styles.participantName} numberOfLines={1}>
                          {p.user?.display_name || "Player"}
                        </Text>
                        {p.user?.id === session.organizer_id && (
                          <Text style={styles.orgTag}>Organizer</Text>
                        )}
                      </View>
                      <Text style={styles.participantSkill}>
                        {SKILL_LEVELS[p.user?.skill_level] || "Skill not set"}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {isOrganizer && pProof && (
                    <TouchableOpacity onPress={() => setPreviewImageUrl(pProof)}>
                      <Image
                        source={{ uri: pProof }}
                        style={styles.miniProofThumb}
                      />
                    </TouchableOpacity>
                  )}

                  <View style={[styles.badge, { backgroundColor: pStatus.bg }]}>
                    <Text style={[styles.badgeText, { color: pStatus.color }]}>
                      {pStatus.label}
                    </Text>
                  </View>

                  {isOrganizer && p.status === "pending" && (
                    <View style={styles.approveRow}>
                      <TouchableOpacity
                        style={styles.approveBtn}
                        disabled={actionLoading}
                        onPress={() =>
                          handleRequestAction(
                            p.id,
                            "approve",
                            requiresPayment && !p.payment_proof_image
                          )
                        }
                      >
                        <Ionicons
                          name="checkmark"
                          size={16}
                          color={COLORS.limeHover}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.rejectBtn}
                        disabled={actionLoading}
                        onPress={() => handleRequestAction(p.id, "reject")}
                      >
                        <Ionicons name="close" size={16} color={COLORS.danger} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>

        {/* Organizer Card */}
        {session.organizer && (
          <View style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.cardHeading}>Organizer</Text>
              {isAuthenticated && !isOrganizer && (
                <TouchableOpacity
                  style={styles.reportBtn}
                  onPress={() => setReportModalOpen(true)}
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
            <TouchableOpacity
              style={styles.organizerRow}
              onPress={() => openPlayerProfile(session.organizer.id)}
              activeOpacity={0.75}
            >
              <Avatar path={session.organizer.profile_image} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.participantName}>
                  {session.organizer.display_name}
                </Text>
                <Text style={styles.participantSkill}>
                  {SKILL_LEVELS[session.organizer.skill_level] || "Skill not set"}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textSubtle}
              />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Fullscreen Image Preview Modal (QR / Proof) */}
      <Modal
        visible={!!previewImageUrl}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImageUrl(null)}
      >
        <TouchableOpacity
          style={styles.imageModalBackdrop}
          activeOpacity={1}
          onPress={() => setPreviewImageUrl(null)}
        >
          {previewImageUrl && (
            <Image
              source={{ uri: previewImageUrl }}
              style={styles.fullscreenImage}
              resizeMode="contain"
            />
          )}
          <Text style={styles.closeImageHint}>Tap anywhere to close</Text>
        </TouchableOpacity>
      </Modal>

      {/* Cancel Session Modal */}
      <Modal
        visible={cancelModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel this session?</Text>
            <Text style={styles.modalSub}>
              All confirmed participants will be notified.
            </Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Reason (optional)..."
              placeholderTextColor={COLORS.textSubtle}
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCancelModalOpen(false)}
              >
                <Text style={styles.modalCancelText}>Keep Session</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDangerBtn}
                onPress={handleConfirmCancelSession}
              >
                <Text style={styles.modalDangerText}>Cancel Session</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Report Modal */}
      <Modal
        visible={reportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setReportModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Report Organizer</Text>
            <Text style={styles.modalSub}>
              Reporting {session.organizer?.display_name} for this session.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Reason (e.g., No-show, inappropriate behavior)"
              placeholderTextColor={COLORS.textSubtle}
              value={reportReason}
              onChangeText={setReportReason}
            />
            <TextInput
              style={[styles.reviewInput, { marginTop: 10 }]}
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
                onPress={() => setReportModalOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalDangerBtn,
                  reportSubmitting && styles.btnDisabled,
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
  scrollContent: { padding: 16, paddingBottom: 40 },
  feedbackBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  feedbackError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  feedbackSuccess: {
    backgroundColor: COLORS.limeBg,
    borderColor: COLORS.lime,
  },
  feedbackText: { flex: 1, fontSize: 13, fontWeight: "600" },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  sessionTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.text,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: "700" },
  organizerSub: { marginTop: 6, fontSize: 13, color: COLORS.textMuted },
  organizerSubBold: { fontWeight: "600", color: COLORS.text },
  manageRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  manageBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.mutedBg,
  },
  manageBtnDanger: {
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
  },
  manageBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.text },
  cardHeading: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  statusBoxMuted: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.mutedBg,
    padding: 12,
    borderRadius: 10,
  },
  statusBoxMutedText: { flex: 1, fontSize: 13, color: COLORS.textMuted },
  statusBoxSuccess: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.limeBg,
    padding: 12,
    borderRadius: 10,
  },
  statusBoxSuccessText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.limeHover,
  },
  statusBoxAmber: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.amberBg,
    padding: 12,
    borderRadius: 10,
  },
  statusBoxAmberText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.amber,
  },
  proofBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  proofTitle: { fontSize: 14, fontWeight: "700", color: COLORS.text },
  proofSub: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  proofThumb: {
    width: 140,
    height: 140,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  slotsFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    textAlign: "center",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  primaryBtn: {
    backgroundColor: COLORS.lime,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.dark },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: COLORS.mutedBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 11,
    borderRadius: 10,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  dangerOutlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
    paddingVertical: 11,
    borderRadius: 10,
  },
  dangerOutlineBtnText: { fontSize: 14, fontWeight: "600", color: COLORS.danger },
  btnDisabled: { opacity: 0.6 },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textMuted,
    marginBottom: 16,
  },
  detailsGrid: { gap: 14 },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  detailIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.limeBg,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    color: COLORS.textSubtle,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
    marginTop: 2,
  },
  qrCenter: { alignItems: "center" },
  qrImage: {
    width: 210,
    height: 210,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#ffffff",
  },
  tapHint: { marginTop: 6, fontSize: 12, color: COLORS.textSubtle },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  participantProfileBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarFallback: {
    backgroundColor: COLORS.mutedBg,
    alignItems: "center",
    justifyContent: "center",
  },
  nameBadgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  participantName: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  orgTag: { fontSize: 11, color: COLORS.textSubtle, fontWeight: "600" },
  participantSkill: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  miniProofThumb: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  approveRow: { flexDirection: "row", gap: 6 },
  approveBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.lime,
    backgroundColor: COLORS.limeBg,
    alignItems: "center",
    justifyContent: "center",
  },
  rejectBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
    alignItems: "center",
    justifyContent: "center",
  },
  organizerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  reportBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  reportBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.textSubtle },
  starsRow: { flexDirection: "row", gap: 4 },
  ratedRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  reviewInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 80,
    backgroundColor: COLORS.bg,
  },
  mutedText: { fontSize: 13, color: COLORS.textMuted },
  imageModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  fullscreenImage: { width: "100%", height: "75%" },
  closeImageHint: { color: "#cbd5e1", marginTop: 14, fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: { fontSize: 17, fontWeight: "700", color: COLORS.text },
  modalSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 4, marginBottom: 14 },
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
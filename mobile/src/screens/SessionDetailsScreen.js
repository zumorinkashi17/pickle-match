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
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { useAuth } from "../context/AuthContext";
import {
  sessionApi,
  joinRequestApi,
  reviewApi,
  reportApi,
  imageUrl,
} from "../api";
import { useRealtime } from "../hooks/useRealtime";
import CourtPreviewImage, {
  buildStreetViewUrl,
} from "../components/CourtPreviewImage";
import {
  FINOVA,
  FONT,
  CARD_SHADOW,
  FLOAT_SHADOW,
} from "../theme/finovaTheme";

const CLEAN_MAP_STYLE = [
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  {
    featureType: "transit",
    elementType: "labels.icon",
    stylers: [{ visibility: "off" }],
  },
];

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
  published: { label: "Open", bg: FINOVA.greenSoft, color: FINOVA.greenDeep },
  full: { label: "Full", bg: FINOVA.amberBg, color: FINOVA.amber },
  completed: { label: "Completed", bg: FINOVA.indigoBg, color: FINOVA.indigo },
  cancelled: { label: "Cancelled", bg: FINOVA.dangerBg, color: FINOVA.danger },
  draft: { label: "Draft", bg: FINOVA.surfaceMuted, color: FINOVA.textMuted },
};

const PARTICIPANT_STATUS_META = {
  approved: {
    label: "Confirmed",
    bg: FINOVA.greenSoft,
    color: FINOVA.greenDeep,
  },
  pending: { label: "Waitlisted", bg: FINOVA.amberBg, color: FINOVA.amber },
  waitlisted: { label: "Waitlisted", bg: FINOVA.amberBg, color: FINOVA.amber },
  rejected: { label: "Declined", bg: FINOVA.dangerBg, color: FINOVA.danger },
};

const COURT_STATUS_META = {
  active: { label: "Active", bg: FINOVA.greenSoft, color: FINOVA.greenDeep },
  pending: { label: "Pending", bg: FINOVA.amberBg, color: FINOVA.amber },
  closed: { label: "Closed", bg: FINOVA.dangerBg, color: FINOVA.danger },
  removed: { label: "Removed", bg: FINOVA.dangerBg, color: FINOVA.danger },
};

function getValidCoords(latVal, lngVal) {
  if (latVal == null || lngVal == null || latVal === "" || lngVal === "") {
    return null;
  }
  const lat = Number(latVal);
  const lng = Number(lngVal);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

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
            color={filled ? FINOVA.star : FINOVA.surfaceSubtle}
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
        <Ionicons name={icon} size={16} color={FINOVA.obsidian} />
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
      <Ionicons name="person" size={size * 0.46} color={FINOVA.textSubtle} />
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

  // Map & Court preview state (hybrid satellite default)
  const [mapType, setMapType] = useState("hybrid");
  const [courtPreviewOpen, setCourtPreviewOpen] = useState(false);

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
    Alert.alert(
      "Cancel Request",
      "Are you sure you want to cancel your spot/request?",
      [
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
      ]
    );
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
      await joinRequestApi.uploadProof(
        session.user_participation.id,
        proofAsset
      );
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

  const handleRequestAction = (
    requestId,
    action,
    needsProofConfirm = false
  ) => {
    const run = async () => {
      setActionLoading(true);
      try {
        await joinRequestApi[action](requestId);
        notify(
          "success",
          action === "approve" ? "Request approved" : "Request declined"
        );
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
        <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
        <Text style={styles.mutedText}>Loading session...</Text>
      </View>
    );
  }

  if (error && !session) {
    return (
      <View style={styles.centeredScreen}>
        <Ionicons
          name="alert-circle-outline"
          size={38}
          color={FINOVA.danger}
        />
        <Text style={styles.errorTitle}>Session not found</Text>
        <Text style={styles.mutedText}>{error}</Text>
        <TouchableOpacity
          style={[styles.primaryBtn, { marginTop: 8 }]}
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
  const maxPlayers = Number(session.max_players) || 0;
  const openSlots = session.open_slots ?? Math.max(0, maxPlayers - confirmedCount);
  const fillPct =
    maxPlayers > 0
      ? Math.min(100, Math.round((confirmedCount / maxPlayers) * 100))
      : 0;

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
    isOrganizer &&
    (session.status === "published" || session.status === "full");

  const venueName = session.venue?.venue_name || session.court?.name || "TBD";
  const venueAddress = session.venue?.address || session.court?.address || "";
  const venueArea = session.venue?.city_or_area || "";
  const locationText =
    venueAddress && venueArea && !venueAddress.includes(venueArea)
      ? `${venueAddress}, ${venueArea}`
      : venueAddress || venueArea;

  const courtCoords = getValidCoords(
    session.court?.latitude ?? session.venue?.latitude,
    session.court?.longitude ?? session.venue?.longitude
  );

  const courtPreviewObj = courtCoords
    ? {
        id: session.court?.id || session.court_id || session.id,
        name: venueName,
        address: locationText,
        latitude: courtCoords.lat,
        longitude: courtCoords.lng,
        status: session.court?.status,
      }
    : null;

  const courtStatusMeta =
    session.court?.status && COURT_STATUS_META[session.court.status]
      ? COURT_STATUS_META[session.court.status]
      : null;

  const mapQuery = [venueName !== "TBD" ? venueName : "", locationText]
    .filter(Boolean)
    .join(", ");
  const directionsUrl = courtCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${courtCoords.lat},${courtCoords.lng}`
    : mapQuery
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
          mapQuery
        )}`
      : null;

  const fullStreetViewUrl = courtPreviewObj
    ? buildStreetViewUrl(courtPreviewObj, { width: 800, height: 500 })
    : null;

  const qrUrl = imageUrl(session.payment_qr_image);
  const proofUrl = imageUrl(session.user_participation?.payment_proof_image);
  const requiresPayment = Boolean(
    session.payment_qr_image || session.estimated_cost_per_player
  );

  const closeReason = (() => {
    if (session.status === "full") return "This session is full.";
    if (session.status === "cancelled")
      return "This session has been cancelled.";
    if (session.status === "completed")
      return "This session has been completed.";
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
      <StatusBar barStyle="dark-content" backgroundColor={FINOVA.canvas} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadSession("refresh")}
            tintColor={FINOVA.greenPrimary}
            colors={[FINOVA.greenPrimary]}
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
              color={
                feedback.type === "error" ? FINOVA.danger : FINOVA.greenDeep
              }
            />
            <Text
              style={[
                styles.feedbackText,
                {
                  color:
                    feedback.type === "error"
                      ? FINOVA.danger
                      : FINOVA.greenDeep,
                },
              ]}
            >
              {feedback.text}
            </Text>
          </View>
        )}

        {/* Header Hero Card */}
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
                Hosted by{" "}
                <Text style={styles.organizerSubBold}>
                  {session.organizer.display_name}
                </Text>
              </Text>
            </TouchableOpacity>
          )}

          {/* Quick Pill Meta Row */}
          <View style={styles.heroMetaPills}>
            {session.playing_format ? (
              <View style={styles.metaPill}>
                <Text style={styles.metaPillText}>
                  {PLAYING_FORMATS[session.playing_format] ||
                    session.playing_format}
                </Text>
              </View>
            ) : null}
            {session.skill_level ? (
              <View style={styles.metaPillGreen}>
                <Text style={styles.metaPillGreenText}>
                  {SKILL_LEVELS[session.skill_level] || session.skill_level}
                </Text>
              </View>
            ) : null}
            <View style={styles.metaPill}>
              <Text style={styles.metaPillText}>
                {session.estimated_cost_per_player &&
                Number(session.estimated_cost_per_player) > 0
                  ? `₱${Number(session.estimated_cost_per_player).toFixed(0)} / player`
                  : "Free"}
              </Text>
            </View>
          </View>

          {/* Organizer Quick Action Pills (Finova Action Row) */}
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
                activeOpacity={0.8}
              >
                <Ionicons
                  name="pencil-outline"
                  size={14}
                  color={FINOVA.obsidian}
                />
                <Text style={styles.manageBtnText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.manageBtn}
                onPress={handleCompleteSession}
                disabled={actionLoading}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="checkmark-done-outline"
                  size={14}
                  color={FINOVA.greenDeep}
                />
                <Text style={styles.manageBtnText}>Complete</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.manageBtn, styles.manageBtnDanger]}
                onPress={() => setCancelModalOpen(true)}
                disabled={actionLoading}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="close-outline"
                  size={15}
                  color={FINOVA.danger}
                />
                <Text
                  style={[styles.manageBtnText, { color: FINOVA.danger }]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Join / Capacity Progress Card (Finova Limits-Inspired) */}
        <View style={styles.card}>
          <View style={styles.capacityTopRow}>
            <Text style={styles.cardHeadingInline}>Court spots</Text>
            <Text style={styles.capacityCount}>
              {confirmedCount} / {maxPlayers} confirmed
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${fillPct}%`,
                  backgroundColor:
                    openSlots <= 0 ? FINOVA.amber : FINOVA.greenPrimary,
                },
              ]}
            />
          </View>

          <Text style={styles.slotsSub}>
            {openSlots > 0
              ? `${openSlots} slot${openSlots !== 1 ? "s" : ""} available`
              : "No slots remaining"}
          </Text>

          <View style={styles.joinActionWrap}>
            {isAdmin ? (
              <View style={styles.statusBoxMuted}>
                <Ionicons
                  name="shield-outline"
                  size={17}
                  color={FINOVA.textMuted}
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
                    color={FINOVA.greenDeep}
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
                    <Text style={styles.dangerOutlineBtnText}>
                      Cancel my spot
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : isPending ? (
              <View style={{ gap: 12 }}>
                <View style={styles.statusBoxAmber}>
                  <Ionicons
                    name="hourglass-outline"
                    size={17}
                    color={FINOVA.amber}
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
                        onPress={() =>
                          setPreviewImageUrl(proofAsset?.uri || proofUrl)
                        }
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
                        color={FINOVA.text}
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
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={styles.primaryBtnText}>
                            Upload Proof
                          </Text>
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
                  <Ionicons
                    name="close-outline"
                    size={16}
                    color={FINOVA.danger}
                  />
                  <Text style={styles.dangerOutlineBtnText}>
                    Cancel Request
                  </Text>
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
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {canJoinAsOrganizer
                      ? "Join as a Player"
                      : "Request to Join"}
                  </Text>
                )}
              </TouchableOpacity>
            ) : (
              <View style={styles.statusBoxMuted}>
                <Ionicons
                  name="information-circle-outline"
                  size={17}
                  color={FINOVA.textMuted}
                />
                <Text style={styles.statusBoxMutedText}>{closeReason}</Text>
              </View>
            )}
          </View>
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
                  color={FINOVA.greenDeep}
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
                  placeholderTextColor={FINOVA.textSubtle}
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
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Submit Rating</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Session Details + Embedded Hybrid Map */}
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
            <DetailRow icon="location-outline" label="Court" value={venueName} />
            <DetailRow
              icon="map-outline"
              label="Address"
              value={locationText || "TBD"}
            />
            <DetailRow
              icon="people-outline"
              label="Format"
              value={
                PLAYING_FORMATS[session.playing_format] ||
                session.playing_format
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

          {/* Embedded Google Map (Hybrid Default) -> Tap Green Pin for Court Details & Street View */}
          {courtCoords && (
            <View style={styles.mapCardWrap}>
              <MapView
                key={`${courtPreviewObj.id}-${courtCoords.lat}-${courtCoords.lng}`}
                provider={PROVIDER_GOOGLE}
                style={StyleSheet.absoluteFill}
                mapType={mapType}
                customMapStyle={
                  mapType === "standard" ? CLEAN_MAP_STYLE : undefined
                }
                initialRegion={{
                  latitude: courtCoords.lat,
                  longitude: courtCoords.lng,
                  latitudeDelta: 0.008,
                  longitudeDelta: 0.008,
                }}
              >
                <Marker
                  key={`court-pin-${courtPreviewOpen ? "sel" : "def"}`}
                  coordinate={{
                    latitude: courtCoords.lat,
                    longitude: courtCoords.lng,
                  }}
                  onPress={(e) => {
                    e.stopPropagation();
                    setCourtPreviewOpen(true);
                  }}
                  tracksViewChanges={false}
                >
                  <View
                    style={[
                      styles.pinOuter,
                      courtPreviewOpen && styles.pinOuterSelected,
                    ]}
                  >
                    <Ionicons
                      name="tennisball"
                      size={courtPreviewOpen ? 15 : 13}
                      color={
                        courtPreviewOpen ? FINOVA.lime : FINOVA.obsidian
                      }
                    />
                  </View>
                </Marker>
              </MapView>

              <TouchableOpacity
                style={styles.mapLayerBtn}
                onPress={() =>
                  setMapType((t) => (t === "standard" ? "hybrid" : "standard"))
                }
                activeOpacity={0.85}
              >
                <Ionicons
                  name={
                    mapType === "standard" ? "layers-outline" : "map-outline"
                  }
                  size={17}
                  color={FINOVA.obsidian}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.mapPreviewPill}
                onPress={() => setCourtPreviewOpen(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="eye-outline" size={12} color={FINOVA.lime} />
                <Text style={styles.mapPreviewPillText}>
                  Tap pin for court preview
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {directionsUrl && (
            <TouchableOpacity
              style={[styles.secondaryBtn, { marginTop: 14 }]}
              onPress={() => Linking.openURL(directionsUrl)}
              activeOpacity={0.85}
            >
              <Ionicons
                name="navigate-outline"
                size={15}
                color={FINOVA.text}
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
            <Text style={styles.cardHeadingInline}>Participants</Text>
            <Text style={styles.mutedText}>
              {confirmedCount} / {session.max_players} confirmed
            </Text>
          </View>

          {participants.length === 0 ? (
            <Text style={[styles.mutedText, { marginTop: 10 }]}>
              No participants yet.
            </Text>
          ) : (
            <View style={{ marginTop: 6 }}>
              {participants.map((p, idx) => {
                const pStatus = PARTICIPANT_STATUS_META[p.status] || {
                  label: p.status,
                  bg: FINOVA.surfaceMuted,
                  color: FINOVA.textMuted,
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
                          <Text
                            style={styles.participantName}
                            numberOfLines={1}
                          >
                            {p.user?.display_name || "Player"}
                          </Text>
                          {p.user?.id === session.organizer_id && (
                            <Text style={styles.orgTag}>Host</Text>
                          )}
                        </View>
                        <Text style={styles.participantSkill}>
                          {SKILL_LEVELS[p.user?.skill_level] || "Skill not set"}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {isOrganizer && pProof && (
                      <TouchableOpacity
                        onPress={() => setPreviewImageUrl(pProof)}
                      >
                        <Image
                          source={{ uri: pProof }}
                          style={styles.miniProofThumb}
                        />
                      </TouchableOpacity>
                    )}

                    <View
                      style={[styles.badge, { backgroundColor: pStatus.bg }]}
                    >
                      <Text
                        style={[styles.badgeText, { color: pStatus.color }]}
                      >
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
                            size={15}
                            color={FINOVA.greenDeep}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          disabled={actionLoading}
                          onPress={() => handleRequestAction(p.id, "reject")}
                        >
                          <Ionicons
                            name="close"
                            size={15}
                            color={FINOVA.danger}
                          />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Organizer Card */}
        {session.organizer && (
          <View style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.cardHeadingInline}>Organizer</Text>
              {isAuthenticated && !isOrganizer && (
                <TouchableOpacity
                  style={styles.reportBtn}
                  onPress={() => setReportModalOpen(true)}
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
                  {SKILL_LEVELS[session.organizer.skill_level] ||
                    "Skill not set"}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={17}
                color={FINOVA.textSubtle}
              />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Court Details + Street View Preview Bottom Sheet */}
      <Modal
        visible={courtPreviewOpen && !!courtPreviewObj}
        transparent
        animationType="slide"
        onRequestClose={() => setCourtPreviewOpen(false)}
      >
        <TouchableOpacity
          style={styles.courtSheetBackdrop}
          activeOpacity={1}
          onPress={() => setCourtPreviewOpen(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.courtSheetCard}
            onPress={() => {}}
          >
            <View style={styles.courtSheetHandle} />

            {courtPreviewObj && (
              <TouchableOpacity
                activeOpacity={fullStreetViewUrl ? 0.9 : 1}
                disabled={!fullStreetViewUrl}
                onPress={() => {
                  if (!fullStreetViewUrl) return;
                  setCourtPreviewOpen(false);
                  setPreviewImageUrl(fullStreetViewUrl);
                }}
              >
                <CourtPreviewImage
                  court={courtPreviewObj}
                  height={165}
                  style={{ marginBottom: 14 }}
                />
              </TouchableOpacity>
            )}

            <View style={styles.courtSheetHeader}>
              <View style={styles.detailIconBox}>
                <Ionicons
                  name="location-outline"
                  size={18}
                  color={FINOVA.obsidian}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.courtSheetTitleRow}>
                  <Text style={styles.courtSheetName} numberOfLines={2}>
                    {venueName}
                  </Text>
                  {courtStatusMeta && (
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: courtStatusMeta.bg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: courtStatusMeta.color },
                        ]}
                      >
                        {courtStatusMeta.label}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.courtSheetAddr}>
                  {locationText || "Address not specified"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setCourtPreviewOpen(false)}
                hitSlop={10}
              >
                <Ionicons name="close" size={22} color={FINOVA.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.courtSheetActions}>
              {directionsUrl && (
                <TouchableOpacity
                  style={styles.courtDirBtn}
                  onPress={() => Linking.openURL(directionsUrl)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="navigate" size={15} color="#FFFFFF" />
                  <Text style={styles.courtDirBtnText}>Get Directions</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.courtCloseBtn}
                onPress={() => setCourtPreviewOpen(false)}
                activeOpacity={0.85}
              >
                <Text style={styles.courtCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Fullscreen Image Preview Modal (QR / Proof / Street View) */}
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
              placeholderTextColor={FINOVA.textSubtle}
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
              placeholderTextColor={FINOVA.textSubtle}
              value={reportReason}
              onChangeText={setReportReason}
            />
            <TextInput
              style={[styles.reviewInput, { marginTop: 10 }]}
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
  scrollContent: { padding: 16, paddingBottom: 44 },
  feedbackBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  feedbackError: {
    backgroundColor: FINOVA.dangerBg,
    borderColor: FINOVA.dangerBorder,
  },
  feedbackSuccess: {
    backgroundColor: FINOVA.greenSoft,
    borderColor: "rgba(95, 152, 72, 0.35)",
  },
  feedbackText: { flex: 1, fontFamily: FONT.medium, fontSize: 13 },
  card: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 18,
    marginBottom: 14,
    ...CARD_SHADOW,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  sessionTitle: {
    flex: 1,
    fontFamily: FONT.semibold,
    fontSize: 20,
    color: FINOVA.text,
    letterSpacing: -0.45,
    lineHeight: 26,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontFamily: FONT.medium, fontSize: 11 },
  organizerSub: {
    marginTop: 6,
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  organizerSubBold: { fontFamily: FONT.semibold, color: FINOVA.text },
  heroMetaPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 12,
  },
  metaPill: {
    backgroundColor: FINOVA.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  metaPillText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.textSecondary,
  },
  metaPillGreen: {
    backgroundColor: FINOVA.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  metaPillGreenText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.greenDeep,
  },
  manageRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  manageBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.border,
    backgroundColor: FINOVA.surfaceMuted,
  },
  manageBtnDanger: {
    borderColor: FINOVA.dangerBorder,
    backgroundColor: FINOVA.dangerBg,
  },
  manageBtnText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.text,
  },
  cardHeading: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.25,
    marginBottom: 12,
  },
  cardHeadingInline: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.25,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },

  // Capacity Bar & Join Action
  capacityTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 9,
  },
  capacityCount: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: FINOVA.text,
    fontVariant: ["tabular-nums"],
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: FINOVA.surfaceMuted,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  slotsSub: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    marginTop: 7,
  },
  joinActionWrap: {
    marginTop: 14,
  },
  statusBoxMuted: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FINOVA.surfaceMuted,
    padding: 13,
    borderRadius: 14,
  },
  statusBoxMutedText: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  statusBoxSuccess: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FINOVA.greenSoft,
    padding: 13,
    borderRadius: 14,
  },
  statusBoxSuccessText: {
    flex: 1,
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.greenDeep,
  },
  statusBoxAmber: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FINOVA.amberBg,
    padding: 13,
    borderRadius: 14,
  },
  statusBoxAmberText: {
    flex: 1,
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.amber,
  },
  proofBox: {
    borderWidth: 1,
    borderColor: FINOVA.border,
    backgroundColor: FINOVA.canvas,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  proofTitle: { fontFamily: FONT.semibold, fontSize: 14, color: FINOVA.text },
  proofSub: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    lineHeight: 18,
  },
  proofThumb: {
    width: 140,
    height: 140,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FINOVA.border,
  },
  primaryBtn: {
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: "#FFFFFF",
    letterSpacing: -0.1,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: FINOVA.surfaceMuted,
    borderWidth: 1,
    borderColor: FINOVA.border,
    paddingVertical: 12,
    borderRadius: 999,
  },
  secondaryBtnText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.text,
  },
  dangerOutlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: FINOVA.dangerBorder,
    backgroundColor: FINOVA.dangerBg,
    paddingVertical: 12,
    borderRadius: 999,
  },
  dangerOutlineBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: FINOVA.danger,
  },
  btnDisabled: { opacity: 0.55 },
  description: {
    fontFamily: FONT.regular,
    fontSize: 14,
    lineHeight: 21,
    color: FINOVA.textSecondary,
    marginBottom: 16,
  },
  detailsGrid: { gap: 13 },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  detailIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.textSubtle,
  },
  detailValue: {
    fontFamily: FONT.medium,
    fontSize: 14,
    color: FINOVA.text,
    marginTop: 1,
  },

  // Embedded Map + Pin Styles
  mapCardWrap: {
    height: 185,
    borderRadius: 18,
    overflow: "hidden",
    marginTop: 16,
    borderWidth: 1,
    borderColor: FINOVA.border,
    position: "relative",
  },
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
  mapLayerBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderWidth: 1,
    borderColor: FINOVA.border,
    alignItems: "center",
    justifyContent: "center",
    ...CARD_SHADOW,
  },
  mapPreviewPill: {
    position: "absolute",
    left: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(19, 21, 20, 0.86)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  mapPreviewPillText: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 11,
  },

  // Court Details Bottom Sheet Modal
  courtSheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(19, 21, 20, 0.45)",
    justifyContent: "flex-end",
  },
  courtSheetCard: {
    backgroundColor: FINOVA.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 34 : 22,
    ...FLOAT_SHADOW,
  },
  courtSheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: FINOVA.surfaceSubtle,
    alignSelf: "center",
    marginBottom: 14,
  },
  courtSheetHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },
  courtSheetTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  courtSheetName: {
    fontFamily: FONT.semibold,
    fontSize: 16,
    color: FINOVA.text,
    letterSpacing: -0.3,
  },
  courtSheetAddr: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
    marginTop: 4,
    lineHeight: 18,
  },
  courtSheetActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  courtDirBtn: {
    flex: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 13,
    borderRadius: 999,
  },
  courtDirBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: "#FFFFFF",
  },
  courtCloseBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: FINOVA.surfaceMuted,
    borderWidth: 1,
    borderColor: FINOVA.border,
    paddingVertical: 13,
    borderRadius: 999,
  },
  courtCloseBtnText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.text,
  },

  qrCenter: { alignItems: "center" },
  qrImage: {
    width: 210,
    height: 210,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FINOVA.border,
    backgroundColor: "#FFFFFF",
  },
  tapHint: {
    marginTop: 7,
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textSubtle,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  participantProfileBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarFallback: {
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  nameBadgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  participantName: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
  },
  orgTag: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.greenDeep,
  },
  participantSkill: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    marginTop: 1,
  },
  miniProofThumb: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FINOVA.border,
  },
  approveRow: { flexDirection: "row", gap: 6 },
  approveBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(95, 152, 72, 0.45)",
    backgroundColor: FINOVA.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rejectBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FINOVA.dangerBorder,
    backgroundColor: FINOVA.dangerBg,
    alignItems: "center",
    justifyContent: "center",
  },
  organizerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 8,
  },
  reportBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  reportBtnText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textSubtle,
  },
  starsRow: { flexDirection: "row", gap: 4 },
  ratedRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  reviewInput: {
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    borderRadius: 14,
    padding: 13,
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
    minHeight: 82,
    backgroundColor: FINOVA.surfaceMuted,
  },
  mutedText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  imageModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(19, 21, 20, 0.92)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  fullscreenImage: { width: "100%", height: "75%" },
  closeImageHint: {
    fontFamily: FONT.regular,
    color: "rgba(255, 255, 255, 0.72)",
    marginTop: 14,
    fontSize: 13,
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
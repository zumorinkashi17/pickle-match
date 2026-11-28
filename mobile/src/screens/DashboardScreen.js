// mobile/src/screens/DashboardScreen.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Alert,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { imageUrl, joinRequestApi, notificationApi } from "../api";
import { useRealtime } from "../hooks/useRealtime";
import SessionCard from "../components/SessionCard";
import { AmbientWash } from "../components/AmbientHeader";
import { BrandLogo } from "../components/BrandLogo";
import {
  FINOVA,
  FONT,
  TOP_INSET,
  TAB_BAR_OFFSET,
  CARD_SHADOW,
} from "../theme/finovaTheme";

function formatDate(value, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  if (withTime) {
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function EmptyState({ icon, title, text, actionLabel, onAction }) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name={icon} size={22} color={FINOVA.obsidian} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {text ? <Text style={styles.emptyText}>{text}</Text> : null}
      {actionLabel && onAction ? (
        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={onAction}
          activeOpacity={0.85}
        >
          <Text style={styles.emptyActionText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();

  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("upcoming");

  const firstName = user?.display_name?.split(" ")[0] || "Player";
  const avatarSrc = imageUrl(user?.profile_image);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const nextSession = upcomingSessions[0] || null;

  const openPlayerProfile = (playerId) => {
    if (!playerId) return;
    if (playerId === user?.id) {
      navigation?.navigate?.("Profile");
    } else {
      navigation?.navigate?.("PlayerProfile", { playerId });
    }
  };

  const loadData = useCallback(async (mode = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else if (mode === "initial") setLoading(true);

    try {
      const [upcomingRes, requestsRes, notifRes] = await Promise.allSettled([
        joinRequestApi.getUpcoming(),
        joinRequestApi.getMyRequests(),
        notificationApi.list({ limit: 5 }),
      ]);

      if (upcomingRes.status === "fulfilled") {
        setUpcomingSessions(
          upcomingRes.value?.data ?? upcomingRes.value ?? []
        );
      }
      if (requestsRes.status === "fulfilled") {
        const list = requestsRes.value?.data ?? requestsRes.value ?? [];
        setPendingRequests(list.filter((r) => r.status === "pending"));
      }
      if (notifRes.status === "fulfilled") {
        setNotifications(notifRes.value?.data ?? notifRes.value ?? []);
      }
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData("initial");
  }, [loadData]);

  const subscriptions = useMemo(() => {
    if (!user?.id) return [];
    return [
      { table: "sessions" },
      { table: "session_participants", filter: `user_id=eq.${user.id}` },
      { table: "notifications", filter: `user_id=eq.${user.id}` },
    ];
  }, [user?.id]);

  const handleSilentReload = useCallback(() => {
    loadData("silent");
  }, [loadData]);

  useRealtime(
    `dashboard-${user?.id || "anon"}`,
    subscriptions,
    handleSilentReload,
    !!user?.id
  );

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out of PickleMatch?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          try {
            await logout();
          } catch (err) {
            Alert.alert("Error", err.message || "Failed to log out.");
          }
        },
      },
    ]);
  };

  const handleCancelRequest = (requestId) => {
    Alert.alert(
      "Cancel Join Request",
      "Are you sure you want to cancel this join request?",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Cancel Request",
          style: "destructive",
          onPress: async () => {
            try {
              await joinRequestApi.cancel(requestId);
              setPendingRequests((prev) =>
                prev.filter((r) => r.id !== requestId)
              );
            } catch (error) {
              Alert.alert(
                "Error",
                error.message || "Failed to cancel request."
              );
            }
          },
        },
      ]
    );
  };

  const handleNotificationPress = async (notification) => {
    if (!notification.is_read) {
      try {
        await notificationApi.markAsRead(notification.id);
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === notification.id ? { ...item, is_read: true } : item
          )
        );
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    }

    if (notification.related_session_id) {
      navigation?.navigate?.("SessionDetails", {
        sessionId: notification.related_session_id,
      });
    }
  };

  const shortcuts = [
    {
      label: "Find Game",
      icon: "compass-outline",
      onPress: () => navigation?.navigate?.("Find a Game"),
    },
    {
      label: "Host",
      icon: "add-circle-outline",
      onPress: () => navigation?.navigate?.("Create"),
    },
    {
      label: "Courts",
      icon: "location-outline",
      onPress: () => navigation?.navigate?.("Venues"),
    },
    {
      label: "Profile",
      icon: "person-outline",
      onPress: () => navigation?.navigate?.("Profile"),
    },
  ];

  const tabs = [
    { key: "upcoming", label: "Upcoming", count: upcomingSessions.length },
    { key: "requests", label: "Requests", count: pendingRequests.length },
    { key: "notifications", label: "Alerts", count: unreadCount },
  ];

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Seamless Botanical Green Wash */}
      <AmbientWash height={330} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData("refresh")}
            tintColor="#FFFFFF"
            colors={[FINOVA.greenPrimary]}
          />
        }
      >
        {/* Finova-style Top Bar: Flat Geometric Brand Left, Frosted Actions Right */}
        <View style={styles.topBar}>
          <BrandLogo tone="light" size={22} />

          <View style={styles.topActions}>
            <TouchableOpacity
              style={styles.glassCircleBtn}
              onPress={() => setActiveTab("notifications")}
              activeOpacity={0.8}
            >
              <Ionicons
                name="notifications-outline"
                size={18}
                color="#FFFFFF"
              />
              {unreadCount > 0 && <View style={styles.unreadPing} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.glassCircleBtn}
              onPress={() => navigation?.navigate?.("Profile")}
              onLongPress={handleLogout}
              activeOpacity={0.85}
            >
              {avatarSrc ? (
                <Image source={{ uri: avatarSrc }} style={styles.avatarImg} />
              ) : (
                <Text style={styles.avatarInitial}>
                  {firstName.charAt(0).toUpperCase()}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Matte Obsidian Hero Card (Matches Finova Top Feature Card) */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <Text style={styles.heroTitle} numberOfLines={2}>
              {nextSession
                ? nextSession.session_title
                : `Ready to Play,\n${firstName}?`}
            </Text>

            <Text style={styles.heroSub} numberOfLines={1}>
              {nextSession
                ? `${formatDate(nextSession.session_date)}${
                    nextSession.court?.name ? ` · ${nextSession.court.name}` : ""
                  }`
                : "Discover open courts and join matches."}
            </Text>

            <TouchableOpacity
              style={styles.heroPillBtn}
              onPress={() =>
                nextSession
                  ? navigation?.navigate?.("SessionDetails", {
                      sessionId: nextSession.id,
                    })
                  : navigation?.navigate?.("Find a Game")
              }
              activeOpacity={0.85}
            >
              <Text style={styles.heroPillText}>
                {nextSession ? "View Match" : "Get Started"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Subtle 3x3 Dark Glass Tile Motif */}
          <View style={styles.heroTileGrid} pointerEvents="none">
            {[
              null,
              null,
              null,
              "tennisball-outline",
              "location-outline",
              "trophy-outline",
              null,
              null,
              null,
            ].map((iconName, idx) => (
              <View
                key={idx}
                style={[styles.heroTile, iconName && styles.heroTileLit]}
              >
                {iconName ? (
                  <Ionicons
                    name={iconName}
                    size={13}
                    color={idx === 4 ? FINOVA.lime : "rgba(255,255,255,0.88)"}
                  />
                ) : null}
              </View>
            ))}
          </View>
        </View>

        {/* Overview Section (Finova 2-Column Minimal Stat Cards) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <TouchableOpacity onPress={handleLogout} hitSlop={8}>
            <Text style={styles.sectionAction}>Log Out</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.balanceRow}>
          <TouchableOpacity
            style={[
              styles.balanceCard,
              activeTab === "upcoming" && styles.balanceCardActive,
            ]}
            onPress={() => setActiveTab("upcoming")}
            activeOpacity={0.85}
          >
            <View style={styles.balanceIconCircle}>
              <Ionicons
                name="calendar-outline"
                size={17}
                color={FINOVA.obsidian}
              />
            </View>
            <Text style={styles.balanceLabel}>Upcoming Games</Text>
            <Text style={styles.balanceValue}>{upcomingSessions.length}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.balanceCard,
              activeTab === "requests" && styles.balanceCardActive,
            ]}
            onPress={() => setActiveTab("requests")}
            activeOpacity={0.85}
          >
            <View style={styles.balanceIconCircle}>
              <Ionicons
                name="hourglass-outline"
                size={17}
                color={FINOVA.obsidian}
              />
            </View>
            <Text style={styles.balanceLabel}>Pending Requests</Text>
            <Text style={styles.balanceValue}>{pendingRequests.length}</Text>
          </TouchableOpacity>
        </View>

        {/* Shortcuts Card (Finova 4-Icon Row) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Shortcuts</Text>
        </View>

        <View style={styles.shortcutsCard}>
          {shortcuts.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.shortcutItem}
              onPress={item.onPress}
              activeOpacity={0.8}
            >
              <View style={styles.shortcutIconCircle}>
                <Ionicons name={item.icon} size={19} color={FINOVA.obsidian} />
              </View>
              <Text style={styles.shortcutLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Activity Feed Header & Pill Switcher */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
        </View>

        <View style={styles.segmentBar}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.segmentPill, isActive && styles.segmentPillActive]}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.segmentText,
                    isActive && styles.segmentTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
                {tab.count > 0 && (
                  <Text
                    style={[
                      styles.segmentCount,
                      isActive && styles.segmentCountActive,
                    ]}
                  >
                    {tab.count}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tab Content */}
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
            <Text style={styles.loadingText}>Loading your sessions...</Text>
          </View>
        ) : (
          <>
            {activeTab === "upcoming" &&
              (upcomingSessions.length === 0 ? (
                <EmptyState
                  icon="calendar-outline"
                  title="No upcoming sessions"
                  text="Browse open games nearby or host a new match."
                  actionLabel="Find a Game"
                  onAction={() => navigation?.navigate?.("Find a Game")}
                />
              ) : (
                <View>
                  {upcomingSessions.map((session) => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      showOrganizer
                      onPress={() =>
                        navigation?.navigate?.("SessionDetails", {
                          sessionId: session.id,
                        })
                      }
                    />
                  ))}
                </View>
              ))}

            {activeTab === "requests" &&
              (pendingRequests.length === 0 ? (
                <EmptyState
                  icon="hourglass-outline"
                  title="No pending requests"
                  text="Join requests you send to organizers will appear here."
                  actionLabel="Find a Game"
                  onAction={() => navigation?.navigate?.("Find a Game")}
                />
              ) : (
                <View style={styles.listGap}>
                  {pendingRequests.map((request) => {
                    const venueText =
                      request.session?.court?.name ||
                      [
                        request.session?.venue?.venue_name,
                        request.session?.venue?.city_or_area,
                      ]
                        .filter(Boolean)
                        .join(", ");
                    const orgId =
                      request.session?.organizer?.id ||
                      request.session?.organizer_id;

                    return (
                      <View key={request.id} style={styles.requestCard}>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() =>
                            navigation?.navigate?.("SessionDetails", {
                              sessionId: request.session?.id,
                            })
                          }
                        >
                          <View style={styles.requestHeader}>
                            <Text
                              style={styles.requestTitle}
                              numberOfLines={1}
                            >
                              {request.session?.session_title || "Session"}
                            </Text>
                            <View style={styles.pendingBadge}>
                              <Text style={styles.pendingBadgeText}>
                                Pending
                              </Text>
                            </View>
                          </View>

                          <View style={styles.requestMetaList}>
                            <Text style={styles.requestMetaText}>
                              {formatDate(request.session?.session_date)} ·{" "}
                              {request.session?.start_time} -{" "}
                              {request.session?.end_time}
                            </Text>
                            {venueText ? (
                              <Text
                                style={styles.requestMetaText}
                                numberOfLines={1}
                              >
                                {venueText}
                              </Text>
                            ) : null}
                          </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => openPlayerProfile(orgId)}
                          disabled={!orgId}
                          hitSlop={6}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.requestOrganizer}>
                            Host ·{" "}
                            <Text style={styles.requestOrganizerLink}>
                              {request.session?.organizer?.display_name ||
                                "Unknown"}
                            </Text>{" "}
                            · {formatDate(request.requested_at)}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.cancelReqBtn}
                          onPress={() => handleCancelRequest(request.id)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.cancelReqBtnText}>
                            Cancel Request
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              ))}

            {activeTab === "notifications" &&
              (notifications.length === 0 ? (
                <EmptyState
                  icon="notifications-off-outline"
                  title="No notifications"
                  text="You're all caught up."
                />
              ) : (
                <View style={styles.notifCard}>
                  {notifications.map((notification, index) => (
                    <TouchableOpacity
                      key={notification.id}
                      style={[
                        styles.notifItem,
                        index === 0 && { borderTopWidth: 0 },
                      ]}
                      onPress={() => handleNotificationPress(notification)}
                      activeOpacity={0.75}
                    >
                      <View
                        style={[
                          styles.notifIconCircle,
                          !notification.is_read && styles.notifIconUnread,
                        ]}
                      >
                        <Ionicons
                          name="notifications-outline"
                          size={15}
                          color={
                            notification.is_read
                              ? FINOVA.textMuted
                              : FINOVA.greenDeep
                          }
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.notifHeader}>
                          <Text
                            style={[
                              styles.notifTitle,
                              !notification.is_read && styles.notifTitleUnread,
                            ]}
                            numberOfLines={1}
                          >
                            {notification.title}
                          </Text>
                          <Text style={styles.notifTime}>
                            {formatDate(notification.created_at, true)}
                          </Text>
                        </View>
                        <Text style={styles.notifMessage}>
                          {notification.message}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FINOVA.canvas,
  },
  scrollContent: {
    paddingTop: TOP_INSET + 2,
    paddingHorizontal: 18,
    paddingBottom: TAB_BAR_OFFSET,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  glassCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FINOVA.glass,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarInitial: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 14,
  },
  unreadPing: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: FINOVA.lime,
  },

  // Matte Obsidian Hero Card
  heroCard: {
    backgroundColor: FINOVA.obsidian,
    borderRadius: 24,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 22,
    ...CARD_SHADOW,
  },
  heroLeft: {
    flex: 1,
  },
  heroTitle: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.45,
  },
  heroSub: {
    fontFamily: FONT.regular,
    color: "rgba(255, 255, 255, 0.56)",
    fontSize: 12,
    marginTop: 5,
  },
  heroPillBtn: {
    alignSelf: "flex-start",
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: FINOVA.obsidianSoft,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
  },
  heroPillText: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 12,
    letterSpacing: -0.1,
  },
  heroTileGrid: {
    width: 94,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  heroTile: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTileLit: {
    backgroundColor: "#232624",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.09)",
  },

  // Sections
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: FONT.medium,
    fontSize: 14,
    color: FINOVA.text,
    letterSpacing: -0.2,
  },
  sectionAction: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textMuted,
  },

  // 2-Column Stat Cards
  balanceRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  balanceCard: {
    flex: 1,
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: FINOVA.border,
    ...CARD_SHADOW,
  },
  balanceCardActive: {
    borderColor: "rgba(95, 152, 72, 0.45)",
  },
  balanceIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  balanceLabel: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  balanceValue: {
    fontFamily: FONT.semibold,
    fontSize: 26,
    color: FINOVA.text,
    marginTop: 2,
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"],
  },

  // 4-Icon Shortcuts Card
  shortcutsCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: FINOVA.border,
    marginBottom: 20,
    ...CARD_SHADOW,
  },
  shortcutItem: {
    flex: 1,
    alignItems: "center",
    gap: 7,
  },
  shortcutIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  shortcutLabel: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textSecondary,
    letterSpacing: -0.1,
  },

  // Segmented Control
  segmentBar: {
    flexDirection: "row",
    backgroundColor: FINOVA.card,
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: FINOVA.border,
    marginBottom: 14,
    ...CARD_SHADOW,
  },
  segmentPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: 999,
  },
  segmentPillActive: {
    backgroundColor: FINOVA.obsidian,
  },
  segmentText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  segmentTextActive: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  segmentCount: {
    fontFamily: FONT.semibold,
    fontSize: 11,
    color: FINOVA.textSubtle,
    fontVariant: ["tabular-nums"],
  },
  segmentCountActive: {
    color: FINOVA.lime,
  },

  loadingBox: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  listGap: {
    gap: 12,
  },

  // Empty State
  emptyCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 26,
    alignItems: "center",
    ...CARD_SHADOW,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.2,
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

  // Requests Card
  requestCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 18,
    ...CARD_SHADOW,
  },
  requestHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  requestTitle: {
    flex: 1,
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.25,
  },
  pendingBadge: {
    backgroundColor: FINOVA.amberBg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pendingBadgeText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.amber,
  },
  requestMetaList: {
    marginTop: 8,
    gap: 3,
  },
  requestMetaText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  requestOrganizer: {
    marginTop: 10,
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  requestOrganizerLink: {
    fontFamily: FONT.medium,
    color: FINOVA.text,
  },
  cancelReqBtn: {
    marginTop: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: FINOVA.dangerBg,
    borderWidth: 1,
    borderColor: FINOVA.dangerBorder,
  },
  cancelReqBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: FINOVA.danger,
  },

  // Notifications Card
  notifCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    overflow: "hidden",
    ...CARD_SHADOW,
  },
  notifItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  notifIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  notifIconUnread: {
    backgroundColor: FINOVA.greenSoft,
  },
  notifHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  notifTitle: {
    flex: 1,
    fontFamily: FONT.medium,
    fontSize: 14,
    color: FINOVA.text,
  },
  notifTitleUnread: {
    fontFamily: FONT.semibold,
  },
  notifTime: {
    fontFamily: FONT.regular,
    fontSize: 11,
    color: FINOVA.textSubtle,
  },
  notifMessage: {
    marginTop: 3,
    fontFamily: FONT.regular,
    fontSize: 13,
    lineHeight: 18,
    color: FINOVA.textMuted,
  },
});
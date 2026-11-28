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
  Platform,
  Alert,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { imageUrl, joinRequestApi, notificationApi } from "../api";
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
  amber: "#d97706",
  amberBg: "#fffbeb",
  indigo: "#4f46e5",
  indigoBg: "#eef2ff",
  danger: "#dc2626",
  dangerBg: "#fef2f2",
  dangerBorder: "#fecaca",
};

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
        <Ionicons name={icon} size={26} color={COLORS.limeHover} />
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
          <Ionicons name="arrow-forward" size={16} color={COLORS.dark} />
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
        setUpcomingSessions(upcomingRes.value?.data ?? upcomingRes.value ?? []);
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
              Alert.alert("Error", error.message || "Failed to cancel request.");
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

  const stats = [
    {
      key: "upcoming",
      label: "Upcoming",
      value: upcomingSessions.length,
      icon: "calendar-outline",
      bg: COLORS.limeBg,
      color: COLORS.limeHover,
    },
    {
      key: "requests",
      label: "Pending",
      value: pendingRequests.length,
      icon: "hourglass-outline",
      bg: COLORS.amberBg,
      color: COLORS.amber,
    },
    {
      key: "notifications",
      label: "Unread",
      value: unreadCount,
      icon: "notifications-outline",
      bg: COLORS.indigoBg,
      color: COLORS.indigo,
    },
  ];

  const tabs = [
    { key: "upcoming", label: "Upcoming", count: upcomingSessions.length },
    { key: "requests", label: "Requests", count: pendingRequests.length },
    { key: "notifications", label: "Notifications", count: unreadCount },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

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
        {/* Compact Dark Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity
              style={styles.profilePill}
              onPress={() => navigation?.navigate?.("Profile")}
              activeOpacity={0.85}
            >
              {avatarSrc ? (
                <Image source={{ uri: avatarSrc }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>
                    {firstName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.greeting}>Welcome back,</Text>
                <Text style={styles.userName} numberOfLines={1}>
                  {firstName}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              activeOpacity={0.8}
            >
              <Ionicons name="log-out-outline" size={17} color="#fca5a5" />
              <Text style={styles.logoutBtnText}>Log Out</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.primaryAction}
              onPress={() => navigation?.navigate?.("Find a Game")}
              activeOpacity={0.85}
            >
              <Ionicons name="search" size={16} color={COLORS.dark} />
              <Text style={styles.primaryActionText}>Find a Game</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryAction}
              onPress={() => navigation?.navigate?.("Create")}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle-outline" size={17} color="#ffffff" />
              <Text style={styles.secondaryActionText}>Create Session</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Body */}
        <View style={styles.body}>
          {/* Stat Cards */}
          <View style={styles.statsRow}>
            {stats.map((stat) => {
              const isActive = activeTab === stat.key;
              return (
                <TouchableOpacity
                  key={stat.key}
                  style={[styles.statCard, isActive && styles.statCardActive]}
                  onPress={() => setActiveTab(stat.key)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.statIconBox, { backgroundColor: stat.bg }]}>
                    <Ionicons name={stat.icon} size={18} color={stat.color} />
                  </View>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel} numberOfLines={1}>
                    {stat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Segmented Tab Bar */}
          <View style={styles.tabBar}>
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tabPill, isActive && styles.tabPillActive]}
                  onPress={() => setActiveTab(tab.key)}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      isActive && styles.tabPillTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {tab.count > 0 && (
                    <View
                      style={[
                        styles.tabBadge,
                        isActive && styles.tabBadgeActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tabBadgeText,
                          isActive && styles.tabBadgeTextActive,
                        ]}
                      >
                        {tab.count}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Tab Content */}
          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={COLORS.lime} />
              <Text style={styles.loadingText}>Loading your sessions...</Text>
            </View>
          ) : (
            <>
              {activeTab === "upcoming" &&
                (upcomingSessions.length === 0 ? (
                  <EmptyState
                    icon="calendar-outline"
                    title="No upcoming sessions"
                    text="Browse available games near you or host your own session."
                    actionLabel="Find a Game"
                    onAction={() => navigation?.navigate?.("Find a Game")}
                  />
                ) : (
                  <View style={styles.listGap}>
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
                      const venueText = [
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
                              <View style={styles.requestMetaItem}>
                                <Ionicons
                                  name="calendar-outline"
                                  size={14}
                                  color={COLORS.textMuted}
                                />
                                <Text style={styles.requestMetaText}>
                                  {formatDate(request.session?.session_date)}
                                </Text>
                              </View>
                              <View style={styles.requestMetaItem}>
                                <Ionicons
                                  name="time-outline"
                                  size={14}
                                  color={COLORS.textMuted}
                                />
                                <Text style={styles.requestMetaText}>
                                  {request.session?.start_time} -{" "}
                                  {request.session?.end_time}
                                </Text>
                              </View>
                              {venueText ? (
                                <View style={styles.requestMetaItem}>
                                  <Ionicons
                                    name="location-outline"
                                    size={14}
                                    color={COLORS.textMuted}
                                  />
                                  <Text
                                    style={styles.requestMetaText}
                                    numberOfLines={1}
                                  >
                                    {venueText}
                                  </Text>
                                </View>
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
                              Organized by{" "}
                              <Text style={styles.requestOrganizerLink}>
                                {request.session?.organizer?.display_name ||
                                  "Unknown"}
                              </Text>{" "}
                              · Requested {formatDate(request.requested_at)}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.cancelReqBtn}
                            onPress={() => handleCancelRequest(request.id)}
                            activeOpacity={0.8}
                          >
                            <Ionicons
                              name="close-circle-outline"
                              size={16}
                              color={COLORS.danger}
                            />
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
                    text="You're all caught up!"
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
                            styles.unreadDot,
                            notification.is_read && styles.unreadDotRead,
                          ]}
                        />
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
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    backgroundColor: COLORS.dark,
    paddingTop: TOP_INSET,
    paddingHorizontal: 18,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  profilePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    flex: 1,
    marginRight: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: COLORS.lime,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.darkElevated,
    borderWidth: 2,
    borderColor: COLORS.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    color: COLORS.lime,
    fontSize: 18,
    fontWeight: "700",
  },
  greeting: {
    color: "#94a3b8",
    fontSize: 12,
  },
  userName: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(239, 68, 68, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.35)",
  },
  logoutBtnText: {
    color: "#fca5a5",
    fontSize: 13,
    fontWeight: "600",
  },
  quickActions: {
    flexDirection: "row",
    gap: 10,
  },
  primaryAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.lime,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryActionText: {
    color: COLORS.dark,
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.darkElevated,
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 12,
    borderRadius: 12,
  },
  secondaryActionText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  body: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  statCardActive: {
    borderColor: COLORS.lime,
  },
  statIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textMuted,
    marginTop: 2,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: COLORS.mutedBg,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  tabPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabPillActive: {
    backgroundColor: COLORS.card,
    elevation: 1,
  },
  tabPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  tabPillTextActive: {
    color: COLORS.text,
  },
  tabBadge: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  tabBadgeActive: {
    backgroundColor: COLORS.limeBg,
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textSubtle,
  },
  tabBadgeTextActive: {
    color: COLORS.limeHover,
  },
  loadingBox: {
    paddingVertical: 44,
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  listGap: {
    gap: 12,
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 26,
    alignItems: "center",
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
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
  requestCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  requestHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  requestTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  pendingBadge: {
    backgroundColor: COLORS.amberBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.amber,
  },
  requestMetaList: {
    marginTop: 10,
    gap: 5,
  },
  requestMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  requestMetaText: {
    fontSize: 13,
    color: COLORS.textMuted,
    flex: 1,
  },
  requestOrganizer: {
    marginTop: 10,
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  requestOrganizerLink: {
    color: COLORS.text,
    fontWeight: "600",
  },
  cancelReqBtn: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  cancelReqBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.danger,
  },
  notifCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  notifItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.lime,
    marginTop: 6,
  },
  unreadDotRead: {
    backgroundColor: "transparent",
  },
  notifHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  notifTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.text,
  },
  notifTitleUnread: {
    fontWeight: "700",
  },
  notifTime: {
    fontSize: 11,
    color: COLORS.textSubtle,
  },
  notifMessage: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textMuted,
  },
});
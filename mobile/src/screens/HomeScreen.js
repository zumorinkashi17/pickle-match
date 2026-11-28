import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  ImageBackground,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  ScrollView,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { publicApi } from "../api";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const TOP_INSET =
  Platform.OS === "android" ? (StatusBar.currentHeight || 28) + 12 : 54;

const COLORS = {
  dark: "#0f172a",
  darkCard: "#1e293b",
  lime: "#84cc16",
  limeHover: "#4d7c0f",
  limeBg: "rgba(132, 204, 22, 0.16)",
  white: "#ffffff",
  slate300: "#cbd5e1",
  slate400: "#94a3b8",
  border: "rgba(255,255,255,0.12)",
};

const ASSETS = {
  logo: require("../../assets/pickle-match.png"),
  court: require("../../assets/pickleball-court.jpg"),
  findLevel: require("../../assets/find-your-level.jpg"),
  organize: require("../../assets/organize-effortlessly.jpg"),
  neverMiss: require("../../assets/never-miss-a-game.jpg"),
};

const HIGHLIGHTS = [
  {
    icon: "people-outline",
    title: "Find Your Level",
    subtitle: "Balanced games with players at your skill",
    image: ASSETS.findLevel,
  },
  {
    icon: "calendar-outline",
    title: "Organize Fast",
    subtitle: "Create sessions & manage RSVPs in seconds",
    image: ASSETS.organize,
  },
  {
    icon: "notifications-outline",
    title: "Live Alerts",
    subtitle: "Instant updates on requests & court changes",
    image: ASSETS.neverMiss,
  },
];

function formatNumber(num) {
  if (num == null || Number.isNaN(Number(num))) return "—";
  const n = Number(num);
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M+`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K+`;
  return String(n);
}

export default function HomeScreen({ navigation }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let cancelled = false;
    publicApi
      .getStats()
      .then((res) => {
        if (!cancelled) {
          setStats(res?.data?.overview ?? res?.overview ?? res?.data ?? res ?? null);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch public stats:", err.status, err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Full-bleed Mobile Hero */}
        <ImageBackground
          source={ASSETS.court}
          style={styles.heroBg}
          resizeMode="cover"
        >
          <View style={styles.heroOverlay}>
            {/* Top Brand Bar */}
            <View style={styles.topBar}>
              <View style={styles.brandBadge}>
                <Image
                  source={ASSETS.logo}
                  style={styles.logo}
                  resizeMode="contain"
                />
                <Text style={styles.brandText}>PickleMatch</Text>
              </View>

              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>
                  {stats ? `${formatNumber(stats.total_players)} Players` : "Live"}
                </Text>
              </View>
            </View>

            {/* Bottom Hero Copy */}
            <View style={styles.heroBottom}>
              <View style={styles.tagPill}>
                <Ionicons name="sparkles" size={13} color={COLORS.lime} />
                <Text style={styles.tagText}>Skill-based matchmaking</Text>
              </View>

              <Text style={styles.headline}>
                Find Your Perfect{"\n"}
                <Text style={{ color: COLORS.lime }}>Pickleball Match</Text>
              </Text>

              <Text style={styles.subheadline}>
                Join open games near you, match with players at your level, and
                hit the court faster.
              </Text>

              {/* Compact Stats Row */}
              <View style={styles.statsRow}>
                <View style={styles.statChip}>
                  <Text style={styles.statNum}>
                    {stats ? formatNumber(stats.total_players) : "—"}
                  </Text>
                  <Text style={styles.statLbl}>Players</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statChip}>
                  <Text style={styles.statNum}>
                    {stats
                      ? formatNumber(stats.active_venues ?? stats.total_venues)
                      : "—"}
                  </Text>
                  <Text style={styles.statLbl}>Courts</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statChip}>
                  <Text style={styles.statNum}>
                    {stats ? formatNumber(stats.sessions_this_week) : "—"}
                  </Text>
                  <Text style={styles.statLbl}>This Week</Text>
                </View>
              </View>
            </View>
          </View>
        </ImageBackground>

        {/* Horizontal Swipeable Feature Cards */}
        <View style={styles.highlightsSection}>
          <Text style={styles.sectionTitle}>Built for the court</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {HIGHLIGHTS.map((item) => (
              <View key={item.title} style={styles.highlightCard}>
                <Image
                  source={item.image}
                  style={styles.highlightImg}
                  resizeMode="cover"
                />
                <View style={styles.highlightBody}>
                  <View style={styles.highlightIcon}>
                    <Ionicons name={item.icon} size={16} color={COLORS.lime} />
                  </View>
                  <Text style={styles.highlightTitle}>{item.title}</Text>
                  <Text style={styles.highlightSub} numberOfLines={2}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>

      {/* Fixed Bottom Action Dock */}
      <View style={styles.bottomDock}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate("Register")}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>Get Started Free</Text>
          <Ionicons name="arrow-forward" size={18} color={COLORS.dark} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => navigation.navigate("Login")}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryBtnText}>
            Already have an account?{" "}
            <Text style={styles.loginLink}>Log In</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  scrollContent: {
    paddingBottom: 150,
  },
  heroBg: {
    width: "100%",
    minHeight: Math.max(460, SCREEN_HEIGHT * 0.58),
  },
  heroOverlay: {
    flex: 1,
    justifyContent: "space-between",
    paddingTop: TOP_INSET,
    paddingHorizontal: 20,
    paddingBottom: 24,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logo: {
  width: 24,
  height: 24,
  borderRadius: 12,
  overflow: "hidden",
},
  brandText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "800",
  },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.lime,
  },
  liveText: {
    color: COLORS.slate300,
    fontSize: 12,
    fontWeight: "600",
  },
  heroBottom: {
    marginTop: 48,
  },
  tagPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.limeBg,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  tagText: {
    color: COLORS.lime,
    fontSize: 12,
    fontWeight: "700",
  },
  headline: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: "800",
    lineHeight: 38,
    letterSpacing: -0.4,
  },
  subheadline: {
    color: COLORS.slate300,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
  },
  statChip: {
    flex: 1,
    alignItems: "center",
  },
  statNum: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
  },
  statLbl: {
    color: COLORS.slate400,
    fontSize: 11,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
  },
  highlightsSection: {
    paddingTop: 22,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "700",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  carousel: {
    paddingHorizontal: 20,
    gap: 12,
  },
  highlightCard: {
    width: 210,
    backgroundColor: COLORS.darkCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  highlightImg: {
    width: "100%",
    height: 105,
  },
  highlightBody: {
    padding: 12,
  },
  highlightIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.limeBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  highlightTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },
  highlightSub: {
    color: COLORS.slate400,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  bottomDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.dark,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: Platform.OS === "ios" ? 30 : 20,
    gap: 10,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.lime,
    paddingVertical: 15,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: COLORS.dark,
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  secondaryBtnText: {
    color: COLORS.slate400,
    fontSize: 14,
  },
  loginLink: {
    color: COLORS.lime,
    fontWeight: "700",
  },
});
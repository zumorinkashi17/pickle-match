// mobile/src/screens/HomeScreen.js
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { publicApi } from "../api";
import { AmbientWash } from "../components/AmbientHeader";
import { BrandLogo } from "../components/BrandLogo";
import {
  FINOVA,
  FONT,
  TOP_INSET,
  CARD_SHADOW,
  FLOAT_SHADOW,
} from "../theme/finovaTheme";

const ASSETS = {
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
          setStats(
            res?.data?.overview ?? res?.overview ?? res?.data ?? res ?? null
          );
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

      <AmbientWash height={360} />

      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Brand Bar */}
        <View style={styles.topBar}>
          <BrandLogo tone="light" size={22} />

          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>
              {stats ? `${formatNumber(stats.total_players)} Players` : "Live"}
            </Text>
          </View>
        </View>

        {/* Rounded Editorial Hero Card */}
        <View style={styles.heroCardWrap}>
          <ImageBackground
            source={ASSETS.court}
            style={styles.heroBg}
            imageStyle={styles.heroImg}
            resizeMode="cover"
          >
            <View style={styles.heroOverlay}>
              <View style={styles.tagPill}>
                <View style={styles.tagDot} />
                <Text style={styles.tagText}>Skill-based matchmaking</Text>
              </View>

              <View>
                <Text style={styles.headline}>
                  Find Your Perfect{"\n"}
                  <Text style={styles.headlineAccent}>Pickleball Match</Text>
                </Text>

                <Text style={styles.subheadline}>
                  Join open games near you, match with players at your level,
                  and hit the court faster.
                </Text>
              </View>
            </View>
          </ImageBackground>
        </View>

        {/* Clean 3-Column Live Stats Card */}
        <View style={styles.statsCard}>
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
                    <Ionicons
                      name={item.icon}
                      size={15}
                      color={FINOVA.obsidian}
                    />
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

      {/* Fixed Clean Bottom Action Dock */}
      <View style={styles.bottomDock}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate("Register")}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>Get Started Free</Text>
          <Ionicons name="arrow-forward" size={16} color={FINOVA.lime} />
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
    backgroundColor: FINOVA.canvas,
  },
  scrollContent: {
    paddingTop: TOP_INSET + 4,
    paddingBottom: 156,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    marginBottom: 18,
  },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: FINOVA.glass,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: FINOVA.lime,
  },
  liveText: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 12,
  },
  heroCardWrap: {
    marginHorizontal: 18,
    borderRadius: 26,
    overflow: "hidden",
    ...FLOAT_SHADOW,
  },
  heroBg: {
    width: "100%",
    height: 310,
  },
  heroImg: {
    borderRadius: 26,
  },
  heroOverlay: {
    flex: 1,
    justifyContent: "space-between",
    padding: 20,
    backgroundColor: "rgba(19, 21, 20, 0.56)",
  },
  tagPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(19, 21, 20, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: FINOVA.lime,
  },
  tagText: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 11,
  },
  headline: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.7,
  },
  headlineAccent: {
    color: FINOVA.lime,
  },
  subheadline: {
    fontFamily: FONT.regular,
    color: "rgba(255, 255, 255, 0.82)",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  statsCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 18,
    marginTop: 14,
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    paddingVertical: 15,
    ...CARD_SHADOW,
  },
  statChip: {
    flex: 1,
    alignItems: "center",
  },
  statNum: {
    fontFamily: FONT.semibold,
    color: FINOVA.text,
    fontSize: 18,
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  statLbl: {
    fontFamily: FONT.regular,
    color: FINOVA.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: FINOVA.borderStrong,
  },
  highlightsSection: {
    paddingTop: 22,
  },
  sectionTitle: {
    fontFamily: FONT.medium,
    color: FINOVA.text,
    fontSize: 15,
    letterSpacing: -0.2,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  carousel: {
    paddingHorizontal: 18,
    gap: 12,
  },
  highlightCard: {
    width: 214,
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    overflow: "hidden",
    ...CARD_SHADOW,
  },
  highlightImg: {
    width: "100%",
    height: 112,
  },
  highlightBody: {
    padding: 14,
  },
  highlightIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },
  highlightTitle: {
    fontFamily: FONT.semibold,
    color: FINOVA.text,
    fontSize: 14,
    letterSpacing: -0.2,
  },
  highlightSub: {
    fontFamily: FONT.regular,
    color: FINOVA.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  bottomDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: Platform.OS === "ios" ? 30 : 20,
    gap: 10,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 16,
    borderRadius: 999,
  },
  primaryBtnText: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 15,
    letterSpacing: -0.2,
  },
  secondaryBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  secondaryBtnText: {
    fontFamily: FONT.regular,
    color: FINOVA.textMuted,
    fontSize: 14,
  },
  loginLink: {
    fontFamily: FONT.semibold,
    color: FINOVA.greenDeep,
  },
});
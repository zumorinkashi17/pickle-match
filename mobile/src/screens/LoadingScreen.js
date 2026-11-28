// mobile/src/screens/LoadingScreen.js
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  Animated,
  Easing,
  StatusBar,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const SPLASH_DURATION = 2500;
const STATUS_INTERVAL = 850;
const STATUS_MESSAGES = [
  "Connecting to PickleMatch",
  "Securing your session",
  "Getting the court ready",
];

const COLORS = {
  dark: "#0f172a",
  darkElevated: "#1e293b",
  lime: "#84cc16",
  white: "#ffffff",
  slate400: "#94a3b8",
  divider: "#1e293b",
};

const LOGO = require("../../assets/pickle-match.png");

export default function LoadingScreen({ onFinish }) {
  const insets = useSafeAreaInsets();

  const logoAnim = useRef(new Animated.Value(0)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const footerAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const statusAnim = useRef(new Animated.Value(1)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  const [statusIndex, setStatusIndex] = useState(0);
  const [trackWidth, setTrackWidth] = useState(220);

  // Finish splash after SPLASH_DURATION
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish?.();
    }, SPLASH_DURATION);
    return () => clearTimeout(timer);
  }, [onFinish]);

  // Staggered entrance + breathing pulse + ambient glow
  useEffect(() => {
    Animated.sequence([
      Animated.timing(logoAnim, {
        toValue: 1,
        duration: 750,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(titleAnim, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(footerAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();
    glow.start();

    return () => {
      pulse.stop();
      glow.stop();
    };
  }, [logoAnim, titleAnim, footerAnim, pulseAnim, glowAnim]);

  // Progress bar & shimmer
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: SPLASH_DURATION,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start();

    const shimmerLoop = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    shimmerLoop.start();

    return () => shimmerLoop.stop();
  }, [progressAnim, shimmerAnim]);

  // Rotating status messages
  useEffect(() => {
    const interval = setInterval(() => {
      Animated.timing(statusAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) return;
        setStatusIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
        Animated.timing(statusAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }).start();
      });
    }, STATUS_INTERVAL);

    return () => clearInterval(interval);
  }, [statusAnim]);

  const logoScale = logoAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });
  const logoTranslateY = logoAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });
  const titleTranslateY = titleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [15, 0],
  });
  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });
  const glowScale = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });
  const footerTranslateY = footerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [15, 0],
  });
  const progressTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-trackWidth, 0],
  });
  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-trackWidth, trackWidth],
  });

  const handleTrackLayout = (event) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0 && width !== trackWidth) {
      setTrackWidth(width);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {/* Ambient Background Glows */}
      <View style={styles.backgroundLayer} pointerEvents="none">
        <Animated.View
          style={[
            styles.glow,
            styles.glowTop,
            { transform: [{ scale: glowScale }] },
          ]}
        />
        <View style={[styles.glow, styles.glowBottom]} />
      </View>

      <View style={styles.contentContainer}>
        {/* Logo & Brand */}
        <View style={styles.logoSection}>
          <Animated.View
            style={[
              styles.logoWrapper,
              {
                opacity: logoAnim,
                transform: [{ translateY: logoTranslateY }, { scale: logoScale }],
              },
            ]}
          >
            <Animated.View
              style={[styles.logoRing, { transform: [{ scale: pulseScale }] }]}
            >
              <Image source={LOGO} style={styles.logoImage} resizeMode="cover" />
            </Animated.View>
          </Animated.View>

          <Animated.View
            style={{
              opacity: titleAnim,
              transform: [{ translateY: titleTranslateY }],
            }}
          >
            <Text style={styles.logoText}>
              Pickle<Text style={styles.logoTextAccent}>Match</Text>
            </Text>
          </Animated.View>
        </View>

        {/* Progress Bar & Status */}
        <Animated.View
          style={[
            styles.bottomSection,
            {
              opacity: footerAnim,
              transform: [{ translateY: footerTranslateY }],
              paddingBottom: Math.max(insets.bottom, 24),
            },
          ]}
        >
          <View style={styles.progressTrack} onLayout={handleTrackLayout}>
            <Animated.View
              style={[
                styles.progressFill,
                { transform: [{ translateX: progressTranslateX }] },
              ]}
            />
            <Animated.View
              style={[
                styles.shimmerOverlay,
                {
                  transform: [
                    { translateX: shimmerTranslateX },
                    { skewX: "-20deg" },
                  ],
                },
              ]}
            />
          </View>

          <Animated.Text style={[styles.loadingText, { opacity: statusAnim }]}>
            {STATUS_MESSAGES[statusIndex]}
          </Animated.Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  backgroundLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  glow: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(132, 204, 22, 0.10)",
  },
  glowTop: {
    width: 340,
    height: 340,
    top: -150,
    right: -130,
  },
  glowBottom: {
    width: 280,
    height: 280,
    bottom: -120,
    left: -110,
  },
  contentContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 48,
  },
  logoSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  logoWrapper: {
    marginBottom: 8,
  },
  logoRing: {
    width: 132,
    height: 132,
    borderRadius: 66,
    padding: 4,
    borderWidth: 2.5,
    borderColor: COLORS.lime,
    backgroundColor: COLORS.darkElevated,
    shadowColor: COLORS.lime,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  logoImage: {
    width: "100%",
    height: "100%",
    borderRadius: 62,
  },
  logoText: {
    fontSize: 38,
    fontWeight: "900",
    color: COLORS.white,
    letterSpacing: -1.2,
  },
  logoTextAccent: {
    color: COLORS.lime,
  },
  bottomSection: {
    width: "100%",
    alignItems: "center",
    marginBottom: 32,
  },
  progressTrack: {
    width: 220,
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.divider,
    overflow: "hidden",
    marginBottom: 18,
    position: "relative",
  },
  progressFill: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    backgroundColor: COLORS.lime,
  },
  shimmerOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 60,
    backgroundColor: "rgba(255, 255, 255, 0.4)",
  },
  loadingText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.slate400,
    letterSpacing: 0.5,
    textAlign: "center",
  },
});
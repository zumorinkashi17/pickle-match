// mobile/src/screens/LoadingScreen.js
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Easing,
  StatusBar,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { AmbientWash } from "../components/AmbientHeader";
import { FINOVA, FONT, FLOAT_SHADOW } from "../theme/finovaTheme";

const OFFICIAL_LOGO = require("../../assets/logo.png");

const SPLASH_DURATION = 2500;
const STATUS_INTERVAL = 850;
const STATUS_MESSAGES = [
  "Connecting to PickleMatch",
  "Securing your session",
  "Getting the court ready",
];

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
  const [trackWidth, setTrackWidth] = useState(200);

  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish?.();
    }, SPLASH_DURATION);
    return () => clearTimeout(timer);
  }, [onFinish]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(logoAnim, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(titleAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(footerAnim, {
        toValue: 1,
        duration: 450,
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
    outputRange: [0.88, 1],
  });
  const logoTranslateY = logoAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });
  const titleTranslateY = titleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });
  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.035],
  });
  const glowScale = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });
  const footerTranslateY = footerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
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
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Luminous Finova Top Wash */}
      <AmbientWash height={420} />

      <View style={styles.contentContainer}>
        <View style={styles.logoSection}>
          <Animated.View
            style={[
              styles.logoWrapper,
              {
                opacity: logoAnim,
                transform: [
                  { translateY: logoTranslateY },
                  { scale: logoScale },
                ],
              },
            ]}
          >
            <Animated.View
              style={[styles.orbHalo, { transform: [{ scale: glowScale }] }]}
            />
            <Animated.View
              style={[styles.logoCard, { transform: [{ scale: pulseScale }] }]}
            >
              <Image
                source={OFFICIAL_LOGO}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </Animated.View>
          </Animated.View>

          <Animated.View
            style={{
              alignItems: "center",
              opacity: titleAnim,
              transform: [{ translateY: titleTranslateY }],
            }}
          >
            <Text style={styles.tagline}>Court discovery & matchmaking</Text>
          </Animated.View>
        </View>

        {/* Minimalist Progress Bar & Status */}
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
    backgroundColor: FINOVA.canvas,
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
    gap: 18,
  },
  logoWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  orbHalo: {
    position: "absolute",
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: "rgba(95, 152, 72, 0.14)",
  },
  logoCard: {
    width: 158,
    height: 142,
    borderRadius: 34,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: FINOVA.border,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    ...FLOAT_SHADOW,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  tagline: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textMuted,
    letterSpacing: -0.1,
  },
  bottomSection: {
    width: "100%",
    alignItems: "center",
    marginBottom: 28,
  },
  progressTrack: {
    width: 200,
    height: 4,
    borderRadius: 999,
    backgroundColor: FINOVA.surfaceSubtle,
    overflow: "hidden",
    marginBottom: 14,
    position: "relative",
  },
  progressFill: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    backgroundColor: FINOVA.obsidian,
  },
  shimmerOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 56,
    backgroundColor: "rgba(255, 255, 255, 0.45)",
  },
  loadingText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textMuted,
    letterSpacing: 0.1,
    textAlign: "center",
  },
});
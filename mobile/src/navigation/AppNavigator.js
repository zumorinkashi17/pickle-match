// mobile/src/navigation/AppNavigator.js
import React, { useState, useCallback } from "react";
import { View, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "../screens/LoadingScreen";
import OnboardingScreen from "../screens/OnboardingScreen";
import HomeScreen from "../screens/HomeScreen";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import VerifyScreen from "../screens/VerifyScreen";
import DashboardScreen from "../screens/DashboardScreen";
import BrowseSessionsScreen from "../screens/BrowseSessionsScreen";
import CreateSessionScreen from "../screens/CreateSessionScreen";
import VenuesScreen from "../screens/VenuesScreen";
import SessionDetailsScreen from "../screens/SessionDetailsScreen";
import PlayerProfileScreen from "../screens/PlayerProfileScreen";
import ProfileScreen from "../screens/ProfileScreen";
import { FINOVA, FONT, FLOAT_SHADOW } from "../theme/finovaTheme";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ICONS = {
  Dashboard: { active: "home", inactive: "home-outline" },
  "Find a Game": { active: "compass", inactive: "compass-outline" },
  Create: { active: "add", inactive: "add" },
  Venues: { active: "location", inactive: "location-outline" },
  Profile: { active: "person", inactive: "person-outline" },
};

function FinovaTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const bottomMargin = Math.max(insets.bottom, 12) + 4;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.tabBarOuter, { bottom: bottomMargin }]}
    >
      <View style={styles.tabBarCapsule}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const isCreate = route.name === "Create";
          const iconPair = ICONS[route.name] || {
            active: "ellipse",
            inactive: "ellipse-outline",
          };

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          if (isCreate) {
            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={
                  options.tabBarAccessibilityLabel || "Create Session"
                }
                onPress={onPress}
                onLongPress={onLongPress}
                activeOpacity={0.85}
                style={[
                  styles.centerOrb,
                  isFocused && styles.centerOrbActive,
                ]}
              >
                <View style={styles.centerInnerRing}>
                  <Ionicons
                    name="add"
                    size={22}
                    color={isFocused ? "#FFFFFF" : FINOVA.obsidian}
                  />
                </View>
                <View style={styles.centerAccentDot} />
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={
                options.tabBarAccessibilityLabel || route.name
              }
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.8}
              style={[styles.tabBtn, isFocused && styles.tabBtnActive]}
            >
              <Ionicons
                name={isFocused ? iconPair.active : iconPair.inactive}
                size={20}
                color={isFocused ? "#FFFFFF" : FINOVA.textMuted}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FinovaTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Find a Game" component={BrowseSessionsScreen} />
      <Tab.Screen name="Create" component={CreateSessionScreen} />
      <Tab.Screen name="Venues" component={VenuesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  if (loading || !splashDone || (!fontsLoaded && !fontError)) {
    return <LoadingScreen onFinish={handleSplashFinish} />;
  }

  const needsOnboarding =
    !!user &&
    user.role !== "admin" &&
    (!user.skill_level || !user.general_location);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        needsOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen
              name="SessionDetails"
              component={SessionDetailsScreen}
              options={{
                headerShown: true,
                title: "Session Details",
                headerShadowVisible: false,
                headerStyle: { backgroundColor: FINOVA.canvas },
                headerTintColor: FINOVA.text,
                headerTitleStyle: { fontFamily: FONT.semibold, fontSize: 16 },
              }}
            />
            <Stack.Screen
              name="PlayerProfile"
              component={PlayerProfileScreen}
              options={{
                headerShown: true,
                title: "Player Profile",
                headerShadowVisible: false,
                headerStyle: { backgroundColor: FINOVA.canvas },
                headerTintColor: FINOVA.text,
                headerTitleStyle: { fontFamily: FONT.semibold, fontSize: 16 },
              }}
            />
          </>
        )
      ) : (
        <>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="Verify" component={VerifyScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: "absolute",
    left: 22,
    right: 22,
    alignItems: "center",
    zIndex: 40,
  },
  tabBarCapsule: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: 348,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: FINOVA.border,
    ...FLOAT_SHADOW,
  },
  tabBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBtnActive: {
    backgroundColor: FINOVA.obsidian,
  },
  centerOrb: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    position: "relative",
    ...(Platform.OS === "android" ? { elevation: 2 } : {}),
  },
  centerOrbActive: {
    backgroundColor: FINOVA.obsidian,
    borderColor: FINOVA.obsidian,
  },
  centerInnerRing: {
    alignItems: "center",
    justifyContent: "center",
  },
  centerAccentDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: FINOVA.lime,
  },
});
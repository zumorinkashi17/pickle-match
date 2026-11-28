// mobile/src/navigation/AppNavigator.js
import React, { useState, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from '../screens/LoadingScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import VerifyScreen from '../screens/VerifyScreen';
import DashboardScreen from '../screens/DashboardScreen';
import BrowseSessionsScreen from '../screens/BrowseSessionsScreen';
import CreateSessionScreen from '../screens/CreateSessionScreen';
import VenuesScreen from '../screens/VenuesScreen';
import SessionDetailsScreen from '../screens/SessionDetailsScreen';
import PlayerProfileScreen from '../screens/PlayerProfileScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { C } from '../components/AuthUI';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ICONS = {
  Dashboard: 'home-outline',
  'Find a Game': 'search-outline',
  Create: 'add-circle-outline',
  Venues: 'location-outline',
  Profile: 'person-outline',
};

function Tabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.limeHover,
        tabBarInactiveTintColor: C.icon,
        tabBarIcon: ({ color }) => (
          <Ionicons name={ICONS[route.name]} size={26} color={color} />
        ),
      })}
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

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  if (loading || !splashDone) {
    return <LoadingScreen onFinish={handleSplashFinish} />;
  }

  const needsOnboarding =
    !!user &&
    user.role !== 'admin' &&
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
              options={{ headerShown: true, title: 'Session Details' }}
            />
            <Stack.Screen
              name="PlayerProfile"
              component={PlayerProfileScreen}
              options={{ headerShown: true, title: 'Player Profile' }}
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
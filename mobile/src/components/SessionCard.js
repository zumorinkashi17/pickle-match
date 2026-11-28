// mobile/src/components/SessionCard.js
import React from 'react';
import { View, Text, Pressable, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { C } from './AuthUI';
import { formatDate, formatTime } from '../utils/format';

function Row({ icon, text }) {
  if (!text) return null;
  return (
    <View style={s.row}>
      <Ionicons name={icon} size={14} color={C.muted} />
      <Text style={s.rowText} numberOfLines={1}>{text}</Text>
    </View>
  );
}

export default function SessionCard({ session, showOrganizer, onPress }) {
  const navigation = useNavigation();
  const { user } = useAuth();

  const place =
    session.court?.name ||
    [session.venue?.venue_name, session.venue?.city_or_area].filter(Boolean).join(', ');
  const cost = session.estimated_cost_per_player;
  const organizerId = session.organizer?.id || session.organizer_id;

  const handleOrganizerPress = () => {
    if (!organizerId) return;
    if (organizerId === user?.id) {
      navigation.navigate('Tabs', { screen: 'Profile' });
    } else {
      navigation.navigate('PlayerProfile', { playerId: organizerId });
    }
  };

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}>
      <Text style={s.title} numberOfLines={2}>{session.session_title}</Text>

      <Row icon="calendar-outline" text={formatDate(session.session_date)} />
      <Row
        icon="time-outline"
        text={`${formatTime(session.start_time)} - ${formatTime(session.end_time)}`}
      />
      <Row icon="location-outline" text={place} />

      <View style={s.footer}>
        {showOrganizer && session.organizer?.display_name ? (
          <TouchableOpacity
            onPress={handleOrganizerPress}
            disabled={!organizerId}
            hitSlop={6}
            style={s.organizerBtn}
            activeOpacity={0.7}
          >
            <Text style={s.muted} numberOfLines={1}>
              By <Text style={s.organizerName}>{session.organizer.display_name}</Text>
            </Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
        {cost != null && Number(cost) > 0 ? (
          <Text style={s.cost}>₱{Number(cost).toFixed(0)}/player</Text>
        ) : (
          <Text style={s.cost}>Free</Text>
        )}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginBottom: 12,
  },
  title: { fontSize: 16, fontWeight: '600', color: C.text, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  rowText: { flex: 1, color: C.muted, fontSize: 13 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  organizerBtn: { flex: 1 },
  muted: { color: '#94a3b8', fontSize: 12 },
  organizerName: { color: C.text, fontWeight: '600' },
  cost: { color: C.limeHover, fontWeight: '600', fontSize: 13 },
});
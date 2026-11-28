// mobile/src/components/SessionCard.js
import React from "react";
import { View, Text, Pressable, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatTime } from "../utils/format";
import { FINOVA, FONT, CARD_SHADOW } from "../theme/finovaTheme";

function formatTag(value) {
  if (!value) return null;
  if (value === "all") return "All Levels";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function MetaRow({ icon, text }) {
  if (!text) return null;
  return (
    <View style={s.row}>
      <Ionicons name={icon} size={14} color={FINOVA.textSubtle} />
      <Text style={s.rowText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

export default function SessionCard({ session, showOrganizer, onPress }) {
  const navigation = useNavigation();
  const { user } = useAuth();

  const place =
    session.court?.name ||
    [session.venue?.venue_name, session.venue?.city_or_area]
      .filter(Boolean)
      .join(", ");
  const cost = session.estimated_cost_per_player;
  const organizerId = session.organizer?.id || session.organizer_id;

  const skillTag = formatTag(session.skill_level);
  const formatTagLabel = formatTag(session.playing_format);

  const maxPlayers = Number(session.max_players);
  const confirmedCount =
    session.confirmed_count ??
    session.accepted_count ??
    session.participant_count ??
    (Array.isArray(session.participants)
      ? session.participants.filter(
          (p) => p.status === "approved" || p.status === "confirmed"
        ).length
      : null);

  const hasCapacityBar =
    Number.isFinite(maxPlayers) &&
    maxPlayers > 0 &&
    confirmedCount != null &&
    Number.isFinite(Number(confirmedCount));
  const fillPct = hasCapacityBar
    ? Math.min(100, Math.round((Number(confirmedCount) / maxPlayers) * 100))
    : 0;

  const handleOrganizerPress = () => {
    if (!organizerId) return;
    if (organizerId === user?.id) {
      navigation.navigate("Tabs", { screen: "Profile" });
    } else {
      navigation.navigate("PlayerProfile", { playerId: organizerId });
    }
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.card,
        pressed && { opacity: 0.94, transform: [{ scale: 0.992 }] },
      ]}
    >
      {/* Top Row: Title + Refined Price */}
      <View style={s.topRow}>
        <Text style={s.title} numberOfLines={2}>
          {session.session_title}
        </Text>
        <Text style={s.cost}>
          {cost != null && Number(cost) > 0
            ? `₱${Number(cost).toFixed(0)}`
            : "Free"}
        </Text>
      </View>

      {/* Subtle Metadata Tagline */}
      {(skillTag || formatTagLabel) && (
        <View style={s.pillsRow}>
          {skillTag && (
            <View style={s.softPill}>
              <Text style={s.softPillText}>{skillTag}</Text>
            </View>
          )}
          {formatTagLabel && (
            <View style={s.neutralPill}>
              <Text style={s.neutralPillText}>{formatTagLabel}</Text>
            </View>
          )}
        </View>
      )}

      {/* Clean Details */}
      <View style={s.metaBlock}>
        <MetaRow
          icon="calendar-outline"
          text={`${formatDate(session.session_date)} · ${formatTime(
            session.start_time
          )} - ${formatTime(session.end_time)}`}
        />
        <MetaRow icon="location-outline" text={place} />
      </View>

      {/* Finova-style Thin Capacity Bar */}
      {hasCapacityBar && (
        <View style={s.capacityWrap}>
          <View style={s.capacityHeader}>
            <Text style={s.capacityLabel}>Spots filled</Text>
            <Text style={s.capacityValue}>
              {Number(confirmedCount)} / {maxPlayers}
            </Text>
          </View>
          <View style={s.progressTrack}>
            <View
              style={[
                s.progressFill,
                {
                  width: `${fillPct}%`,
                  backgroundColor:
                    fillPct >= 100 ? FINOVA.amber : FINOVA.greenPrimary,
                },
              ]}
            />
          </View>
        </View>
      )}

      {/* Minimal Footer */}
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
              Host ·{" "}
              <Text style={s.organizerName}>
                {session.organizer.display_name}
              </Text>
            </Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}

        <Ionicons name="chevron-forward" size={16} color={FINOVA.textSubtle} />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 18,
    marginBottom: 12,
    ...CARD_SHADOW,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    flex: 1,
    fontFamily: FONT.semibold,
    fontSize: 16,
    color: FINOVA.text,
    letterSpacing: -0.35,
    lineHeight: 22,
  },
  cost: {
    fontFamily: FONT.semibold,
    color: FINOVA.text,
    fontSize: 15,
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 9,
  },
  softPill: {
    backgroundColor: FINOVA.greenSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  softPillText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.greenDeep,
  },
  neutralPill: {
    backgroundColor: FINOVA.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  neutralPillText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.textSecondary,
  },
  metaBlock: {
    marginTop: 12,
    gap: 5,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  rowText: {
    flex: 1,
    fontFamily: FONT.regular,
    color: FINOVA.textMuted,
    fontSize: 13,
  },
  capacityWrap: {
    marginTop: 14,
  },
  capacityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  capacityLabel: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  capacityValue: {
    fontFamily: FONT.semibold,
    fontSize: 12,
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
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
    gap: 8,
  },
  organizerBtn: {
    flex: 1,
  },
  muted: {
    fontFamily: FONT.regular,
    color: FINOVA.textMuted,
    fontSize: 12,
  },
  organizerName: {
    fontFamily: FONT.medium,
    color: FINOVA.text,
  },
});
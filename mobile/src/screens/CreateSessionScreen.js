// mobile/src/screens/CreateSessionScreen.js
import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  Switch,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { sessionApi, courtApi, imageUrl } from "../api";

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
  danger: "#dc2626",
  dangerBg: "#fef2f2",
  dangerBorder: "#fecaca",
};

const PLAYING_FORMATS = [
  { value: "singles", label: "Singles" },
  { value: "doubles", label: "Doubles" },
];

const SKILL_LEVELS = [
  { value: "all", label: "All Levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

function getLocalDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function FieldError({ message }) {
  if (!message) return null;
  return <Text style={styles.fieldError}>{message}</Text>;
}

function SectionCard({ icon, title, children }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name={icon} size={18} color={COLORS.limeHover} />
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

function CourtPickerModal({ visible, courts, loading, selectedId, onSelect, onClose }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const list = Array.isArray(courts) ? courts : [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.address || "").toLowerCase().includes(q)
    );
  }, [courts, search]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Court</Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={18} color={COLORS.textSubtle} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search court name or address..."
              placeholderTextColor={COLORS.textSubtle}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={18} color={COLORS.textSubtle} />
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <View style={styles.modalCenter}>
              <ActivityIndicator size="small" color={COLORS.lime} />
              <Text style={styles.mutedText}>Loading courts...</Text>
            </View>
          ) : (
            <ScrollView style={styles.modalList} keyboardShouldPersistTaps="handled">
              {filtered.map((court) => {
                const selected = court.id === selectedId;
                return (
                  <TouchableOpacity
                    key={court.id}
                    style={[styles.courtOption, selected && styles.courtOptionSelected]}
                    onPress={() => {
                      onSelect(court);
                      setSearch("");
                      onClose();
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.courtOptionName,
                          selected && styles.courtOptionNameSelected,
                        ]}
                      >
                        {court.name}
                      </Text>
                      {court.address ? (
                        <Text style={styles.courtOptionAddr} numberOfLines={1}>
                          {court.address}
                        </Text>
                      ) : null}
                    </View>
                    {selected && (
                      <Ionicons name="checkmark" size={18} color={COLORS.limeHover} />
                    )}
                  </TouchableOpacity>
                );
              })}
              {filtered.length === 0 && (
                <Text style={styles.emptyModalText}>No courts found</Text>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

export default function CreateSessionScreen({ navigation, route }) {
  const sessionId = route?.params?.sessionId;
  const isEdit = Boolean(sessionId);

  const [courts, setCourts] = useState([]);
  const [loadingCourts, setLoadingCourts] = useState(true);
  const [loadingSession, setLoadingSession] = useState(isEdit);
  const [courtModalVisible, setCourtModalVisible] = useState(false);

  // Form fields
  const [sessionTitle, setSessionTitle] = useState("");
  const [playingFormat, setPlayingFormat] = useState("doubles");
  const [description, setDescription] = useState("");
  const [skillLevel, setSkillLevel] = useState("all");
  const [maxPlayers, setMaxPlayers] = useState("4");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [organizerPlaying, setOrganizerPlaying] = useState(true);
  const [sessionDate, setSessionDate] = useState(getLocalDateString(0));
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("10:00");
  const [selectedCourt, setSelectedCourt] = useState(null);

  // Payment QR
  const [qrAsset, setQrAsset] = useState(null);
  const [existingQrUrl, setExistingQrUrl] = useState("");

  // UI state
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await courtApi.list({ limit: 200, status: "active" });
        if (!cancelled) {
          setCourts(res?.courts ?? res?.data ?? []);
        }
      } catch (err) {
        console.error("Failed to load courts:", err);
      } finally {
        if (!cancelled) setLoadingCourts(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await sessionApi.getById(sessionId);
        if (cancelled) return;
        const s = res?.data ?? res;
        setSessionTitle(s.session_title || "");
        setDescription(s.description || "");
        setPlayingFormat(s.playing_format || "doubles");
        setSkillLevel(s.skill_level || "all");
        setMaxPlayers(String(s.max_players || 4));
        setSessionDate(s.session_date ? String(s.session_date).split("T")[0] : getLocalDateString(0));
        setStartTime(s.start_time ? String(s.start_time).slice(0, 5) : "08:00");
        setEndTime(s.end_time ? String(s.end_time).slice(0, 5) : "10:00");
        setEstimatedCost(s.estimated_cost_per_player != null ? String(s.estimated_cost_per_player) : "");
        if (s.court) setSelectedCourt(s.court);
        if (s.payment_qr_image) setExistingQrUrl(imageUrl(s.payment_qr_image));
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load session");
      } finally {
        if (!cancelled) setLoadingSession(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const handlePickQr = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Please allow photo library access to upload a Payment QR code."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setError("Payment QR image must be smaller than 5 MB.");
      return;
    }

    setError("");
    setQrAsset(asset);
  };

  const clearQr = () => {
    setQrAsset(null);
    setExistingQrUrl("");
  };

  const validate = () => {
    const errs = {};
    const title = sessionTitle.trim();
    if (!title) errs.session_title = "Session title is required";
    else if (title.length < 3) errs.session_title = "Title must be at least 3 characters";

    const max = parseInt(maxPlayers, 10);
    if (!maxPlayers || Number.isNaN(max)) errs.max_players = "Max players is required";
    else if (max < 2) errs.max_players = "At least 2 players required";
    else if (max > 50) errs.max_players = "Maximum 50 players";

    if (estimatedCost.trim() !== "") {
      const cost = parseFloat(estimatedCost);
      if (Number.isNaN(cost) || cost < 0) errs.estimated_cost = "Cost must be a positive number";
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate.trim())) {
      errs.session_date = "Use YYYY-MM-DD format";
    }
    if (!/^\d{2}:\d{2}$/.test(startTime.trim())) {
      errs.start_time = "Use HH:MM (24-hour) format";
    }
    if (!/^\d{2}:\d{2}$/.test(endTime.trim())) {
      errs.end_time = "Use HH:MM (24-hour) format";
    } else if (startTime.trim() && endTime.trim() <= startTime.trim()) {
      errs.end_time = "End time must be after start time";
    }

    if (!selectedCourt?.id) {
      errs.court_id = "Court is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setError("");
    setSubmitting(true);
    try {
      let paymentQrImage;
      if (qrAsset) {
        const upload = await sessionApi.uploadPaymentQr(qrAsset);
        paymentQrImage = upload?.data?.url ?? upload?.url;
      } else if (isEdit) {
        paymentQrImage = existingQrUrl || "";
      }

      const payload = {
        session_title: sessionTitle.trim(),
        description: description.trim(),
        playing_format: playingFormat,
        skill_level: skillLevel,
        max_players: parseInt(maxPlayers, 10),
        session_date: sessionDate.trim(),
        start_time: startTime.trim(),
        end_time: endTime.trim(),
        court_id: selectedCourt.id,
      };

      if (!isEdit) {
        payload.organizer_playing = !!organizerPlaying;
      }
      if (estimatedCost.trim() !== "") {
        payload.estimated_cost_per_player = parseFloat(estimatedCost);
      }
      if (paymentQrImage !== undefined) {
        payload.payment_qr_image = paymentQrImage;
      }

      if (isEdit) {
        await sessionApi.update(sessionId, payload);
        Alert.alert("Saved", "Session updated successfully!");
        navigation.navigate("SessionDetails", { sessionId });
        return;
      }

      const res = await sessionApi.create(payload);
      const newId = res?.data?.id ?? res?.id;

      // Reset form for next time
      setSessionTitle("");
      setDescription("");
      setEstimatedCost("");
      setSelectedCourt(null);
      setQrAsset(null);

      if (newId) {
        navigation.navigate("SessionDetails", { sessionId: newId });
      } else {
        navigation.navigate("Dashboard");
      }
    } catch (err) {
      setError(err.message || `Failed to ${isEdit ? "update" : "create"} session`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingSession) {
    return (
      <View style={styles.centeredScreen}>
        <ActivityIndicator size="large" color={COLORS.lime} />
        <Text style={styles.mutedText}>Loading session...</Text>
      </View>
    );
  }

  const qrPreviewUri = qrAsset?.uri || existingQrUrl;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {/* Dark Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isEdit ? "Edit Session" : "Create Session"}
        </Text>
        <Text style={styles.headerSubtitle}>
          {isEdit
            ? "Update your session details."
            : "Organize a pickleball game and invite players."}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.danger} />
              <Text style={styles.errorBannerText}>{error}</Text>
              <TouchableOpacity onPress={() => setError("")} hitSlop={8}>
                <Ionicons name="close" size={18} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Session Details */}
          <SectionCard icon="information-circle-outline" title="Session Details">
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Session Title <Text style={{ color: COLORS.danger }}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.session_title && styles.inputError]}
                placeholder="e.g., Saturday Morning Doubles"
                placeholderTextColor={COLORS.textSubtle}
                value={sessionTitle}
                onChangeText={(t) => {
                  setSessionTitle(t);
                  if (errors.session_title) setErrors((p) => ({ ...p, session_title: null }));
                }}
              />
              <FieldError message={errors.session_title} />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Format</Text>
              <View style={styles.chipRow}>
                {PLAYING_FORMATS.map((f) => {
                  const selected = playingFormat === f.value;
                  return (
                    <TouchableOpacity
                      key={f.value}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setPlayingFormat(f.value)}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Skill Level</Text>
              <View style={styles.chipRow}>
                {SKILL_LEVELS.map((l) => {
                  const selected = skillLevel === l.value;
                  return (
                    <TouchableOpacity
                      key={l.value}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setSkillLevel(l.value)}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {l.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>
                  Max Players <Text style={{ color: COLORS.danger }}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.max_players && styles.inputError]}
                  keyboardType="number-pad"
                  value={maxPlayers}
                  onChangeText={setMaxPlayers}
                  placeholder="4"
                  placeholderTextColor={COLORS.textSubtle}
                />
                <FieldError message={errors.max_players} />
              </View>

              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Est. Cost (₱)</Text>
                <TextInput
                  style={[styles.input, errors.estimated_cost && styles.inputError]}
                  keyboardType="decimal-pad"
                  value={estimatedCost}
                  onChangeText={setEstimatedCost}
                  placeholder="Optional"
                  placeholderTextColor={COLORS.textSubtle}
                />
                <FieldError message={errors.estimated_cost} />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Add rules, what to bring, court number..."
                placeholderTextColor={COLORS.textSubtle}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            {!isEdit && (
              <View style={styles.switchRow}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={styles.switchLabel}>I'm playing in this session</Text>
                  <Text style={styles.switchSub}>
                    Adds you as a confirmed participant automatically.
                  </Text>
                </View>
                <Switch
                  value={organizerPlaying}
                  onValueChange={setOrganizerPlaying}
                  trackColor={{ false: COLORS.border, true: COLORS.lime }}
                  thumbColor="#ffffff"
                />
              </View>
            )}
          </SectionCard>

          {/* Date & Time */}
          <SectionCard icon="calendar-outline" title="Date & Time">
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Date (YYYY-MM-DD) <Text style={{ color: COLORS.danger }}>*</Text>
              </Text>
              <View style={styles.quickDateRow}>
                {[
                  { label: "Today", offset: 0 },
                  { label: "Tomorrow", offset: 1 },
                  { label: "+2 Days", offset: 2 },
                ].map((d) => {
                  const val = getLocalDateString(d.offset);
                  const active = sessionDate === val;
                  return (
                    <TouchableOpacity
                      key={d.label}
                      style={[styles.miniChip, active && styles.chipSelected]}
                      onPress={() => setSessionDate(val)}
                    >
                      <Text style={[styles.miniChipText, active && styles.chipTextSelected]}>
                        {d.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                style={[styles.input, errors.session_date && styles.inputError]}
                value={sessionDate}
                onChangeText={setSessionDate}
                placeholder="2026-11-28"
                placeholderTextColor={COLORS.textSubtle}
              />
              <FieldError message={errors.session_date} />
            </View>

            <View style={styles.twoCol}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>
                  Start Time <Text style={{ color: COLORS.danger }}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.start_time && styles.inputError]}
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="08:00"
                  placeholderTextColor={COLORS.textSubtle}
                />
                <FieldError message={errors.start_time} />
              </View>

              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>
                  End Time <Text style={{ color: COLORS.danger }}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.end_time && styles.inputError]}
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="10:00"
                  placeholderTextColor={COLORS.textSubtle}
                />
                <FieldError message={errors.end_time} />
              </View>
            </View>
          </SectionCard>

          {/* Court / Venue */}
          <SectionCard icon="location-outline" title="Court / Venue">
            <Text style={styles.label}>
              Court <Text style={{ color: COLORS.danger }}>*</Text>
            </Text>
            <TouchableOpacity
              style={[
                styles.input,
                styles.selectBtn,
                errors.court_id && styles.inputError,
              ]}
              onPress={() => setCourtModalVisible(true)}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={selectedCourt ? styles.selectText : styles.selectPlaceholder}
                  numberOfLines={1}
                >
                  {selectedCourt
                    ? selectedCourt.name
                    : loadingCourts
                      ? "Loading courts..."
                      : "Tap to select a court"}
                </Text>
                {selectedCourt?.address ? (
                  <Text style={styles.selectSub} numberOfLines={1}>
                    {selectedCourt.address}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-down" size={18} color={COLORS.textSubtle} />
            </TouchableOpacity>
            <FieldError message={errors.court_id} />
          </SectionCard>

          {/* Payment QR */}
          <SectionCard icon="qr-code-outline" title="Payment QR (Optional)">
            <View style={styles.qrRow}>
              <View style={styles.qrBox}>
                {qrPreviewUri ? (
                  <Image
                    source={{ uri: qrPreviewUri }}
                    style={styles.qrImg}
                    resizeMode="contain"
                  />
                ) : (
                  <Ionicons name="qr-code-outline" size={38} color={COLORS.textSubtle} />
                )}
              </View>

              <View style={{ flex: 1, gap: 8 }}>
                <Text style={styles.qrHint}>
                  Upload your GCash, Maya, or bank QR so players can pay their share.
                </Text>
                <View style={styles.qrBtnRow}>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={handlePickQr}
                    disabled={submitting}
                  >
                    <Ionicons name="cloud-upload-outline" size={16} color={COLORS.text} />
                    <Text style={styles.secondaryBtnText}>
                      {qrPreviewUri ? "Change" : "Upload QR"}
                    </Text>
                  </TouchableOpacity>

                  {qrPreviewUri ? (
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={clearQr}
                      disabled={submitting}
                    >
                      <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </SectionCard>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.primaryBtn, (submitting || loadingCourts) && styles.btnDisabled]}
            onPress={handleSubmit}
            disabled={submitting || loadingCourts}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={COLORS.dark} />
            ) : (
              <Text style={styles.primaryBtnText}>
                {isEdit ? "Save Changes" : "Create Session"}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <CourtPickerModal
        visible={courtModalVisible}
        courts={courts}
        loading={loadingCourts}
        selectedId={selectedCourt?.id}
        onSelect={(court) => {
          setSelectedCourt(court);
          if (errors.court_id) setErrors((p) => ({ ...p, court_id: null }));
        }}
        onClose={() => setCourtModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  centeredScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: COLORS.bg,
  },
  header: {
    backgroundColor: COLORS.dark,
    paddingTop: TOP_INSET,
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: { color: "#ffffff", fontSize: 22, fontWeight: "800" },
  headerSubtitle: { color: "#94a3b8", fontSize: 13, marginTop: 3 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: { flex: 1, fontSize: 13, color: COLORS.danger, fontWeight: "500" },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cardTitle: { fontSize: 14, fontWeight: "700", color: COLORS.text },
  cardBody: { padding: 16 },
  fieldGroup: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.card,
  },
  inputError: { borderColor: COLORS.danger },
  textarea: { minHeight: 84, paddingTop: 11 },
  fieldError: { marginTop: 4, fontSize: 12, color: COLORS.danger },
  twoCol: { flexDirection: "row", gap: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  chipSelected: { borderColor: COLORS.lime, backgroundColor: COLORS.limeBg },
  chipText: { fontSize: 13, fontWeight: "500", color: COLORS.textMuted },
  chipTextSelected: { color: COLORS.limeHover, fontWeight: "700" },
  quickDateRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  miniChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.mutedBg,
  },
  miniChipText: { fontSize: 12, fontWeight: "600", color: COLORS.textMuted },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  switchLabel: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  switchSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  selectText: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  selectSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  selectPlaceholder: { fontSize: 14, color: COLORS.textSubtle },
  qrRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  qrBox: {
    width: 96,
    height: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.mutedBg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  qrImg: { width: "100%", height: "100%" },
  qrHint: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  qrBtnRow: { flexDirection: "row", gap: 8 },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.mutedBg,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.text },
  removeBtn: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
  },
  primaryBtn: {
    backgroundColor: COLORS.lime,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.65 },
  primaryBtnText: { fontSize: 16, fontWeight: "800", color: COLORS.dark },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: "75%",
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 16, fontWeight: "700", color: COLORS.text },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    margin: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  modalList: { maxHeight: 380 },
  modalCenter: { padding: 28, alignItems: "center", gap: 8 },
  mutedText: { fontSize: 13, color: COLORS.textMuted },
  courtOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg,
  },
  courtOptionSelected: { backgroundColor: COLORS.limeBg },
  courtOptionName: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  courtOptionNameSelected: { color: COLORS.limeHover },
  courtOptionAddr: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  emptyModalText: { padding: 20, textAlign: "center", fontSize: 14, color: COLORS.textSubtle },
});
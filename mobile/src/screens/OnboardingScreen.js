// mobile/src/screens/OnboardingScreen.js
import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../context/AuthContext";
import { imageUrl } from "../api";
import { PHILIPPINE_REGIONS } from "../data/philippineCities";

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

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

function FieldError({ message }) {
  if (!message) return null;
  return <Text style={styles.fieldError}>{message}</Text>;
}

function CityPickerModal({ visible, value, onSelect, onClose }) {
  const [search, setSearch] = useState("");

  const filteredRegions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return PHILIPPINE_REGIONS.map((r) => ({
      ...r,
      cities: r.cities.filter((c) => c.toLowerCase().includes(query)),
    })).filter((r) => r.cities.length > 0);
  }, [search]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.pickerSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Your City</Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={18} color={COLORS.textSubtle} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search city..."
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

          <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
            {filteredRegions.map((r) => (
              <View key={r.region}>
                <Text style={styles.regionHeader}>{r.region}</Text>
                {r.cities.map((c) => {
                  const selected = c === value;
                  return (
                    <TouchableOpacity
                      key={`${r.region}-${c}`}
                      style={[
                        styles.cityOption,
                        selected && styles.cityOptionSelected,
                      ]}
                      onPress={() => {
                        onSelect(c);
                        setSearch("");
                        onClose();
                      }}
                    >
                      <Text
                        style={[
                          styles.cityOptionText,
                          selected && styles.cityOptionTextSelected,
                        ]}
                      >
                        {c}
                      </Text>
                      {selected && (
                        <Ionicons name="checkmark" size={18} color={COLORS.limeHover} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
            {filteredRegions.length === 0 && (
              <Text style={styles.emptySearchText}>No cities found</Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function OnboardingScreen() {
  const { user, updateProfile, updateAvatar, logout } = useAuth();

  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [skillLevel, setSkillLevel] = useState(user?.skill_level || "");
  const [generalLocation, setGeneralLocation] = useState(
    user?.general_location || ""
  );
  const [avatarAsset, setAvatarAsset] = useState(null);
  const [cityPickerVisible, setCityPickerVisible] = useState(false);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const avatarUri = avatarAsset?.uri || imageUrl(user?.profile_image);

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Please allow photo library access to upload a profile photo."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5MB.");
      return;
    }

    setError("");
    setAvatarAsset(asset);
  };

  const validate = () => {
    const errs = {};
    const trimmed = displayName.trim();
    if (!trimmed) errs.display_name = "Full name is required";
    else if (trimmed.length < 2) errs.display_name = "Name must be at least 2 characters";
    else if (trimmed.length > 100) errs.display_name = "Name must be less than 100 characters";

    if (!skillLevel) errs.skill_level = "Please select your skill level";
    if (!generalLocation) errs.general_location = "Please select your city";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleComplete = async () => {
    if (!validate()) return;

    setError("");
    setSubmitting(true);
    try {
      if (avatarAsset) {
        await updateAvatar(avatarAsset);
      }
      await updateProfile({
        display_name: displayName.trim(),
        skill_level: skillLevel,
        general_location: generalLocation,
      });
      Alert.alert("Profile Complete!", "Your player profile is ready.");
    } catch (err) {
      setError(err.message || "Failed to save profile. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {/* Dark Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.stepPill}>
            <Ionicons name="sparkles" size={12} color={COLORS.lime} />
            <Text style={styles.stepPillText}>PROFILE SETUP</Text>
          </View>
          <TouchableOpacity onPress={logout} hitSlop={8}>
            <Text style={styles.logoutLink}>Log Out</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.headerTitle}>Set up your player profile</Text>
        <Text style={styles.headerSubtitle}>
          Let others get to know you and match you with the right games around the
          Philippines.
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

          <View style={styles.card}>
            {/* Avatar Picker */}
            <View style={styles.avatarSection}>
              <TouchableOpacity
                style={styles.avatarButton}
                onPress={handlePickAvatar}
                activeOpacity={0.85}
              >
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Ionicons name="person" size={44} color={COLORS.textSubtle} />
                  </View>
                )}
                <View style={styles.avatarBadge}>
                  <Ionicons name="camera" size={15} color={COLORS.dark} />
                </View>
              </TouchableOpacity>
              <Text style={styles.avatarHint}>
                {avatarUri
                  ? "Tap to change your photo"
                  : "Tap to upload a photo (max 5MB)"}
              </Text>
            </View>

            {/* Full Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Full Name <Text style={{ color: COLORS.danger }}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.display_name && styles.inputError]}
                placeholder="Juan Dela Cruz"
                placeholderTextColor={COLORS.textSubtle}
                value={displayName}
                onChangeText={(t) => {
                  setDisplayName(t);
                  if (errors.display_name) {
                    setErrors((p) => ({ ...p, display_name: null }));
                  }
                }}
              />
              <FieldError message={errors.display_name} />
            </View>

            {/* Skill Level */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Skill Level <Text style={{ color: COLORS.danger }}>*</Text>
              </Text>
              <View style={styles.chipGrid}>
                {SKILL_LEVELS.map((level) => {
                  const selected = skillLevel === level.value;
                  return (
                    <TouchableOpacity
                      key={level.value}
                      style={[
                        styles.skillChip,
                        selected && styles.skillChipSelected,
                      ]}
                      onPress={() => {
                        setSkillLevel(level.value);
                        if (errors.skill_level) {
                          setErrors((p) => ({ ...p, skill_level: null }));
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.skillChipText,
                          selected && styles.skillChipTextSelected,
                        ]}
                      >
                        {level.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <FieldError message={errors.skill_level} />
            </View>

            {/* City */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                City <Text style={{ color: COLORS.danger }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.input,
                  styles.selectButton,
                  errors.general_location && styles.inputError,
                ]}
                onPress={() => setCityPickerVisible(true)}
              >
                <Text
                  style={
                    generalLocation ? styles.selectText : styles.selectPlaceholder
                  }
                >
                  {generalLocation || "Select your city"}
                </Text>
                <Ionicons name="chevron-down" size={18} color={COLORS.textSubtle} />
              </TouchableOpacity>
              <FieldError message={errors.general_location} />
              <Text style={styles.helperText}>
                This helps others find games near you.
              </Text>
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.primaryBtn, submitting && styles.btnDisabled]}
              onPress={handleComplete}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.dark} />
              ) : (
                <Text style={styles.primaryBtnText}>Complete Setup</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CityPickerModal
        visible={cityPickerVisible}
        value={generalLocation}
        onSelect={(city) => {
          setGeneralLocation(city);
          if (errors.general_location) {
            setErrors((p) => ({ ...p, general_location: null }));
          }
        }}
        onClose={() => setCityPickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.dark,
    paddingTop: TOP_INSET,
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  stepPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(132, 204, 22, 0.16)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stepPillText: {
    color: COLORS.lime,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  logoutLink: { color: "#94a3b8", fontSize: 13, fontWeight: "600" },
  headerTitle: { color: "#ffffff", fontSize: 22, fontWeight: "800" },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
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
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: "500",
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  avatarSection: { alignItems: "center", marginBottom: 22 },
  avatarButton: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 2.5,
    borderColor: COLORS.lime,
    backgroundColor: COLORS.mutedBg,
    position: "relative",
  },
  avatarImg: { width: "100%", height: "100%", borderRadius: 54 },
  avatarFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.lime,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: COLORS.card,
  },
  avatarHint: { marginTop: 10, fontSize: 12, color: COLORS.textMuted },
  fieldGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.text, marginBottom: 7 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.card,
  },
  inputError: { borderColor: COLORS.danger },
  selectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectText: { fontSize: 15, color: COLORS.text },
  selectPlaceholder: { fontSize: 15, color: COLORS.textSubtle },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  skillChip: {
    width: "48%",
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: "center",
  },
  skillChipSelected: {
    borderColor: COLORS.lime,
    backgroundColor: COLORS.limeBg,
  },
  skillChipText: { fontSize: 14, fontWeight: "500", color: COLORS.textMuted },
  skillChipTextSelected: { color: COLORS.limeHover, fontWeight: "700" },
  fieldError: { marginTop: 5, fontSize: 12, color: COLORS.danger },
  helperText: { marginTop: 6, fontSize: 12, color: COLORS.textSubtle },
  primaryBtn: {
    backgroundColor: COLORS.lime,
    paddingVertical: 15,
    borderRadius: 12,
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
  pickerSheet: {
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
  pickerList: { maxHeight: 380 },
  regionHeader: {
    backgroundColor: COLORS.mutedBg,
    paddingHorizontal: 18,
    paddingVertical: 8,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: COLORS.textSubtle,
  },
  cityOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg,
  },
  cityOptionSelected: { backgroundColor: COLORS.limeBg },
  cityOptionText: { fontSize: 14, color: COLORS.text },
  cityOptionTextSelected: { fontWeight: "700", color: COLORS.limeHover },
  emptySearchText: {
    padding: 20,
    textAlign: "center",
    fontSize: 14,
    color: COLORS.textSubtle,
  },
});
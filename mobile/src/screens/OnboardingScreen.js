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
import { AmbientWash } from "../components/AmbientHeader";
import {
  FINOVA,
  FONT,
  TOP_INSET,
  CARD_SHADOW,
} from "../theme/finovaTheme";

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
          <View style={styles.sheetHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Your City</Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={FINOVA.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchWrap}>
            <Ionicons
              name="search-outline"
              size={17}
              color={FINOVA.textSubtle}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search city..."
              placeholderTextColor={FINOVA.textSubtle}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons
                  name="close-circle"
                  size={17}
                  color={FINOVA.textSubtle}
                />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            style={styles.pickerList}
            keyboardShouldPersistTaps="handled"
          >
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
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color={FINOVA.greenDeep}
                        />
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
    else if (trimmed.length < 2)
      errs.display_name = "Name must be at least 2 characters";
    else if (trimmed.length > 100)
      errs.display_name = "Name must be less than 100 characters";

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
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <AmbientWash height={330} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Header */}
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <View style={styles.stepPill}>
                <View style={styles.stepDot} />
                <Text style={styles.stepPillText}>PROFILE SETUP</Text>
              </View>
              <TouchableOpacity
                style={styles.logoutBtn}
                onPress={logout}
                hitSlop={8}
              >
                <Text style={styles.logoutLink}>Log Out</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.headerTitle}>Set up your player profile</Text>
            <Text style={styles.headerSubtitle}>
              Let others get to know you and match you with the right games
              around the Philippines.
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={FINOVA.danger}
              />
              <Text style={styles.errorBannerText}>{error}</Text>
              <TouchableOpacity onPress={() => setError("")} hitSlop={8}>
                <Ionicons name="close" size={18} color={FINOVA.danger} />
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
                    <Ionicons
                      name="person"
                      size={40}
                      color={FINOVA.textSubtle}
                    />
                  </View>
                )}
                <View style={styles.avatarBadge}>
                  <Ionicons name="camera" size={14} color="#FFFFFF" />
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
                Full Name <Text style={{ color: FINOVA.danger }}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.display_name && styles.inputError]}
                placeholder="Juan Dela Cruz"
                placeholderTextColor={FINOVA.textSubtle}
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
                Skill Level <Text style={{ color: FINOVA.danger }}>*</Text>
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
                City <Text style={{ color: FINOVA.danger }}>*</Text>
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
                    generalLocation
                      ? styles.selectText
                      : styles.selectPlaceholder
                  }
                >
                  {generalLocation || "Select your city"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={17}
                  color={FINOVA.textSubtle}
                />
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
                <ActivityIndicator size="small" color="#FFFFFF" />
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
  container: { flex: 1, backgroundColor: FINOVA.canvas },
  scrollContent: {
    paddingTop: TOP_INSET + 4,
    paddingHorizontal: 18,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 18,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  stepPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: FINOVA.glass,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: FINOVA.lime,
  },
  stepPillText: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 10,
    letterSpacing: 0.7,
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: FINOVA.glass,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
  },
  logoutLink: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 12,
  },
  headerTitle: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 24,
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    fontFamily: FONT.regular,
    color: "rgba(255, 255, 255, 0.84)",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FINOVA.dangerBg,
    borderColor: FINOVA.dangerBorder,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.danger,
  },
  card: {
    backgroundColor: FINOVA.card,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 22,
    ...CARD_SHADOW,
  },
  avatarSection: { alignItems: "center", marginBottom: 22 },
  avatarButton: {
    width: 102,
    height: 102,
    borderRadius: 51,
    borderWidth: 1.5,
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.surfaceMuted,
    position: "relative",
  },
  avatarImg: { width: "100%", height: "100%", borderRadius: 51 },
  avatarFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: FINOVA.obsidian,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: FINOVA.card,
  },
  avatarHint: {
    marginTop: 10,
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  fieldGroup: { marginBottom: 18 },
  label: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textSecondary,
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
    backgroundColor: FINOVA.surfaceMuted,
  },
  inputError: { borderColor: FINOVA.danger },
  selectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectText: {
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
  },
  selectPlaceholder: {
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.textSubtle,
  },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  skillChip: {
    width: "48%",
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.card,
    alignItems: "center",
  },
  skillChipSelected: {
    borderColor: FINOVA.obsidian,
    backgroundColor: FINOVA.obsidian,
  },
  skillChipText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textSecondary,
  },
  skillChipTextSelected: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  fieldError: {
    marginTop: 5,
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.danger,
  },
  helperText: {
    marginTop: 6,
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textSubtle,
  },
  primaryBtn: {
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: "#FFFFFF",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(19, 21, 20, 0.45)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    backgroundColor: FINOVA.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "78%",
    paddingTop: 12,
    paddingBottom: 24,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: FINOVA.surfaceSubtle,
    alignSelf: "center",
    marginBottom: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: FINOVA.border,
  },
  modalTitle: {
    fontFamily: FONT.semibold,
    fontSize: 17,
    color: FINOVA.text,
    letterSpacing: -0.3,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    margin: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.surfaceMuted,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
  },
  pickerList: { maxHeight: 380 },
  regionHeader: {
    backgroundColor: FINOVA.surfaceMuted,
    paddingHorizontal: 18,
    paddingVertical: 8,
    fontFamily: FONT.semibold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: FINOVA.textSubtle,
  },
  cityOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: FINOVA.border,
  },
  cityOptionSelected: { backgroundColor: FINOVA.greenSoft },
  cityOptionText: {
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
  },
  cityOptionTextSelected: {
    fontFamily: FONT.semibold,
    color: FINOVA.greenDeep,
  },
  emptySearchText: {
    padding: 20,
    textAlign: "center",
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.textSubtle,
  },
});
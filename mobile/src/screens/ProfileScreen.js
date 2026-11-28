// mobile/src/screens/ProfileScreen.js
import React, { useState, useMemo, useEffect, useCallback } from "react";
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
import { imageUrl, userApi } from "../api";
import { useRealtime } from "../hooks/useRealtime";
import { PHILIPPINE_REGIONS } from "../data/philippineCities";
import { AmbientWash } from "../components/AmbientHeader";
import {
  FINOVA,
  FONT,
  TOP_INSET,
  TAB_BAR_OFFSET,
  CARD_SHADOW,
} from "../theme/finovaTheme";

const SKILL_LEVELS = [
  { value: "", label: "Not specified" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

const TABS = [
  { key: "profile", label: "Profile" },
  { key: "reviews", label: "Reviews" },
  { key: "password", label: "Security" },
];

function SectionCard({ icon, title, children }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderIcon}>
          <Ionicons name={icon} size={15} color={FINOVA.obsidian} />
        </View>
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

function RatingStars({ rating = 0, size = 15 }) {
  const numeric = Number(rating) || 0;
  return (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) => {
        const iconName =
          numeric >= star
            ? "star"
            : numeric >= star - 0.5
              ? "star-half"
              : "star-outline";
        return (
          <Ionicons
            key={star}
            name={iconName}
            size={size}
            color={numeric >= star - 0.5 ? FINOVA.star : FINOVA.surfaceSubtle}
          />
        );
      })}
    </View>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return <Text style={styles.fieldError}>{message}</Text>;
}

function Feedback({ type, text, onDismiss }) {
  if (!text) return null;
  const isError = type === "error";
  return (
    <View
      style={[
        styles.feedback,
        isError ? styles.feedbackError : styles.feedbackSuccess,
      ]}
    >
      <Ionicons
        name={isError ? "alert-circle-outline" : "checkmark-circle-outline"}
        size={18}
        color={isError ? FINOVA.danger : FINOVA.greenDeep}
        style={{ marginTop: 1 }}
      />
      <Text
        style={[
          styles.feedbackText,
          { color: isError ? FINOVA.danger : FINOVA.greenDeep },
        ]}
      >
        {text}
      </Text>
      <TouchableOpacity onPress={onDismiss} hitSlop={8}>
        <Ionicons
          name="close"
          size={18}
          color={isError ? FINOVA.danger : FINOVA.greenDeep}
        />
      </TouchableOpacity>
    </View>
  );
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
            <Text style={styles.modalTitle}>Select City</Text>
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

function PasswordStrengthMeter({ password }) {
  const strength = useMemo(() => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 8) score += 25;
    if (/[A-Z]/.test(password)) score += 25;
    if (/[a-z]/.test(password)) score += 15;
    if (/[0-9]/.test(password)) score += 20;
    if (/[^A-Za-z0-9]/.test(password)) score += 15;
    return Math.min(score, 100);
  }, [password]);

  if (!password) return null;

  const config =
    strength < 30
      ? { label: "Weak", color: FINOVA.danger }
      : strength < 60
        ? { label: "Fair", color: FINOVA.amber }
        : strength < 85
          ? { label: "Good", color: "#0891B2" }
          : { label: "Strong", color: FINOVA.greenPrimary };

  const thresholds = [0, 30, 60, 85];

  return (
    <View style={{ marginTop: 8 }}>
      <View style={styles.strengthBars}>
        {thresholds.map((threshold) => (
          <View
            key={threshold}
            style={[
              styles.strengthBar,
              {
                backgroundColor:
                  strength > threshold ? config.color : FINOVA.surfaceMuted,
              },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.strengthLabel, { color: config.color }]}>
        Password strength: {config.label}
      </Text>
    </View>
  );
}

function PasswordRequirements({ password }) {
  const requirements = useMemo(() => {
    if (!password) return [];
    return [
      { label: "At least 8 characters", met: password.length >= 8 },
      { label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
      { label: "One lowercase letter (a-z)", met: /[a-z]/.test(password) },
      { label: "One number (0-9)", met: /[0-9]/.test(password) },
      {
        label: "One special character (!@#$%^&*)",
        met: /[^A-Za-z0-9]/.test(password),
      },
    ];
  }, [password]);

  if (!password) return null;

  return (
    <View style={styles.reqContainer}>
      <Text style={styles.reqTitle}>PASSWORD REQUIREMENTS</Text>
      {requirements.map((req) => (
        <View key={req.label} style={styles.reqRow}>
          <View
            style={[
              styles.reqBox,
              req.met ? styles.reqBoxMet : styles.reqBoxUnmet,
            ]}
          >
            {req.met && <Ionicons name="checkmark" size={11} color="#FFFFFF" />}
          </View>
          <Text
            style={[
              styles.reqText,
              req.met ? styles.reqTextMet : styles.reqTextUnmet,
            ]}
          >
            {req.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function PasswordField({
  label,
  value,
  onChangeText,
  error,
  show,
  onToggle,
  placeholder,
  children,
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.passwordInputWrap}>
        <TextInput
          style={[
            styles.input,
            styles.passwordInput,
            error && styles.inputError,
          ]}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={placeholder || "••••••••"}
          placeholderTextColor={FINOVA.textSubtle}
        />
        <TouchableOpacity
          onPress={onToggle}
          style={styles.eyeButton}
          hitSlop={8}
        >
          <Ionicons
            name={show ? "eye-off-outline" : "eye-outline"}
            size={19}
            color={FINOVA.textSubtle}
          />
        </TouchableOpacity>
      </View>
      {children}
      <FieldError message={error} />
    </View>
  );
}

function ReviewModal({ review, onClose }) {
  if (!review) return null;
  const image = imageUrl(review?.reviewer?.profile_image);

  return (
    <Modal
      visible={!!review}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalBackdropCenter}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.reviewModalCard}
          onPress={() => {}}
        >
          <View style={styles.reviewModalHeader}>
            <View style={styles.reviewerRow}>
              {image ? (
                <Image
                  source={{ uri: image }}
                  style={styles.reviewerAvatarLg}
                />
              ) : (
                <View style={styles.reviewerAvatarFallbackLg}>
                  <Ionicons name="person" size={18} color={FINOVA.textSubtle} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewerName} numberOfLines={1}>
                  {review?.reviewer?.display_name || "Player"}
                </Text>
                <RatingStars rating={review?.rating} size={14} />
              </View>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={FINOVA.textSubtle} />
            </TouchableOpacity>
          </View>

          {review?.comment ? (
            <Text style={styles.reviewComment}>{review.comment}</Text>
          ) : (
            <Text style={styles.reviewEmptyComment}>
              No written review was provided.
            </Text>
          )}

          {review?.created_at && (
            <Text style={styles.reviewDateFull}>
              {new Date(review.created_at).toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </Text>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export default function ProfileScreen() {
  const {
    user,
    refreshUser,
    updateProfile,
    updatePassword,
    updateAvatar,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [avatarUploading, setAvatarUploading] = useState(false);

  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [generalLocation, setGeneralLocation] = useState(
    user?.general_location || ""
  );
  const [skillLevel, setSkillLevel] = useState(user?.skill_level || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [profileErrors, setProfileErrors] = useState({});
  const [cityPickerVisible, setCityPickerVisible] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [reviews, setReviews] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [selectedReview, setSelectedReview] = useState(null);

  useEffect(() => {
    setDisplayName(user?.display_name || "");
    setGeneralLocation(user?.general_location || "");
    setSkillLevel(user?.skill_level || "");
    setBio(user?.bio || "");
  }, [user]);

  const loadReviews = useCallback(
    async (silent = false) => {
      if (!user?.id) return;
      if (!silent) setReviewsLoading(true);
      try {
        const response = await userApi.getProfile(user.id);
        setReviews(response?.data ?? response);
        setReviewsError("");
      } catch (err) {
        setReviewsError(err.message || "Failed to load reviews");
      } finally {
        setReviewsLoading(false);
      }
    },
    [user?.id]
  );

  useEffect(() => {
    loadReviews(false);
  }, [loadReviews]);

  const subscriptions = useMemo(() => {
    if (!user?.id) return [];
    return [
      { table: "users", filter: `id=eq.${user.id}` },
      { table: "reviews", filter: `reviewed_user_id=eq.${user.id}` },
    ];
  }, [user?.id]);

  const handleRealtimeChange = useCallback(() => {
    refreshUser?.();
    loadReviews(true);
  }, [refreshUser, loadReviews]);

  useRealtime(
    `profile-${user?.id || "anon"}`,
    subscriptions,
    handleRealtimeChange,
    !!user?.id
  );

  const avatarSrc = imageUrl(user?.profile_image);

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
      })
    : "—";

  const skillLabel =
    SKILL_LEVELS.find((l) => l.value && l.value === user?.skill_level)?.label ||
    null;

  const completionFields = [
    user?.display_name,
    user?.skill_level,
    user?.general_location,
    user?.bio,
    user?.profile_image,
  ];
  const completionPct = Math.round(
    (completionFields.filter(Boolean).length / completionFields.length) * 100
  );

  const togglePassword = (key) =>
    setShowPassword((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out of PickleMatch?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          try {
            await logout();
          } catch (err) {
            Alert.alert("Error", err.message || "Failed to log out.");
          }
        },
      },
    ]);
  };

  const handleAvatarPick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Please allow photo library access to update your profile picture."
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
      setSuccess("");
      return;
    }

    setError("");
    setSuccess("");
    setAvatarUploading(true);
    try {
      await updateAvatar(asset);
      setSuccess("Profile photo updated!");
    } catch (err) {
      setError(err.message || "Failed to upload image");
    } finally {
      setAvatarUploading(false);
    }
  };

  const validateProfile = () => {
    const errs = {};
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      errs.display_name = "Display name is required";
    } else if (trimmedName.length < 2) {
      errs.display_name = "Name must be at least 2 characters";
    } else if (trimmedName.length > 100) {
      errs.display_name = "Name must be less than 100 characters";
    }

    if (generalLocation.length > 100) {
      errs.general_location = "Location must be less than 100 characters";
    }

    if (bio.length > 500) {
      errs.bio = "Bio must be less than 500 characters";
    }

    setProfileErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onProfileSubmit = async () => {
    if (!validateProfile()) return;

    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await updateProfile({
        display_name: displayName.trim(),
        general_location: generalLocation,
        skill_level: skillLevel,
        bio: bio.trim(),
      });
      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(err.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const validatePassword = () => {
    const errs = {};
    if (!currentPassword) {
      errs.current_password = "Current password is required";
    }

    if (!newPassword) {
      errs.new_password = "New password is required";
    } else if (newPassword.length < 8) {
      errs.new_password = "Password must be at least 8 characters";
    } else if (
      !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(newPassword)
    ) {
      errs.new_password =
        "Must contain uppercase, lowercase, number, and special character";
    }

    if (!confirmPassword) {
      errs.confirm_password = "Please confirm your password";
    } else if (confirmPassword !== newPassword) {
      errs.confirm_password = "Passwords do not match";
    }

    setPasswordErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onPasswordSubmit = async () => {
    if (!validatePassword()) return;

    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await updatePassword(currentPassword, newPassword);
      setSuccess("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordErrors({});
    } catch (err) {
      setError(err.message || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Seamless Botanical Green Wash */}
      <AmbientWash height={320} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Finova Top Bar */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Profile</Text>
              <Text style={styles.headerSubtitle}>
                Player identity and account settings
              </Text>
            </View>

            <TouchableOpacity
              style={styles.glassCircleBtn}
              onPress={handleLogout}
              activeOpacity={0.8}
            >
              <Ionicons name="log-out-outline" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <Feedback type="error" text={error} onDismiss={() => setError("")} />
          <Feedback
            type="success"
            text={success}
            onDismiss={() => setSuccess("")}
          />

          {/* Elevated Finova-Style Player Card */}
          <View style={styles.identityCard}>
            <View style={styles.identityRow}>
              <TouchableOpacity
                onPress={handleAvatarPick}
                disabled={avatarUploading}
                style={styles.avatarButton}
                activeOpacity={0.85}
              >
                {avatarSrc ? (
                  <Image source={{ uri: avatarSrc }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Ionicons
                      name="person"
                      size={28}
                      color={FINOVA.textSubtle}
                    />
                  </View>
                )}
                <View style={styles.avatarBadge}>
                  {avatarUploading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="camera" size={12} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>

              <View style={{ flex: 1 }}>
                <Text style={styles.userName} numberOfLines={1}>
                  {user?.display_name || "Player"}
                </Text>
                <Text style={styles.userEmail} numberOfLines={1}>
                  {user?.email}
                </Text>

                {(skillLabel || user?.general_location) && (
                  <View style={styles.tagsRow}>
                    {skillLabel && (
                      <View style={styles.tagGreen}>
                        <Text style={styles.tagGreenText}>{skillLabel}</Text>
                      </View>
                    )}
                    {user?.general_location && (
                      <View style={styles.tagMuted}>
                        <Text style={styles.tagMutedText}>
                          {user.general_location}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            </View>

            {/* Finova-style Thin Progress Strip */}
            <View style={styles.dividerSection}>
              <View style={styles.completenessHeader}>
                <Text style={styles.completenessLabel}>
                  Profile completeness
                </Text>
                <Text style={styles.completenessPct}>{completionPct}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${completionPct}%` }]}
                />
              </View>
              <Text style={styles.memberSinceText}>
                Member since {memberSince}
              </Text>
            </View>
          </View>

          {/* Pill Segmented Tab Switcher */}
          <View style={styles.tabBar}>
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tabPill, isActive && styles.tabPillActive]}
                  onPress={() => setActiveTab(tab.key)}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      isActive && styles.tabPillTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Active Tab Section */}
          {activeTab === "profile" && (
            <SectionCard icon="create-outline" title="Public Profile">
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Display Name <Text style={{ color: FINOVA.danger }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    profileErrors.display_name && styles.inputError,
                  ]}
                  value={displayName}
                  onChangeText={(t) => {
                    setDisplayName(t);
                    if (profileErrors.display_name) {
                      setProfileErrors((p) => ({ ...p, display_name: null }));
                    }
                  }}
                  placeholder="Your name"
                  placeholderTextColor={FINOVA.textSubtle}
                />
                <FieldError message={profileErrors.display_name} />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Location</Text>
                <TouchableOpacity
                  style={[
                    styles.input,
                    styles.selectButton,
                    profileErrors.general_location && styles.inputError,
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
                <FieldError message={profileErrors.general_location} />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Skill Level</Text>
                <View style={styles.skillGrid}>
                  {SKILL_LEVELS.map((level) => {
                    const selected = skillLevel === level.value;
                    return (
                      <TouchableOpacity
                        key={level.label}
                        style={[
                          styles.skillChip,
                          selected && styles.skillChipSelected,
                        ]}
                        onPress={() => setSkillLevel(level.value)}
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
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Bio</Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textarea,
                    profileErrors.bio && styles.inputError,
                  ]}
                  value={bio}
                  onChangeText={(t) => {
                    setBio(t);
                    if (profileErrors.bio) {
                      setProfileErrors((p) => ({ ...p, bio: null }));
                    }
                  }}
                  placeholder="Tell others about yourself..."
                  placeholderTextColor={FINOVA.textSubtle}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                <FieldError message={profileErrors.bio} />
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, loading && styles.btnDisabled]}
                onPress={onProfileSubmit}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </SectionCard>
          )}

          {activeTab === "reviews" && (
            <SectionCard icon="star-outline" title="Your Reviews">
              {reviewsLoading ? (
                <View style={styles.centeredBox}>
                  <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
                  <Text style={styles.mutedText}>Loading reviews...</Text>
                </View>
              ) : reviewsError ? (
                <Text style={styles.fieldError}>{reviewsError}</Text>
              ) : reviews?.total_reviews > 0 ? (
                <>
                  <View style={styles.ratingSummaryBox}>
                    <View style={styles.ratingScoreCol}>
                      <Text style={styles.ratingBigNumber}>
                        {parseFloat(reviews.average_rating).toFixed(1)}
                      </Text>
                      <RatingStars rating={reviews.average_rating} size={14} />
                    </View>
                    <Text style={styles.ratingCountText}>
                      Based on {reviews.total_reviews} review
                      {reviews.total_reviews !== 1 ? "s" : ""}
                    </Text>
                  </View>

                  {reviews.recent_reviews?.map((review, idx) => {
                    const image = imageUrl(review.reviewer?.profile_image);
                    return (
                      <TouchableOpacity
                        key={review.id}
                        style={[
                          styles.reviewItem,
                          idx === 0 && { borderTopWidth: 0 },
                        ]}
                        onPress={() => setSelectedReview(review)}
                      >
                        {image ? (
                          <Image
                            source={{ uri: image }}
                            style={styles.reviewerAvatar}
                          />
                        ) : (
                          <View style={styles.reviewerAvatarFallback}>
                            <Ionicons
                              name="person"
                              size={16}
                              color={FINOVA.textSubtle}
                            />
                          </View>
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.reviewerName} numberOfLines={1}>
                            {review.reviewer?.display_name || "Player"}
                          </Text>
                          <RatingStars rating={review.rating} size={13} />
                        </View>
                        {review.created_at && (
                          <Text style={styles.reviewDate}>
                            {new Date(review.created_at).toLocaleDateString(
                              undefined,
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              }
                            )}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </>
              ) : (
                <Text style={styles.mutedText}>
                  You have no reviews yet. Reviews appear after you complete
                  sessions with other players.
                </Text>
              )}
            </SectionCard>
          )}

          {activeTab === "password" && (
            <SectionCard icon="lock-closed-outline" title="Change Password">
              <PasswordField
                label="Current Password"
                value={currentPassword}
                onChangeText={(t) => {
                  setCurrentPassword(t);
                  if (passwordErrors.current_password) {
                    setPasswordErrors((p) => ({
                      ...p,
                      current_password: null,
                    }));
                  }
                }}
                show={showPassword.current}
                onToggle={() => togglePassword("current")}
                error={passwordErrors.current_password}
              />

              <PasswordField
                label="New Password"
                value={newPassword}
                onChangeText={(t) => {
                  setNewPassword(t);
                  if (passwordErrors.new_password) {
                    setPasswordErrors((p) => ({ ...p, new_password: null }));
                  }
                }}
                show={showPassword.new}
                onToggle={() => togglePassword("new")}
                error={passwordErrors.new_password}
              >
                <PasswordStrengthMeter password={newPassword} />
                <PasswordRequirements password={newPassword} />
              </PasswordField>

              <PasswordField
                label="Confirm New Password"
                value={confirmPassword}
                onChangeText={(t) => {
                  setConfirmPassword(t);
                  if (passwordErrors.confirm_password) {
                    setPasswordErrors((p) => ({
                      ...p,
                      confirm_password: null,
                    }));
                  }
                }}
                show={showPassword.confirm}
                onToggle={() => togglePassword("confirm")}
                error={passwordErrors.confirm_password}
              />

              <TouchableOpacity
                style={[styles.primaryBtn, loading && styles.btnDisabled]}
                onPress={onPasswordSubmit}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Change Password</Text>
                )}
              </TouchableOpacity>
            </SectionCard>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <CityPickerModal
        visible={cityPickerVisible}
        value={generalLocation}
        onSelect={(city) => {
          setGeneralLocation(city);
          if (profileErrors.general_location) {
            setProfileErrors((p) => ({ ...p, general_location: null }));
          }
        }}
        onClose={() => setCityPickerVisible(false)}
      />

      <ReviewModal
        review={selectedReview}
        onClose={() => setSelectedReview(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: FINOVA.canvas },
  scrollContent: {
    paddingTop: TOP_INSET + 4,
    paddingHorizontal: 18,
    paddingBottom: TAB_BAR_OFFSET + 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 18,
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
    marginTop: 2,
  },
  glassCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FINOVA.glass,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  feedback: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  feedbackError: {
    backgroundColor: FINOVA.dangerBg,
    borderColor: FINOVA.dangerBorder,
  },
  feedbackSuccess: {
    backgroundColor: FINOVA.greenSoft,
    borderColor: "rgba(95, 152, 72, 0.35)",
  },
  feedbackText: {
    flex: 1,
    fontFamily: FONT.medium,
    fontSize: 13,
  },

  // Elevated Player Identity Card
  identityCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: FINOVA.border,
    padding: 18,
    marginBottom: 16,
    ...CARD_SHADOW,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.surfaceMuted,
    position: "relative",
  },
  avatarImg: { width: "100%", height: "100%", borderRadius: 34 },
  avatarFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 25,
    height: 25,
    borderRadius: 12.5,
    backgroundColor: FINOVA.obsidian,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: FINOVA.card,
  },
  userName: {
    fontFamily: FONT.semibold,
    fontSize: 18,
    color: FINOVA.text,
    letterSpacing: -0.35,
  },
  userEmail: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
    marginTop: 2,
  },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 },
  tagGreen: {
    backgroundColor: FINOVA.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagGreenText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.greenDeep,
  },
  tagMuted: {
    backgroundColor: FINOVA.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagMutedText: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: FINOVA.textSecondary,
  },
  dividerSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  completenessHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 7,
  },
  completenessLabel: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textSecondary,
  },
  completenessPct: {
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
    backgroundColor: FINOVA.greenPrimary,
  },
  memberSinceText: {
    fontFamily: FONT.regular,
    fontSize: 11,
    color: FINOVA.textSubtle,
    marginTop: 8,
  },

  // Pill Tab Switcher
  tabBar: {
    flexDirection: "row",
    backgroundColor: FINOVA.card,
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: FINOVA.border,
    marginBottom: 14,
    ...CARD_SHADOW,
  },
  tabPill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 999,
  },
  tabPillActive: { backgroundColor: FINOVA.obsidian },
  tabPillText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  tabPillTextActive: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },

  // Section Cards
  card: {
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FINOVA.border,
    marginBottom: 14,
    overflow: "hidden",
    ...CARD_SHADOW,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: FINOVA.border,
  },
  cardHeaderIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
    letterSpacing: -0.2,
  },
  cardBody: { padding: 16 },
  fieldGroup: { marginBottom: 15 },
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
  textarea: { minHeight: 90, paddingTop: 12 },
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
  skillGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  skillChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.card,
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
  primaryBtn: {
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 15,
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

  // Password Security
  passwordInputWrap: { position: "relative" },
  passwordInput: { paddingRight: 44 },
  eyeButton: {
    position: "absolute",
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  strengthBars: { flexDirection: "row", gap: 4, height: 4, marginBottom: 6 },
  strengthBar: { flex: 1, borderRadius: 999 },
  strengthLabel: { fontFamily: FONT.medium, fontSize: 12 },
  reqContainer: { marginTop: 12, gap: 6 },
  reqTitle: {
    fontFamily: FONT.semibold,
    fontSize: 10,
    color: FINOVA.textSubtle,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  reqRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  reqBox: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  reqBoxMet: {
    borderColor: FINOVA.greenPrimary,
    backgroundColor: FINOVA.greenPrimary,
  },
  reqBoxUnmet: { borderColor: FINOVA.borderStrong },
  reqText: { fontFamily: FONT.regular, fontSize: 12 },
  reqTextMet: { fontFamily: FONT.medium, color: FINOVA.greenDeep },
  reqTextUnmet: { color: FINOVA.textSubtle },

  // Reviews
  centeredBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
  },
  mutedText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    lineHeight: 20,
    color: FINOVA.textMuted,
  },
  ratingSummaryBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    backgroundColor: FINOVA.surfaceMuted,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  ratingScoreCol: { alignItems: "center", gap: 4 },
  ratingBigNumber: {
    fontFamily: FONT.semibold,
    fontSize: 32,
    color: FINOVA.text,
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"],
  },
  ratingCountText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  starsRow: { flexDirection: "row", gap: 2 },
  reviewItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  reviewerAvatar: { width: 36, height: 36, borderRadius: 18 },
  reviewerAvatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewerName: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
    marginBottom: 2,
  },
  reviewDate: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textSubtle,
  },

  // Modals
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
  modalBackdropCenter: {
    flex: 1,
    backgroundColor: "rgba(19, 21, 20, 0.5)",
    justifyContent: "center",
    padding: 20,
  },
  reviewModalCard: {
    backgroundColor: FINOVA.card,
    borderRadius: 24,
    padding: 20,
  },
  reviewModalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  reviewerRow: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  reviewerAvatarLg: { width: 42, height: 42, borderRadius: 21 },
  reviewerAvatarFallbackLg: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewComment: {
    marginTop: 16,
    fontFamily: FONT.regular,
    fontSize: 14,
    lineHeight: 21,
    color: FINOVA.textSecondary,
  },
  reviewEmptyComment: {
    marginTop: 16,
    fontFamily: FONT.regular,
    fontSize: 14,
    fontStyle: "italic",
    color: FINOVA.textSubtle,
  },
  reviewDateFull: {
    marginTop: 16,
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textSubtle,
  },
});
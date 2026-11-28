// mobile/src/screens/CreateSessionScreen.js
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  Image,
  Switch,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
  PermissionsAndroid,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { sessionApi, courtApi, imageUrl } from "../api";
import CourtPreviewImage from "../components/CourtPreviewImage";
import { AmbientWash, AmbientHeader } from "../components/AmbientHeader";
import {
  FINOVA,
  FONT,
  TOP_INSET,
  TAB_BAR_OFFSET,
  CARD_SHADOW,
  FLOAT_SHADOW,
} from "../theme/finovaTheme";

const DEFAULT_REGION = {
  latitude: 10.3157,
  longitude: 123.8854,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

const CLEAN_MAP_STYLE = [
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  {
    featureType: "transit",
    elementType: "labels.icon",
    stylers: [{ visibility: "off" }],
  },
];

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

function getValidCoords(court) {
  if (
    !court ||
    court.latitude == null ||
    court.longitude == null ||
    court.latitude === "" ||
    court.longitude === ""
  ) {
    return null;
  }
  const lat = Number(court.latitude);
  const lng = Number(court.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function FieldError({ message }) {
  if (!message) return null;
  return <Text style={styles.fieldError}>{message}</Text>;
}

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

function CourtPickerModal({
  visible,
  initialMode = "map",
  courts,
  loading,
  selectedCourt,
  onSelect,
  onClose,
}) {
  const mapRef = useRef(null);
  const [viewMode, setViewMode] = useState(initialMode);
  const [mapType, setMapType] = useState("hybrid");
  const [search, setSearch] = useState("");
  const [draftCourt, setDraftCourt] = useState(selectedCourt || null);
  const [hasLocationPerm, setHasLocationPerm] = useState(false);
  const [userCoord, setUserCoord] = useState(null);

  useEffect(() => {
    if (!visible) return;
    setViewMode(initialMode);
    setDraftCourt(selectedCourt || null);
    setSearch("");
  }, [visible, initialMode, selectedCourt]);

  useEffect(() => {
    if (!visible) return;
    (async () => {
      if (Platform.OS === "android") {
        try {
          const already = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );
          if (already) {
            setHasLocationPerm(true);
            return;
          }
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );
          setHasLocationPerm(granted === PermissionsAndroid.RESULTS.GRANTED);
        } catch (err) {
          console.warn("Location permission error:", err);
        }
      } else {
        setHasLocationPerm(true);
      }
    })();
  }, [visible]);

  const filteredCourts = useMemo(() => {
    const list = Array.isArray(courts) ? courts : [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.address || "").toLowerCase().includes(q)
    );
  }, [courts, search]);

  const mappableCourts = useMemo(
    () =>
      filteredCourts
        .map((c) => {
          const coords = getValidCoords(c);
          return coords ? { ...c, lat: coords.lat, lng: coords.lng } : null;
        })
        .filter(Boolean),
    [filteredCourts]
  );

  const fitAllCourts = useCallback(() => {
    if (!mapRef.current || mappableCourts.length === 0) return;
    if (mappableCourts.length === 1) {
      mapRef.current.animateToRegion(
        {
          latitude: mappableCourts[0].lat,
          longitude: mappableCourts[0].lng,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        400
      );
      return;
    }

    mapRef.current.fitToCoordinates(
      mappableCourts.map((c) => ({ latitude: c.lat, longitude: c.lng })),
      {
        edgePadding: {
          top: 70,
          right: 50,
          bottom: draftCourt ? 300 : 90,
          left: 50,
        },
        animated: true,
      }
    );
  }, [mappableCourts, draftCourt]);

  const focusCourtOnMap = useCallback((court) => {
    setDraftCourt(court);
    setViewMode("map");
    const coords = getValidCoords(court);
    if (coords) {
      setTimeout(() => {
        mapRef.current?.animateToRegion(
          {
            latitude: coords.lat,
            longitude: coords.lng,
            latitudeDelta: 0.012,
            longitudeDelta: 0.012,
          },
          400
        );
      }, 100);
    }
  }, []);

  const handleMapReady = useCallback(() => {
    const selectedCoords = getValidCoords(draftCourt);
    if (selectedCoords && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: selectedCoords.lat,
          longitude: selectedCoords.lng,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        350
      );
    } else {
      fitAllCourts();
    }
  }, [draftCourt, fitAllCourts]);

  const centerOnUser = () => {
    if (userCoord && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: userCoord.latitude,
          longitude: userCoord.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        450
      );
    } else {
      fitAllCourts();
    }
  };

  const confirmCourt = (court) => {
    if (!court) return;
    onSelect(court);
    onClose();
  };

  const renderListItem = ({ item }) => {
    const isCurrent = selectedCourt?.id === item.id;
    const isDraft = draftCourt?.id === item.id;
    const hasCoords = Boolean(getValidCoords(item));

    return (
      <TouchableOpacity
        style={[
          styles.courtOption,
          (isCurrent || isDraft) && styles.courtOptionSelected,
        ]}
        onPress={() => confirmCourt(item)}
        activeOpacity={0.85}
      >
        <View style={styles.courtOptionIcon}>
          <Ionicons
            name="location-outline"
            size={17}
            color={isCurrent || isDraft ? FINOVA.greenDeep : FINOVA.obsidian}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.courtOptionName,
              (isCurrent || isDraft) && styles.courtOptionNameSelected,
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          {item.address ? (
            <Text style={styles.courtOptionAddr} numberOfLines={2}>
              {item.address}
            </Text>
          ) : null}
        </View>

        {hasCoords && (
          <TouchableOpacity
            style={styles.peekMapBtn}
            onPress={(e) => {
              e.stopPropagation();
              focusCourtOnMap(item);
            }}
            hitSlop={6}
            activeOpacity={0.8}
          >
            <Ionicons name="map-outline" size={16} color={FINOVA.obsidian} />
          </TouchableOpacity>
        )}

        {isCurrent && (
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={FINOVA.greenPrimary}
          />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.pickerContainer}>
        <StatusBar
          barStyle="light-content"
          translucent
          backgroundColor="transparent"
        />

        {/* Finova Ambient Modal Header */}
        <AmbientHeader style={styles.pickerHeaderWrap}>
          <View style={styles.pickerHeaderTop}>
            <TouchableOpacity
              style={styles.pickerBackBtn}
              onPress={onClose}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={19} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={styles.pickerTitle}>Select Court</Text>
              <Text style={styles.pickerSubtitle}>
                {filteredCourts.length} active court
                {filteredCourts.length !== 1 ? "s" : ""}
              </Text>
            </View>

            <View style={styles.segmentWrap}>
              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  viewMode === "map" && styles.segmentBtnActive,
                ]}
                onPress={() => setViewMode("map")}
                activeOpacity={0.85}
              >
                <Ionicons name="map-outline" size={14} color="#FFFFFF" />
                <Text
                  style={[
                    styles.segmentText,
                    viewMode === "map" && styles.segmentTextActive,
                  ]}
                >
                  Map
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  viewMode === "list" && styles.segmentBtnActive,
                ]}
                onPress={() => setViewMode("list")}
                activeOpacity={0.85}
              >
                <Ionicons name="list-outline" size={14} color="#FFFFFF" />
                <Text
                  style={[
                    styles.segmentText,
                    viewMode === "list" && styles.segmentTextActive,
                  ]}
                >
                  List
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.pickerSearchBox}>
            <Ionicons
              name="search-outline"
              size={17}
              color={FINOVA.textSubtle}
            />
            <TextInput
              style={styles.pickerSearchInput}
              placeholder="Search court name or address..."
              placeholderTextColor={FINOVA.textSubtle}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              onSubmitEditing={() => {
                if (viewMode === "map") fitAllCourts();
              }}
              autoCorrect={false}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={17}
                  color={FINOVA.textSubtle}
                />
              </TouchableOpacity>
            )}
          </View>
        </AmbientHeader>

        {/* Body */}
        {loading ? (
          <View style={styles.pickerCenter}>
            <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
            <Text style={styles.mutedText}>Loading courts...</Text>
          </View>
        ) : viewMode === "map" ? (
          <View style={styles.mapWrap}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_GOOGLE}
              style={StyleSheet.absoluteFill}
              initialRegion={DEFAULT_REGION}
              mapType={mapType}
              customMapStyle={
                mapType === "standard" ? CLEAN_MAP_STYLE : undefined
              }
              showsUserLocation={hasLocationPerm}
              showsMyLocationButton={false}
              showsCompass={false}
              onMapReady={handleMapReady}
              onUserLocationChange={(e) => {
                const coord = e.nativeEvent?.coordinate;
                if (coord) setUserCoord(coord);
              }}
              onPress={() => setDraftCourt(null)}
            >
              {mappableCourts.map((court) => {
                const isSelected = draftCourt?.id === court.id;
                return (
                  <Marker
                    key={`${court.id}-${isSelected ? "sel" : "def"}`}
                    coordinate={{ latitude: court.lat, longitude: court.lng }}
                    onPress={(e) => {
                      e.stopPropagation();
                      focusCourtOnMap(court);
                    }}
                    tracksViewChanges={false}
                    zIndex={isSelected ? 10 : 1}
                  >
                    <View
                      style={[
                        styles.pinOuter,
                        isSelected && styles.pinOuterSelected,
                      ]}
                    >
                      <Ionicons
                        name="tennisball"
                        size={isSelected ? 15 : 13}
                        color={isSelected ? FINOVA.lime : FINOVA.obsidian}
                      />
                    </View>
                  </Marker>
                );
              })}
            </MapView>

            {/* Floating Map Action Controls */}
            <View style={styles.fabStack}>
              <TouchableOpacity
                style={styles.fabBtn}
                onPress={() =>
                  setMapType((t) =>
                    t === "standard" ? "hybrid" : "standard"
                  )
                }
                activeOpacity={0.85}
              >
                <Ionicons
                  name={
                    mapType === "standard" ? "layers-outline" : "map-outline"
                  }
                  size={19}
                  color={FINOVA.obsidian}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.fabBtn}
                onPress={fitAllCourts}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="scan-outline"
                  size={19}
                  color={FINOVA.obsidian}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.fabBtn}
                onPress={centerOnUser}
                activeOpacity={0.85}
              >
                <Ionicons name="locate" size={19} color={FINOVA.greenDeep} />
              </TouchableOpacity>
            </View>

            {search.trim().length > 0 && mappableCourts.length === 0 && (
              <View style={styles.mapEmptyPill}>
                <Ionicons name="search-outline" size={14} color="#FFFFFF" />
                <Text style={styles.mapHintText}>
                  No courts match "{search.trim()}"
                </Text>
              </View>
            )}

            {/* Floating Bottom Confirmation Card (with Street View Preview) */}
            {draftCourt ? (
              <View style={styles.floatingCard}>
                <CourtPreviewImage
                  court={draftCourt}
                  height={128}
                  style={{ marginBottom: 12 }}
                />

                <View style={styles.floatingHeader}>
                  <View style={styles.floatingIconBox}>
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color={FINOVA.obsidian}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.floatingCourtName} numberOfLines={1}>
                      {draftCourt.name}
                    </Text>
                    <Text style={styles.floatingCourtAddr} numberOfLines={2}>
                      {draftCourt.address || "Address not specified"}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setDraftCourt(null)}
                    hitSlop={10}
                  >
                    <Ionicons
                      name="close"
                      size={20}
                      color={FINOVA.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.floatingActions}>
                  <TouchableOpacity
                    style={styles.useCourtBtn}
                    onPress={() => confirmCourt(draftCourt)}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="checkmark-circle"
                      size={17}
                      color={FINOVA.lime}
                    />
                    <Text style={styles.useCourtBtnText}>Use This Court</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.mapHintPill}>
                <Ionicons
                  name="hand-left-outline"
                  size={13}
                  color={FINOVA.lime}
                />
                <Text style={styles.mapHintText}>
                  Tap a pin to choose your court
                </Text>
              </View>
            )}
          </View>
        ) : (
          <FlatList
            data={filteredCourts}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderListItem}
            contentContainerStyle={styles.pickerListContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.pickerCenter}>
                <Ionicons
                  name="location-outline"
                  size={28}
                  color={FINOVA.textSubtle}
                />
                <Text style={styles.emptyModalText}>No courts found</Text>
              </View>
            }
          />
        )}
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
  const [courtPickerMode, setCourtPickerMode] = useState("map");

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
        setSessionDate(
          s.session_date
            ? String(s.session_date).split("T")[0]
            : getLocalDateString(0)
        );
        setStartTime(s.start_time ? String(s.start_time).slice(0, 5) : "08:00");
        setEndTime(s.end_time ? String(s.end_time).slice(0, 5) : "10:00");
        setEstimatedCost(
          s.estimated_cost_per_player != null
            ? String(s.estimated_cost_per_player)
            : ""
        );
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

  useEffect(() => {
    const pre = route?.params?.preselectedCourt;
    if (!isEdit && pre?.id) {
      setSelectedCourt(pre);
    }
  }, [isEdit, route?.params?.preselectedCourt]);

  const openCourtPicker = (mode = "map") => {
    setCourtPickerMode(mode);
    setCourtModalVisible(true);
  };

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
    else if (title.length < 3)
      errs.session_title = "Title must be at least 3 characters";

    const max = parseInt(maxPlayers, 10);
    if (!maxPlayers || Number.isNaN(max))
      errs.max_players = "Max players is required";
    else if (max < 2) errs.max_players = "At least 2 players required";
    else if (max > 50) errs.max_players = "Maximum 50 players";

    if (estimatedCost.trim() !== "") {
      const cost = parseFloat(estimatedCost);
      if (Number.isNaN(cost) || cost < 0)
        errs.estimated_cost = "Cost must be a positive number";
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
      setError(
        err.message || `Failed to ${isEdit ? "update" : "create"} session`
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingSession) {
    return (
      <View style={styles.centeredScreen}>
        <ActivityIndicator size="small" color={FINOVA.greenPrimary} />
        <Text style={styles.mutedText}>Loading session...</Text>
      </View>
    );
  }

  const qrPreviewUri = qrAsset?.uri || existingQrUrl;
  const selectedCoords = getValidCoords(selectedCourt);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <AmbientWash height={290} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Seamless Top Title over Green Wash */}
          <View style={styles.topHeader}>
            <Text style={styles.headerTitle}>
              {isEdit ? "Edit Session" : "Host a Session"}
            </Text>
            <Text style={styles.headerSubtitle}>
              {isEdit
                ? "Update your match details and court."
                : "Set up a pickleball game and invite players."}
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

          {/* Session Details */}
          <SectionCard
            icon="information-circle-outline"
            title="Session Details"
          >
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Session Title <Text style={{ color: FINOVA.danger }}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.session_title && styles.inputError]}
                placeholder="e.g., Saturday Morning Doubles"
                placeholderTextColor={FINOVA.textSubtle}
                value={sessionTitle}
                onChangeText={(t) => {
                  setSessionTitle(t);
                  if (errors.session_title)
                    setErrors((p) => ({ ...p, session_title: null }));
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
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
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
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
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
                  Max Players <Text style={{ color: FINOVA.danger }}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.max_players && styles.inputError]}
                  keyboardType="number-pad"
                  value={maxPlayers}
                  onChangeText={setMaxPlayers}
                  placeholder="4"
                  placeholderTextColor={FINOVA.textSubtle}
                />
                <FieldError message={errors.max_players} />
              </View>

              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Est. Cost (₱)</Text>
                <TextInput
                  style={[
                    styles.input,
                    errors.estimated_cost && styles.inputError,
                  ]}
                  keyboardType="decimal-pad"
                  value={estimatedCost}
                  onChangeText={setEstimatedCost}
                  placeholder="Optional"
                  placeholderTextColor={FINOVA.textSubtle}
                />
                <FieldError message={errors.estimated_cost} />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Add rules, what to bring, court number..."
                placeholderTextColor={FINOVA.textSubtle}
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
                  <Text style={styles.switchLabel}>
                    I'm playing in this session
                  </Text>
                  <Text style={styles.switchSub}>
                    Adds you as a confirmed participant automatically.
                  </Text>
                </View>
                <Switch
                  value={organizerPlaying}
                  onValueChange={setOrganizerPlaying}
                  trackColor={{
                    false: FINOVA.surfaceSubtle,
                    true: FINOVA.greenPrimary,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>
            )}
          </SectionCard>

          {/* Date & Time */}
          <SectionCard icon="calendar-outline" title="Date & Time">
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Date (YYYY-MM-DD){" "}
                <Text style={{ color: FINOVA.danger }}>*</Text>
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
                      style={[
                        styles.miniChip,
                        active && styles.miniChipActive,
                      ]}
                      onPress={() => setSessionDate(val)}
                    >
                      <Text
                        style={[
                          styles.miniChipText,
                          active && styles.miniChipTextActive,
                        ]}
                      >
                        {d.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                style={[
                  styles.input,
                  errors.session_date && styles.inputError,
                ]}
                value={sessionDate}
                onChangeText={setSessionDate}
                placeholder="2026-11-29"
                placeholderTextColor={FINOVA.textSubtle}
              />
              <FieldError message={errors.session_date} />
            </View>

            <View style={styles.twoCol}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>
                  Start Time <Text style={{ color: FINOVA.danger }}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.start_time && styles.inputError]}
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="08:00"
                  placeholderTextColor={FINOVA.textSubtle}
                />
                <FieldError message={errors.start_time} />
              </View>

              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>
                  End Time <Text style={{ color: FINOVA.danger }}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.end_time && styles.inputError]}
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="10:00"
                  placeholderTextColor={FINOVA.textSubtle}
                />
                <FieldError message={errors.end_time} />
              </View>
            </View>
          </SectionCard>

          {/* Court / Venue */}
          <SectionCard icon="location-outline" title="Court / Venue">
            <Text style={styles.label}>
              Court <Text style={{ color: FINOVA.danger }}>*</Text>
            </Text>

            <TouchableOpacity
              style={[
                styles.selectBtn,
                selectedCourt && styles.selectBtnFilled,
                errors.court_id && styles.inputError,
              ]}
              onPress={() => openCourtPicker("map")}
              activeOpacity={0.85}
            >
              <View style={styles.selectIconWrap}>
                <Ionicons
                  name={selectedCourt ? "location-outline" : "map-outline"}
                  size={17}
                  color={selectedCourt ? FINOVA.greenDeep : FINOVA.obsidian}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={
                    selectedCourt ? styles.selectText : styles.selectPlaceholder
                  }
                  numberOfLines={1}
                >
                  {selectedCourt
                    ? selectedCourt.name
                    : loadingCourts
                      ? "Loading courts..."
                      : "Select a pickleball court"}
                </Text>
                {selectedCourt?.address ? (
                  <Text style={styles.selectSub} numberOfLines={1}>
                    {selectedCourt.address}
                  </Text>
                ) : null}
              </View>
              <Ionicons
                name="chevron-forward"
                size={17}
                color={FINOVA.textSubtle}
              />
            </TouchableOpacity>
            <FieldError message={errors.court_id} />

            <View style={styles.courtPickerActions}>
              <TouchableOpacity
                style={styles.pickMapBtn}
                onPress={() => openCourtPicker("map")}
                disabled={loadingCourts}
                activeOpacity={0.85}
              >
                <Ionicons name="map-outline" size={15} color="#FFFFFF" />
                <Text style={styles.pickMapBtnText}>
                  {selectedCourt ? "Change on Map" : "Pick on Map"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.pickListBtn}
                onPress={() => openCourtPicker("list")}
                disabled={loadingCourts}
                activeOpacity={0.85}
              >
                <Ionicons name="list-outline" size={15} color={FINOVA.text} />
                <Text style={styles.pickListBtnText}>Browse List</Text>
              </TouchableOpacity>
            </View>

            {/* Hybrid Satellite Preview Map for Selected Court */}
            {selectedCoords && (
              <TouchableOpacity
                style={styles.previewMapWrap}
                onPress={() => openCourtPicker("map")}
                activeOpacity={0.9}
              >
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                  <MapView
                    key={String(selectedCourt.id)}
                    provider={PROVIDER_GOOGLE}
                    style={{ flex: 1 }}
                    mapType="hybrid"
                    scrollEnabled={false}
                    zoomEnabled={false}
                    rotateEnabled={false}
                    pitchEnabled={false}
                    initialRegion={{
                      latitude: selectedCoords.lat,
                      longitude: selectedCoords.lng,
                      latitudeDelta: 0.008,
                      longitudeDelta: 0.008,
                    }}
                    region={{
                      latitude: selectedCoords.lat,
                      longitude: selectedCoords.lng,
                      latitudeDelta: 0.008,
                      longitudeDelta: 0.008,
                    }}
                  >
                    <Marker
                      coordinate={{
                        latitude: selectedCoords.lat,
                        longitude: selectedCoords.lng,
                      }}
                      tracksViewChanges={false}
                    >
                      <View style={styles.pinOuterSelected}>
                        <Ionicons
                          name="tennisball"
                          size={14}
                          color={FINOVA.lime}
                        />
                      </View>
                    </Marker>
                  </MapView>
                </View>

                <View style={styles.previewMapBadge}>
                  <Ionicons name="expand-outline" size={12} color="#FFFFFF" />
                  <Text style={styles.previewMapBadgeText}>
                    Tap to adjust on map
                  </Text>
                </View>
              </TouchableOpacity>
            )}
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
                  <Ionicons
                    name="qr-code-outline"
                    size={34}
                    color={FINOVA.textSubtle}
                  />
                )}
              </View>

              <View style={{ flex: 1, gap: 10 }}>
                <Text style={styles.qrHint}>
                  Upload your GCash, Maya, or bank QR so players can pay their
                  share.
                </Text>
                <View style={styles.qrBtnRow}>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={handlePickQr}
                    disabled={submitting}
                  >
                    <Ionicons
                      name="cloud-upload-outline"
                      size={15}
                      color={FINOVA.text}
                    />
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
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color={FINOVA.danger}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </SectionCard>

          {/* Obsidian Pill Submit Button */}
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              (submitting || loadingCourts) && styles.btnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={submitting || loadingCourts}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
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
        initialMode={courtPickerMode}
        courts={courts}
        loading={loadingCourts}
        selectedCourt={selectedCourt}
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
  container: { flex: 1, backgroundColor: FINOVA.canvas },
  centeredScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: FINOVA.canvas,
  },
  scrollContent: {
    paddingTop: TOP_INSET + 4,
    paddingHorizontal: 18,
    paddingBottom: TAB_BAR_OFFSET + 16,
  },
  topHeader: {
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
    marginTop: 3,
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
  textarea: { minHeight: 86, paddingTop: 12 },
  fieldError: {
    marginTop: 5,
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.danger,
  },
  twoCol: { flexDirection: "row", gap: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.card,
  },
  chipSelected: {
    borderColor: FINOVA.obsidian,
    backgroundColor: FINOVA.obsidian,
  },
  chipText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.textSecondary,
  },
  chipTextSelected: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  quickDateRow: { flexDirection: "row", gap: 8, marginBottom: 9 },
  miniChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.border,
    backgroundColor: FINOVA.surfaceMuted,
  },
  miniChipActive: {
    borderColor: FINOVA.obsidian,
    backgroundColor: FINOVA.obsidian,
  },
  miniChipText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: FINOVA.textSecondary,
  },
  miniChipTextActive: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  switchLabel: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
  },
  switchSub: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    marginTop: 2,
  },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: FINOVA.surfaceMuted,
  },
  selectBtnFilled: {
    borderColor: "rgba(95, 152, 72, 0.45)",
    backgroundColor: FINOVA.card,
  },
  selectIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  selectText: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
  },
  selectSub: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    marginTop: 2,
  },
  selectPlaceholder: {
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.textSubtle,
  },
  courtPickerActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  pickMapBtn: {
    flex: 1.2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 11,
    borderRadius: 999,
  },
  pickMapBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
    color: "#FFFFFF",
  },
  pickListBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: FINOVA.surfaceMuted,
    borderWidth: 1,
    borderColor: FINOVA.border,
    paddingVertical: 11,
    borderRadius: 999,
  },
  pickListBtnText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.text,
  },
  previewMapWrap: {
    height: 164,
    borderRadius: 18,
    overflow: "hidden",
    marginTop: 12,
    borderWidth: 1,
    borderColor: FINOVA.border,
    position: "relative",
  },
  previewMapBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(19, 21, 20, 0.84)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  previewMapBadgeText: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 11,
  },
  qrRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  qrBox: {
    width: 92,
    height: 92,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: FINOVA.borderStrong,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  qrImg: { width: "100%", height: "100%" },
  qrHint: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    lineHeight: 18,
  },
  qrBtnRow: { flexDirection: "row", gap: 8 },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.border,
    backgroundColor: FINOVA.surfaceMuted,
  },
  secondaryBtnText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: FINOVA.text,
  },
  removeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: FINOVA.dangerBorder,
    backgroundColor: FINOVA.dangerBg,
  },
  primaryBtn: {
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },

  // Full-Screen Map/List Court Picker Modal
  pickerContainer: { flex: 1, backgroundColor: FINOVA.canvas },
  pickerHeaderWrap: {
    borderBottomWidth: 1,
    borderBottomColor: FINOVA.border,
  },
  pickerHeaderTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  pickerBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: FINOVA.glass,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerTitle: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 18,
    letterSpacing: -0.35,
  },
  pickerSubtitle: {
    fontFamily: FONT.regular,
    color: "rgba(255, 255, 255, 0.82)",
    fontSize: 12,
    marginTop: 1,
  },
  segmentWrap: {
    flexDirection: "row",
    backgroundColor: FINOVA.glass,
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: FINOVA.glassBorder,
  },
  segmentBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  segmentBtnActive: { backgroundColor: FINOVA.obsidian },
  segmentText: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.88)",
  },
  segmentTextActive: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
  },
  pickerSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 11 : 6,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderWidth: 1,
    borderColor: FINOVA.border,
  },
  pickerSearchInput: {
    flex: 1,
    fontFamily: FONT.regular,
    fontSize: 14,
    color: FINOVA.text,
  },
  pickerCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 28,
  },
  mutedText: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
  },
  mapWrap: { flex: 1, position: "relative" },
  pinOuter: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.lime,
    borderWidth: 2.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  pinOuterSelected: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: FINOVA.obsidian,
    borderColor: FINOVA.lime,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  fabStack: {
    position: "absolute",
    top: 14,
    right: 14,
    gap: 9,
  },
  fabBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderWidth: 1,
    borderColor: FINOVA.border,
    alignItems: "center",
    justifyContent: "center",
    ...CARD_SHADOW,
  },
  mapHintPill: {
    position: "absolute",
    bottom: 22,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(19, 21, 20, 0.88)",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  mapEmptyPill: {
    position: "absolute",
    top: 16,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(19, 21, 20, 0.9)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  mapHintText: {
    fontFamily: FONT.medium,
    color: "#FFFFFF",
    fontSize: 12,
  },
  floatingCard: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 20,
    backgroundColor: FINOVA.card,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: FINOVA.border,
    ...FLOAT_SHADOW,
  },
  floatingHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },
  floatingIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  floatingCourtName: {
    fontFamily: FONT.semibold,
    fontSize: 15,
    color: FINOVA.text,
    letterSpacing: -0.25,
  },
  floatingCourtAddr: {
    fontFamily: FONT.regular,
    fontSize: 13,
    color: FINOVA.textMuted,
    marginTop: 3,
    lineHeight: 18,
  },
  floatingActions: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: FINOVA.border,
  },
  useCourtBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 13,
    borderRadius: 999,
  },
  useCourtBtnText: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },
  pickerListContent: { padding: 14, paddingBottom: 32, flexGrow: 1 },
  courtOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: FINOVA.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FINOVA.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
    ...CARD_SHADOW,
  },
  courtOptionSelected: {
    borderColor: "rgba(95, 152, 72, 0.55)",
    backgroundColor: FINOVA.greenSoft,
  },
  courtOptionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: FINOVA.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  courtOptionName: {
    fontFamily: FONT.semibold,
    fontSize: 14,
    color: FINOVA.text,
  },
  courtOptionNameSelected: { color: FINOVA.greenDeep },
  courtOptionAddr: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
    marginTop: 2,
  },
  peekMapBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FINOVA.surfaceMuted,
    borderWidth: 1,
    borderColor: FINOVA.border,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyModalText: {
    fontFamily: FONT.regular,
    textAlign: "center",
    fontSize: 14,
    color: FINOVA.textSubtle,
  },
});
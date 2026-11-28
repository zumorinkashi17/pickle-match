// mobile/src/components/AuthUI.js
import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AmbientWash } from "./AmbientHeader";
import { FINOVA, FONT, CARD_SHADOW, TOP_INSET } from "../theme/finovaTheme";

const OFFICIAL_LOGO = require("../../assets/logo.png");

export const C = {
  bg: FINOVA.canvas,
  card: FINOVA.card,
  border: "#E3E7E3",
  text: FINOVA.text,
  muted: FINOVA.textMuted,
  icon: FINOVA.textSubtle,
  lime: FINOVA.greenPrimary,
  limeHover: FINOVA.limeDeep,
  error: "#EF4444",
  errorText: FINOVA.danger,
  errorBg: FINOVA.dangerBg,
  errorBorder: FINOVA.dangerBorder,
  amber: FINOVA.amber,
  ok: FINOVA.greenDeep,
};

export function AuthShell({ children }) {
  return (
    <View style={st.root}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <AmbientWash height={320} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={st.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={st.card}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export function AuthHeader({ title, subtitle, children }) {
  return (
    <View style={{ alignItems: "center", marginBottom: 22 }}>
      <Image
        source={OFFICIAL_LOGO}
        style={st.logoImg}
        resizeMode="contain"
      />
      {title ? <Text style={st.title}>{title}</Text> : null}
      {subtitle ? <Text style={st.subtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

export function ErrorAlert({ message, onClose }) {
  if (!message) return null;
  return (
    <View style={st.alert}>
      <Ionicons name="alert-circle-outline" size={19} color={C.errorText} />
      <Text style={st.alertText}>{message}</Text>
      <Pressable onPress={onClose} hitSlop={10}>
        <Ionicons name="close" size={19} color={C.errorText} />
      </Pressable>
    </View>
  );
}

export function Field({ label, icon, error, password, ...props }) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  const borderColor = error
    ? C.error
    : focus
      ? FINOVA.obsidian
      : "rgba(18, 21, 19, 0.08)";

  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={st.label}>{label}</Text>
      <View>
        <TextInput
          {...props}
          secureTextEntry={!!password && !show}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          placeholderTextColor={C.icon}
          style={[
            st.input,
            {
              borderColor,
              backgroundColor: focus ? "#FFFFFF" : FINOVA.surfaceMuted,
              paddingRight: password ? 48 : 16,
            },
          ]}
        />
        <View style={st.leftIcon} pointerEvents="none">
          <Ionicons
            name={icon}
            size={18}
            color={focus ? FINOVA.obsidian : C.icon}
          />
        </View>
        {password ? (
          <Pressable
            style={st.eye}
            onPress={() => setShow(!show)}
            hitSlop={10}
          >
            <Ionicons
              name={show ? "eye-off-outline" : "eye-outline"}
              size={19}
              color={C.icon}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={st.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function PrimaryButton({
  title,
  loadingTitle,
  loading,
  disabled,
  onPress,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [
        st.btn,
        disabled && !loading && { backgroundColor: "#CFD5D0" },
        pressed && !disabled && { opacity: 0.9, transform: [{ scale: 0.99 }] },
        loading && { opacity: 0.78 },
      ]}
    >
      {loading ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ActivityIndicator color="#FFFFFF" size="small" />
          <Text style={st.btnText}>{loadingTitle}</Text>
        </View>
      ) : (
        <Text style={st.btnText}>{title}</Text>
      )}
    </Pressable>
  );
}

export function FooterLink({ text, linkText, onPress }) {
  return (
    <View style={{ alignItems: "center", marginTop: 22 }}>
      <Text style={st.footerText}>
        {text ? `${text} ` : ""}
        <Text style={st.footerLink} onPress={onPress}>
          {linkText}
        </Text>
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FINOVA.canvas,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingTop: TOP_INSET + 12,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: FINOVA.card,
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: FINOVA.border,
    ...CARD_SHADOW,
  },
  logoImg: {
    width: 138,
    height: 98,
    marginBottom: 8,
  },
  title: {
    fontFamily: FONT.semibold,
    fontSize: 21,
    color: FINOVA.text,
    letterSpacing: -0.45,
  },
  subtitle: {
    fontFamily: FONT.regular,
    color: FINOVA.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
    textAlign: "center",
  },
  alert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FINOVA.dangerBg,
    borderWidth: 1,
    borderColor: FINOVA.dangerBorder,
    padding: 13,
    borderRadius: 14,
    marginBottom: 18,
  },
  alertText: {
    flex: 1,
    fontFamily: FONT.medium,
    color: FINOVA.danger,
    fontSize: 13,
  },
  label: {
    fontFamily: FONT.medium,
    color: FINOVA.textSecondary,
    marginBottom: 7,
    fontSize: 13,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderRadius: 16,
    fontFamily: FONT.regular,
    color: FINOVA.text,
    fontSize: 15,
    paddingLeft: 44,
  },
  leftIcon: {
    position: "absolute",
    left: 15,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  eye: {
    position: "absolute",
    right: 15,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  fieldError: {
    fontFamily: FONT.medium,
    color: C.error,
    fontSize: 12,
    marginTop: 5,
  },
  btn: {
    backgroundColor: FINOVA.obsidian,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  btnText: {
    fontFamily: FONT.semibold,
    color: "#FFFFFF",
    fontSize: 15,
    letterSpacing: -0.2,
  },
  footerText: {
    fontFamily: FONT.regular,
    color: FINOVA.textMuted,
    fontSize: 14,
  },
  footerLink: {
    fontFamily: FONT.semibold,
    color: FINOVA.greenDeep,
  },
});
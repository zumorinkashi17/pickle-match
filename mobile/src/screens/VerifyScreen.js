// mobile/src/screens/VerifyScreen.js
import React, { useRef, useState } from "react";
import { View, Text, TextInput, Alert, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import {
  AuthShell,
  AuthHeader,
  ErrorAlert,
  PrimaryButton,
  FooterLink,
} from "../components/AuthUI";
import { FINOVA, FONT } from "../theme/finovaTheme";

export default function VerifyScreen({ route, navigation }) {
  const { email } = route.params;
  const { verify, resendCode } = useAuth();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const refs = useRef([]);

  const code = digits.join("");

  const onChange = (i, text) => {
    const clean = text.replace(/\D/g, "");
    if (clean.length >= 6) {
      setDigits(clean.slice(0, 6).split(""));
      refs.current[5]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean.slice(-1);
    setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
  };

  const onKeyPress = (i, e) => {
    if (e.nativeEvent.key === "Backspace" && !digits[i] && i > 0) {
      const next = [...digits];
      next[i - 1] = "";
      setDigits(next);
      refs.current[i - 1]?.focus();
    }
  };

  const onVerify = async () => {
    if (code.length !== 6) return setError("Please enter the 6-digit code");
    setError("");
    setLoading(true);
    try {
      await verify(email, code);
      Alert.alert("Verified!", "Email verified successfully. Please log in.");
      navigation.navigate("Login");
    } catch (err) {
      setError(err.message || "Invalid code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    setResending(true);
    try {
      await resendCode(email);
      setError("");
      Alert.alert("Sent", "Gipadala na ang bag-ong code.");
    } catch (err) {
      setError(err.message || "Failed to resend code");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell>
      <AuthHeader
        title="Verify your email"
        subtitle={`We sent a 6-digit code to ${email}`}
      >
        <View style={styles.spamPill}>
          <Text style={styles.spamText}>
            Didn't receive it? Check your spam folder.
          </Text>
        </View>
      </AuthHeader>

      <ErrorAlert message={error} onClose={() => setError("")} />

      <Text style={styles.label}>Verification Code</Text>
      <View style={styles.otpRow}>
        {digits.map((d, i) => (
          <TextInput
            key={i}
            ref={(el) => (refs.current[i] = el)}
            value={d}
            onChangeText={(t) => onChange(i, t)}
            onKeyPress={(e) => onKeyPress(i, e)}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            selectTextOnFocus
            style={[
              styles.otpBox,
              d && styles.otpBoxFilled,
              error && styles.otpBoxError,
            ]}
          />
        ))}
      </View>

      <PrimaryButton
        title="Verify Email"
        loadingTitle="Verifying..."
        loading={loading}
        disabled={code.length !== 6}
        onPress={onVerify}
      />

      <FooterLink
        text="Didn't receive the code?"
        linkText={resending ? "Sending..." : "Resend code"}
        onPress={resending ? undefined : onResend}
      />
      <FooterLink
        text=""
        linkText="Back to registration"
        onPress={() => navigation.goBack()}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  spamPill: {
    marginTop: 12,
    backgroundColor: FINOVA.amberBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  spamText: {
    fontFamily: FONT.medium,
    color: FINOVA.amber,
    fontSize: 12,
    textAlign: "center",
  },
  label: {
    fontFamily: FONT.medium,
    color: FINOVA.textSecondary,
    marginBottom: 10,
    fontSize: 13,
  },
  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 7,
    marginBottom: 24,
  },
  otpBox: {
    flex: 1,
    height: 54,
    textAlign: "center",
    fontFamily: FONT.semibold,
    fontSize: 20,
    fontVariant: ["tabular-nums"],
    borderWidth: 1.5,
    borderRadius: 14,
    color: FINOVA.text,
    backgroundColor: FINOVA.surfaceMuted,
    borderColor: FINOVA.borderStrong,
  },
  otpBoxFilled: {
    backgroundColor: "#FFFFFF",
    borderColor: FINOVA.obsidian,
  },
  otpBoxError: {
    borderColor: FINOVA.danger,
  },
});
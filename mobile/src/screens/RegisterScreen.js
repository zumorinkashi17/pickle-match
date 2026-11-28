// mobile/src/screens/RegisterScreen.js
import React, { useState } from "react";
import { View, Text, Alert, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import {
  AuthShell,
  AuthHeader,
  ErrorAlert,
  Field,
  PrimaryButton,
  FooterLink,
} from "../components/AuthUI";
import { FINOVA, FONT } from "../theme/finovaTheme";

const requirements = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { label: "One number", test: (p) => /\d/.test(p) },
  { label: "One special character", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim()))
      e.email = "Invalid email address";

    if (!password) e.password = "Password is required";
    else if (password.length < 8)
      e.password = "Password must be at least 8 characters";
    else if (!requirements.every((r) => r.test(password)))
      e.password =
        "Must contain uppercase, lowercase, number, and special character";

    if (!confirm) e.confirm = "Please confirm your password";
    else if (confirm !== password) e.confirm = "Passwords do not match";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    setError("");
    setLoading(true);
    try {
      const res = await register({
        email: email.trim(),
        password,
        confirm_password: confirm,
      });
      if (res.requiresVerification) {
        navigation.navigate("Verify", { email: email.trim() });
      } else {
        Alert.alert("Success", "Account created. Please log in.");
        navigation.navigate("Login");
      }
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <AuthHeader
        title="Create account"
        subtitle="Join open pickleball games around your city."
      />
      <ErrorAlert message={error} onClose={() => setError("")} />

      <Field
        label="Email"
        icon="mail-outline"
        placeholder="picklematch@gmail.com"
        autoCapitalize="none"
        keyboardType="email-address"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        error={errors.email}
      />

      <View style={{ marginBottom: 18 }}>
        <View style={{ marginBottom: -8 }}>
          <Field
            label="Password"
            icon="lock-closed-outline"
            placeholder="••••••••"
            password
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />
        </View>

        <View style={styles.reqCard}>
          <Text style={styles.reqTitle}>PASSWORD REQUIREMENTS</Text>
          {requirements.map((r) => {
            const ok = r.test(password);
            return (
              <View key={r.label} style={styles.reqRow}>
                <View style={[styles.reqDot, ok && styles.reqDotMet]}>
                  {ok && <Ionicons name="checkmark" size={10} color="#FFFFFF" />}
                </View>
                <Text style={[styles.reqText, ok && styles.reqTextMet]}>
                  {r.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <Field
        label="Confirm Password"
        icon="lock-closed-outline"
        placeholder="••••••••"
        password
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
      />

      <PrimaryButton
        title="Create Account"
        loadingTitle="Creating account..."
        loading={loading}
        onPress={onSubmit}
      />
      <FooterLink
        text="Already have an account?"
        linkText="Log in"
        onPress={() => navigation.navigate("Login")}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  reqCard: {
    padding: 13,
    backgroundColor: FINOVA.surfaceMuted,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: FINOVA.border,
    gap: 6,
  },
  reqTitle: {
    fontFamily: FONT.semibold,
    fontSize: 10,
    color: FINOVA.textSubtle,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  reqRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reqDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FINOVA.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  reqDotMet: {
    borderColor: FINOVA.greenPrimary,
    backgroundColor: FINOVA.greenPrimary,
  },
  reqText: {
    fontFamily: FONT.regular,
    fontSize: 12,
    color: FINOVA.textMuted,
  },
  reqTextMet: {
    fontFamily: FONT.medium,
    color: FINOVA.greenDeep,
  },
});
import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet,
  KeyboardAvoidingView, ScrollView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const C = {
  bg: '#f8fafc', card: '#ffffff', border: '#e2e8f0', text: '#0f172a',
  muted: '#64748b', icon: '#94a3b8', lime: '#84cc16', limeHover: '#65a30d',
  error: '#ef4444', errorText: '#dc2626', errorBg: '#fef2f2', errorBorder: '#fecaca',
  amber: '#f59e0b', ok: '#166534',
};

export function AuthShell({ children }) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled">
        <View style={st.card}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function AuthHeader({ title, subtitle, children }) {
  return (
    <View style={{ alignItems: 'center', marginBottom: 28 }}>
      <Text style={st.brand}>PickleMatch</Text>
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
      <Ionicons name="alert-circle-outline" size={20} color={C.errorText} />
      <Text style={st.alertText}>{message}</Text>
      <Pressable onPress={onClose} hitSlop={10}>
        <Ionicons name="close" size={20} color={C.errorText} />
      </Pressable>
    </View>
  );
}

export function Field({ label, icon, error, password, ...props }) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  const borderColor = error ? C.error : focus ? C.lime : C.border;

  return (
    <View style={{ marginBottom: 20 }}>
      <Text style={st.label}>{label}</Text>
      <View>
        <TextInput
          {...props}
          secureTextEntry={!!password && !show}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          placeholderTextColor={C.icon}
          style={[st.input, { borderColor, paddingRight: password ? 48 : 16 }]}
        />
        <View style={st.leftIcon} pointerEvents="none">
          <Ionicons name={icon} size={20} color={C.icon} />
        </View>
        {password ? (
          <Pressable style={st.eye} onPress={() => setShow(!show)} hitSlop={10}>
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={C.icon} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={st.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function PrimaryButton({ title, loadingTitle, loading, disabled, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [
        st.btn,
        disabled && !loading && { backgroundColor: '#cbd5e1' },
        pressed && !disabled && { backgroundColor: C.limeHover },
        loading && { opacity: 0.7 },
      ]}
    >
      {loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator color={C.text} />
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
    <View style={{ alignItems: 'center', marginTop: 24 }}>
      <Text style={{ color: C.muted, fontSize: 14 }}>
        {text}{' '}
        <Text style={{ color: C.lime, fontWeight: '600' }} onPress={onPress}>{linkText}</Text>
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  card: {
    backgroundColor: C.card, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: C.border,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 20, shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  brand: { fontSize: 28, fontWeight: '700', color: C.text },
  title: { fontSize: 22, fontWeight: '600', color: C.text, marginTop: 16 },
  subtitle: { color: C.muted, fontSize: 15, marginTop: 8, textAlign: 'center' },
  alert: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.errorBg,
    borderWidth: 1, borderColor: C.errorBorder, padding: 14, borderRadius: 12, marginBottom: 20,
  },
  alertText: { flex: 1, color: C.errorText, fontSize: 14 },
  label: { fontWeight: '500', color: C.text, marginBottom: 8, fontSize: 14 },
  input: {
    height: 50, borderWidth: 1.5, borderRadius: 12, backgroundColor: '#fff',
    color: C.text, fontSize: 16, paddingLeft: 48,
  },
  leftIcon: { position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' },
  eye: { position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' },
  fieldError: { color: C.error, fontSize: 13, marginTop: 6 },
  btn: {
    backgroundColor: C.lime, paddingVertical: 16, paddingHorizontal: 24,
    borderRadius: 12, alignItems: 'center', justifyContent: 'center',
  },
  btnText: { color: C.text, fontWeight: '600', fontSize: 16 },
});
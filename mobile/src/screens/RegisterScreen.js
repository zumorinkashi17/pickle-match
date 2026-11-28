import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  AuthShell, AuthHeader, ErrorAlert, Field, PrimaryButton, FooterLink, C,
} from '../components/AuthUI';

const requirements = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'One number', test: (p) => /\d/.test(p) },
  { label: 'One special character', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())) e.email = 'Invalid email address';

    if (!password) e.password = 'Password is required';
    else if (password.length < 8) e.password = 'Password must be at least 8 characters';
    else if (!requirements.every((r) => r.test(password)))
      e.password = 'Must contain uppercase, lowercase, number, and special character';

    if (!confirm) e.confirm = 'Please confirm your password';
    else if (confirm !== password) e.confirm = 'Passwords do not match';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    setError('');
    setLoading(true);
    try {
      const res = await register({
        email: email.trim(),
        password,
        confirm_password: confirm,
      });
      if (res.requiresVerification) {
        navigation.navigate('Verify', { email: email.trim() });
      } else {
        Alert.alert('Success', 'Account created. Please log in.');
        navigation.navigate('Login');
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <AuthHeader subtitle="Create your account to start finding games" />
      <ErrorAlert message={error} onClose={() => setError('')} />

      <Field label="Email" icon="mail-outline" placeholder="picklematch@gmail.com"
        autoCapitalize="none" keyboardType="email-address" autoCorrect={false}
        value={email} onChangeText={setEmail} error={errors.email} />

      <View style={{ marginBottom: 20 }}>
        <View style={{ marginBottom: -12 }}>
          <Field label="Password" icon="lock-closed-outline" placeholder="••••••••" password
            value={password} onChangeText={setPassword} error={errors.password} />
        </View>
        <View style={{ padding: 12, backgroundColor: C.bg, borderRadius: 8, borderWidth: 1, borderColor: C.border }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
            Password must contain:
          </Text>
          {requirements.map((r) => {
            const ok = r.test(password);
            return (
              <Text key={r.label} style={{ fontSize: 12, color: ok ? C.ok : C.icon, marginBottom: 2 }}>
                {ok ? '✓' : '○'}  {r.label}
              </Text>
            );
          })}
        </View>
      </View>

      <Field label="Confirm Password" icon="lock-closed-outline" placeholder="••••••••" password
        value={confirm} onChangeText={setConfirm} error={errors.confirm} />

      <PrimaryButton title="Create Account" loadingTitle="Creating account..."
        loading={loading} onPress={onSubmit} />
      <FooterLink text="Already have an account?" linkText="Login"
        onPress={() => navigation.navigate('Login')} />
    </AuthShell>
  );
}
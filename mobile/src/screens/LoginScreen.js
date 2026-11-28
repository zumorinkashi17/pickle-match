import React, { useState } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  AuthShell, AuthHeader, ErrorAlert, Field, PrimaryButton, FooterLink, C,
} from '../components/AuthUI';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const e = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())) e.email = 'Invalid email address';
    if (!password) e.password = 'Password is required';
    setErrors(e);
    if (Object.keys(e).length) return;

    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <AuthHeader subtitle="Welcome back! Please login to your account." />
      <ErrorAlert message={error} onClose={() => setError('')} />

      <Field label="Email" icon="mail-outline" placeholder="picklematch@gmail.com"
        autoCapitalize="none" keyboardType="email-address" autoCorrect={false}
        value={email} onChangeText={setEmail} error={errors.email} />

      <Field label="Password" icon="lock-closed-outline" placeholder="••••••••" password
        value={password} onChangeText={setPassword} error={errors.password} />

      <View style={{ alignItems: 'flex-end', marginBottom: 20, marginTop: -8 }}>
        <Pressable onPress={() => Alert.alert('Soon', 'Forgot password screen: sunod nga buhaton.')}>
          <Text style={{ color: C.lime, fontWeight: '500', fontSize: 14 }}>Forgot password?</Text>
        </Pressable>
      </View>

      <PrimaryButton title="Login" loadingTitle="Logging in..." loading={loading} onPress={onSubmit} />
      <FooterLink text="Don't have an account?" linkText="Sign up"
        onPress={() => navigation.navigate('Register')} />
    </AuthShell>
  );
}
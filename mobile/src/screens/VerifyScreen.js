import React, { useRef, useState } from 'react';
import { View, Text, TextInput, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  AuthShell, AuthHeader, ErrorAlert, PrimaryButton, FooterLink, C,
} from '../components/AuthUI';

export default function VerifyScreen({ route, navigation }) {
  const { email } = route.params;
  const { verify, resendCode } = useAuth();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const refs = useRef([]);

  const code = digits.join('');

  const onChange = (i, text) => {
    const clean = text.replace(/\D/g, '');
    if (clean.length >= 6) {               // paste sa tibuok code
      setDigits(clean.slice(0, 6).split(''));
      refs.current[5]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean.slice(-1);
    setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
  };

  const onKeyPress = (i, e) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[i] && i > 0) {
      const next = [...digits];
      next[i - 1] = '';
      setDigits(next);
      refs.current[i - 1]?.focus();
    }
  };

  const onVerify = async () => {
    if (code.length !== 6) return setError('Please enter the 6-digit code');
    setError('');
    setLoading(true);
    try {
      await verify(email, code);
      Alert.alert('Verified!', 'Email verified successfully. Please log in.');
      navigation.navigate('Login');
    } catch (err) {
      setError(err.message || 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    setResending(true);
    try {
      await resendCode(email);
      setError('');
      Alert.alert('Sent', 'Gipadala na ang bag-ong code.');
    } catch (err) {
      setError(err.message || 'Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell>
      <AuthHeader title="Verify your email" subtitle={`We sent a 6-digit code to ${email}`}>
        <Text style={{ color: C.amber, fontSize: 14, marginTop: 12 }}>
          Didn't receive it? Check your spam folder.
        </Text>
      </AuthHeader>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <Text style={{ fontWeight: '500', color: C.text, marginBottom: 8, fontSize: 14 }}>
        Verification Code
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 24 }}>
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
            style={{
              width: 46, height: 56, textAlign: 'center', fontSize: 22, fontWeight: '600',
              borderWidth: 2, borderRadius: 12, color: C.text, backgroundColor: '#fff',
              borderColor: error ? C.error : d ? C.lime : C.border,
            }}
          />
        ))}
      </View>

      <PrimaryButton title="Verify" loadingTitle="Verifying..." loading={loading}
        disabled={code.length !== 6} onPress={onVerify} />

      <FooterLink text="Didn't receive the code?" linkText={resending ? 'Sending...' : 'Resend code'}
        onPress={resending ? undefined : onResend} />
      <FooterLink text="" linkText="Back to registration" onPress={() => navigation.goBack()} />
    </AuthShell>
  );
}
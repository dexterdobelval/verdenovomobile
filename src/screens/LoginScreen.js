import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen({ navigation }) {
  const { signIn, signInAsGuest } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const canSubmit = useMemo(() => email.trim().length > 0 && password.trim().length > 0, [email, password]);

  const handleLogin = () => {
    signIn({ name: email.split('@')[0] || 'Usuário', mode: 'user' });
  };

  const handleGuest = () => {
    signInAsGuest();
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.formCard}>
          <View style={styles.brandRow}>
            <Text style={styles.title}>VerDeNovo</Text>
            <Text style={styles.subtitle}>Descarte certo. Planeta melhor.</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>E-mail</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={18} color={colors.textLight} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="voce@exemplo.com"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Senha</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textLight} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                secureTextEntry
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, !canSubmit && styles.primaryButtonDisabled]}
            onPress={handleLogin}
            activeOpacity={0.85}
            disabled={!canSubmit}
          >
            <Text style={styles.primaryButtonText}>Entrar</Text>
          </TouchableOpacity>

          <View style={styles.separatorRow}>
            <View style={styles.separatorLine} />
            <Text style={styles.separatorText}>ou</Text>
            <View style={styles.separatorLine} />
          </View>

          <TouchableOpacity style={styles.guestButton} onPress={handleGuest} activeOpacity={0.85}>
            <Ionicons name="person-outline" size={18} color={colors.primaryDark} />
            <Text style={styles.guestButtonText}>Entrar como convidado</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 20,
    overflow: 'hidden',
  },
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 28,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  brandRow: {
    marginBottom: 14,
  },
  title: { fontSize: 22, fontWeight: '900', color: colors.white, letterSpacing: -0.2, lineHeight: 26 },
  subtitle: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  field: { marginBottom: 12 },
  label: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.78)', marginBottom: 7, textTransform: 'uppercase', letterSpacing: 0.8 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 48,
  },
  input: { flex: 1, fontSize: 14, color: colors.text },
  primaryButton: {
    marginTop: 6,
    backgroundColor: colors.white,
    borderRadius: 16,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  primaryButtonDisabled: { opacity: 0.55 },
  primaryButtonText: { color: colors.primaryDark, fontSize: 15, fontWeight: '800' },
  separatorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 12 },
  separatorLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.24)' },
  separatorText: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '700' },
  guestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 16,
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  guestButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' },
});

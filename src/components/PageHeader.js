import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

export default function PageHeader({ navigation, title, subtitle, action, eyebrow }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: Math.max(14, insets.top + 8) }]}>
      <View style={styles.topRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Abrir menu"
          style={styles.iconButton}
          onPress={() => navigation.openDrawer()}
        >
          <Ionicons name="menu" size={23} color={colors.white} />
        </TouchableOpacity>
        <View style={styles.brand}>
          <View style={styles.brandMark}>
            <Ionicons name="leaf" size={16} color={colors.white} />
          </View>
          <Text style={styles.brandName}>VerDeNovo</Text>
        </View>
        {action ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={styles.iconButton}
            onPress={action.onPress}
            disabled={action.disabled}
          >
            <Ionicons name={action.icon} size={21} color={colors.white} />
          </TouchableOpacity>
        ) : <View style={styles.actionPlaceholder} />}
      </View>
      <View style={styles.heading}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 20,
    paddingBottom: 23,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  actionPlaceholder: { width: 42, height: 42 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  brandName: { color: colors.white, fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },
  heading: { marginTop: 22 },
  eyebrow: {
    marginBottom: 5,
    color: '#BBF7D0',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: { color: colors.white, fontSize: 25, fontWeight: '800', lineHeight: 31 },
  subtitle: { color: 'rgba(255,255,255,0.76)', fontSize: 13, lineHeight: 19, marginTop: 5 },
});

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Share } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { useAuth } from '../context/AuthContext';

const items = [
  { name: 'Início', icon: 'home-outline', iconActive: 'home' },
  { name: 'Mapa', icon: 'location-outline', iconActive: 'location' },
  { name: 'Dicas', icon: 'leaf-outline', iconActive: 'leaf' },
  { name: 'Sobre', icon: 'information-circle-outline', iconActive: 'information-circle' },
];

export default function DrawerMenu(props) {
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  const current = props.state.routeNames[props.state.index];
  const authLabel = session ? `Sair de ${session.name}` : 'Entrar no app';

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: 0,
          paddingBottom: insets.bottom,
          paddingStart: insets.left,
          paddingEnd: insets.right,
        },
      ]}
    >
      <View style={[styles.header, { paddingTop: Math.max(28, insets.top + 18) }]}>
        <View style={styles.logoCircle}>
          <Ionicons name="leaf" size={27} color={colors.white} />
        </View>
        <Text style={styles.appName}>VerDeNovo</Text>
        <Text style={styles.appSub}>Reciclagem & Consciência</Text>
        {session && (
          <View style={styles.sessionBadge}>
            <Ionicons
              name={session.mode === 'guest' ? 'person-outline' : 'shield-checkmark-outline'}
              size={14}
              color={colors.white}
            />
            <Text style={styles.sessionText} numberOfLines={1}>{session.name}</Text>
          </View>
        )}
      </View>

      <View style={styles.menu}>
        <Text style={styles.menuLabel}>NAVEGAÇÃO</Text>
        {items.map((item) => {
          const active = current === item.name;
          return (
            <TouchableOpacity
              key={item.name}
              style={[styles.item, active && styles.itemActive]}
              onPress={() => props.navigation.navigate(item.name)}
              activeOpacity={0.75}
            >
              <View style={[styles.itemIconWrap, active && styles.itemIconWrapActive]}>
                <Ionicons
                  name={active ? item.iconActive : item.icon}
                  size={20}
                  color={active ? colors.primaryDark : colors.textLight}
                />
              </View>
              <Text style={[styles.itemText, active && styles.itemTextActive]}>{item.name}</Text>
              {active && <Ionicons name="chevron-forward" size={17} color={colors.primary} />}
            </TouchableOpacity>
          );
        })}

        <View style={styles.actionsGroup}>
          <TouchableOpacity
            style={styles.authBtn}
            activeOpacity={0.75}
            onPress={() => {
              signOut();
              props.navigation.closeDrawer();
            }}
          >
            <View style={styles.authIconWrap}>
              <Ionicons name="log-out-outline" size={20} color={colors.primaryDark} />
            </View>
            <Text style={styles.authText}>{authLabel}</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.shareBtn}
            activeOpacity={0.75}
            onPress={() =>
              Share.share({
                message:
                  'Conheça o VerDeNovo! 🌱 Encontre pontos de coleta perto de você e aprenda a descartar o lixo do jeito certo. Baixe agora e ajude o planeta!',
                title: 'VerDeNovo – Reciclagem & Consciência',
              })
            }
          >
            <View style={styles.shareIconWrap}>
              <Ionicons name="share-social-outline" size={20} color={colors.primary} />
            </View>
            <Text style={styles.shareText}>Compartilhar o app</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footerBox}>
        <Ionicons name="earth-outline" size={15} color={colors.textMuted} />
        <Text style={styles.footer}>Juntos por um planeta mais limpo</Text>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: colors.background, paddingBottom: 18 },

  header: {
    paddingBottom: 28,
    paddingHorizontal: 24,
    backgroundColor: colors.primaryDark,
    borderBottomRightRadius: 0,
    alignItems: 'flex-start',
    overflow: 'hidden',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.16,
    shadowRadius: 11,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  logoCircle: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  appName: { fontSize: 22, fontWeight: '900', color: colors.white, letterSpacing: 0.3 },
  appSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 3 },
  sessionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  sessionText: { color: colors.white, fontSize: 12, fontWeight: '700' },

  menu: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
  },
  actionsGroup: {
    marginTop: 14,
  },
  menuLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1.4,
    paddingHorizontal: 6,
    marginBottom: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'transparent',
    marginBottom: 4,
  },
  itemActive: {
    backgroundColor: '#DCFCE7',
  },
  itemIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIconWrapActive: { backgroundColor: colors.white },
  itemText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.textLight },
  itemTextActive: { color: colors.primaryDark, fontWeight: '800' },

  authBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  authIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.primaryDark },

  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12, marginHorizontal: 4 },

  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  shareIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.primaryDark },

  footerBox: {
    marginTop: 8,
    marginHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footer: { fontSize: 12, color: colors.textLight },
});

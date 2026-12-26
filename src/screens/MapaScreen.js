import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Linking, Animated, ActivityIndicator, ScrollView, Platform,
} from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { usePontos } from '../context/PontosContext';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import { MATERIAIS_ACEITOS } from '../utils/materiais';
import MapaCanvas from './MapaCanvas';

const tipoConfig = {
  'Geral':             { color: colors.primary,  icon: 'leaf-outline',             pinColor: colors.primary  },
  'Papel e Plástico':  { color: '#F0A500',        icon: 'newspaper-outline',        pinColor: '#F0A500'       },
  'Eletrônicos':       { color: colors.accent,    icon: 'hardware-chip-outline',    pinColor: colors.accent   },
  'Pilhas e Baterias': { color: colors.danger,    icon: 'battery-charging-outline', pinColor: colors.danger   },
  'Medicamentos':      { color: '#9B59B6',        icon: 'medkit-outline',           pinColor: '#9B59B6'       },
};

const REGIAO_INICIAL = {
  latitude: -23.5260,
  longitude: -46.9050,
  latitudeDelta: 0.14,
  longitudeDelta: 0.14,
};

export default function MapaScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { pontos: todosPontos, loading: carregandoPontos, erro: erroPontos, recarregar } = usePontos();
  const pontos = todosPontos.filter(p => p.temCoordenadas);
  const [userLocation, setUserLocation]   = useState(null);
  const [selected, setSelected]           = useState(null);
  const [materiaisSelecionados, setMateriaisSelecionados] = useState([]);
  const [loadingLoc, setLoadingLoc]       = useState(true);
  const [regeocodificando, setRegeocodificando] = useState(false);
  const [mensagemLocalizacao, setMensagemLocalizacao] = useState('');
  const mapRef                            = useRef(null);
  const cardAnim                          = useRef(new Animated.Value(0)).current;
  const isAdmin = String(session?.usuario?.nivelAcesso || '').toUpperCase() === 'ADMIN';

  useEffect(() => {
    (async () => {
      try {
        if (Platform.OS === 'web') {
          if (globalThis.navigator?.geolocation) {
            globalThis.navigator.geolocation.getCurrentPosition(
              ({ coords }) => setUserLocation(coords),
              () => {},
              { enableHighAccuracy: false, timeout: 10000 }
            );
          }
        } else {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            setUserLocation(loc.coords);
          }
        }
      } catch (e) {
        // A tela do mapa continua utilizável sem permissão/localização.
      } finally {
        setLoadingLoc(false);
      }
    })();
  }, []);

  // Ao entrar no mapa, qualquer usuário autenticado pode pedir ao backend
  // que processe somente endereços pendentes; o job agendado também funciona
  // sem abrir o app. A lista é recarregada ao concluir o processamento.
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      let timer = null;
      const esperar = (ms) => new Promise((resolve) => {
        timer = setTimeout(resolve, ms);
      });

      const sincronizarMapa = async () => {
        if (apiService.isAuthenticated()) {
          try {
            const resposta = await apiService.processarGeocodificacoesPendentes();
            let status = resposta?.status;
            while (ativo && status?.emAndamento) {
              await esperar(1000);
              if (!ativo) break;
              status = await apiService.statusGeocodificacaoPendente();
            }
          } catch (e) {
            // O processamento agendado no backend continua mesmo se este pedido falhar.
          }
        }
        if (ativo) await recarregar();
      };

      sincronizarMapa();
      return () => {
        ativo = false;
        if (timer) clearTimeout(timer);
      };
    }, [recarregar])
  );

  const pontosFiltrados = materiaisSelecionados.length === 0
    ? pontos
    : pontos.filter((ponto) => materiaisSelecionados.every((id) => ponto.materiaisIds?.includes(id)));

  const alternarMaterial = (id) => {
    fecharCard();
    setMateriaisSelecionados((atuais) => (
      atuais.includes(id) ? atuais.filter((materialId) => materialId !== id) : [...atuais, id]
    ));
  };

  const selecionarPonto = (ponto) => {
    setSelected(ponto);
    setMensagemLocalizacao('');
    mapRef.current?.animateToRegion({
      latitude: ponto.lat - 0.003,
      longitude: ponto.lng,
      latitudeDelta: 0.03,
      longitudeDelta: 0.03,
    }, 400);
    Animated.spring(cardAnim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
  };

  const fecharCard = () => {
    Animated.timing(cardAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setSelected(null));
  };

  const abrirMaps = (item) => {
    const destino = item.enderecoCompleto || item.endereco || `${item.lat},${item.lng}`;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}&travelmode=driving`;
    Linking.openURL(url).catch(() => setMensagemLocalizacao('Não foi possível abrir o aplicativo de mapas.'));
  };

  const corrigirLocalizacao = async () => {
    if (!selected || regeocodificando) return;
    setRegeocodificando(true);
    setMensagemLocalizacao('');
    try {
      const atualizado = await apiService.regeocodificarPonto(selected.id);
      await recarregar();
      const latitude = Number(atualizado.latitude);
      const longitude = Number(atualizado.longitude);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        const pontoAtualizado = { ...selected, lat: latitude, lng: longitude, temCoordenadas: true };
        setSelected(pontoAtualizado);
        mapRef.current?.animateToRegion({ latitude: latitude - 0.003, longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 500);
        setMensagemLocalizacao('Localização recalculada pelo endereço cadastrado.');
      }
    } catch (erro) {
      setMensagemLocalizacao(erro.message || 'Não foi possível recalcular a localização.');
    } finally {
      setRegeocodificando(false);
    }
  };

  const irParaMinhaLocalizacao = () => {
    if (!userLocation) return;
    mapRef.current?.animateToRegion({
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    }, 500);
  };

  return (
    <View style={styles.container}>

      {/* Header clay */}
      <View style={[styles.header, { paddingTop: Math.max(14, insets.top + 8) }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.openDrawer()}>
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>
          <View style={styles.logoWrap}>
            <View style={styles.logoMark}><Ionicons name="leaf" size={15} color={colors.white} /></View>
            <Text style={styles.logoText}>VerDeNovo</Text>
          </View>
          <TouchableOpacity style={styles.menuBtn} onPress={recarregar} disabled={carregandoPontos}>
            <Ionicons name="refresh" size={22} color={colors.white} />
          </TouchableOpacity>
        </View>

        <Text style={styles.mapTitle}>Pontos de coleta</Text>
        <Text style={styles.mapSubtitle}>Encontre o local certo para cada material</Text>
        <View style={styles.filterHeading}>
          <Text style={styles.filterLabel}>Filtrar materiais</Text>
          {materiaisSelecionados.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setMateriaisSelecionados([])}
              accessibilityRole="button"
              accessibilityLabel="Limpar filtros de materiais"
            >
              <Ionicons name="close" size={14} color={colors.white} />
              <Text style={styles.clearFilters}>Limpar</Text>
            </TouchableOpacity>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
          {MATERIAIS_ACEITOS.map((material) => {
            const ativo = materiaisSelecionados.includes(material.id);
            return (
              <TouchableOpacity
                key={material.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: ativo }}
                onPress={() => alternarMaterial(material.id)}
                activeOpacity={0.82}
                style={[
                  styles.filterChip,
                  {
                    borderColor: ativo ? material.active : material.border,
                    backgroundColor: ativo ? material.active : material.pastel,
                    shadowColor: material.active,
                  },
                  ativo && styles.filterChipActive,
                ]}
              >
                <Ionicons name={material.icon} size={15} color={ativo ? '#FFFFFF' : material.text} />
                <Text style={[styles.filterChipText, { color: ativo ? '#FFFFFF' : material.text }]}>{material.label}</Text>
                {ativo && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Mapa */}
      <View style={styles.mapContainer}>
        {loadingLoc || carregandoPontos ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Carregando mapa...</Text>
          </View>
        ) : erroPontos ? (
          <View style={styles.loading}>
            <Ionicons name="cloud-offline-outline" size={36} color={colors.textLight} />
            <Text style={styles.loadingText}>{erroPontos}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={recarregar}>
              <Text style={styles.retryBtnText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <MapaCanvas
            mapRef={mapRef}
            style={styles.map}
            initialRegion={REGIAO_INICIAL}
            points={pontosFiltrados}
            userLocation={userLocation}
            onSelectPoint={selecionarPonto}
          />
        )}

        {/* Botão minha localização clay */}
        {userLocation && !selected && (
          <TouchableOpacity style={[styles.myLocBtn, { bottom: Math.max(20, insets.bottom + 16) }]} onPress={irParaMinhaLocalizacao}>
            <Ionicons name="locate" size={26} color={colors.primary} />
          </TouchableOpacity>
        )}

        {/* Badge contagem clay */}
        <View style={styles.badge}>
          <Ionicons name="location" size={12} color={colors.primary} />
          <Text style={styles.badgeText}>{pontosFiltrados.length} pontos</Text>
        </View>
      </View>

      {/* Card do ponto selecionado clay */}
      {selected && (
        <Animated.View style={[styles.card, { bottom: insets.bottom,
          transform: [{ translateY: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [200, 0] }) }],
          opacity: cardAnim,
        }]}>
          {(() => {
            const cfg = tipoConfig[selected.tipo] || tipoConfig.Geral;
            return (
              <>
                <View style={styles.cardHandle} />
                <View style={styles.cardHeader}>
                  <View style={[styles.cardIconWrap, { backgroundColor: cfg.color + '25' }]}>
                    <Ionicons name={cfg.icon} size={22} color={cfg.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardNome} numberOfLines={2}>{selected.nome}</Text>
                    <View style={[styles.tipoBadge, { backgroundColor: cfg.color + '20' }]}>
                      <Text style={[styles.tipoText, { color: cfg.color }]}>{selected.tipo}</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={fecharCard} style={styles.closeBtn}>
                    <Ionicons name="close" size={20} color={colors.textLight} />
                  </TouchableOpacity>
                </View>

                <View style={styles.cardAddress}>
                  <Ionicons name="location-outline" size={14} color={colors.textLight} />
                  <Text style={styles.cardAddressText} numberOfLines={2}>{selected.endereco}</Text>
                </View>

                <TouchableOpacity style={[styles.routeBtn, { backgroundColor: cfg.color, shadowColor: cfg.color }]} onPress={() => abrirMaps(selected)}>
                  <Ionicons name="navigate" size={16} color={colors.white} />
                  <Text style={styles.routeBtnText}>Como chegar</Text>
                </TouchableOpacity>
                {isAdmin && (
                  <TouchableOpacity style={styles.regeocodeBtn} onPress={corrigirLocalizacao} disabled={regeocodificando}>
                    {regeocodificando
                      ? <ActivityIndicator size="small" color={colors.primaryDark} />
                      : <Ionicons name="locate-outline" size={16} color={colors.primaryDark} />}
                    <Text style={styles.regeocodeText}>{regeocodificando ? 'Recalculando endereço…' : 'Corrigir localização pelo endereço'}</Text>
                  </TouchableOpacity>
                )}
                {!!mensagemLocalizacao && <Text style={styles.locationMessage}>{mensagemLocalizacao}</Text>}
              </>
            );
          })()}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: {
    backgroundColor: colors.primaryDark,
    paddingBottom: 14, paddingHorizontal: 16,
    borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
    overflow: 'hidden',
    zIndex: 10,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  menuBtn: {
    width: 42, height: 42, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
  },
  logoWrap: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  logoMark: { width: 27, height: 27, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 17, fontWeight: '800', color: colors.white, letterSpacing: 0.5, flexShrink: 1 },

  mapTitle: { color: colors.white, fontSize: 21, fontWeight: '800', marginTop: 16 },
  mapSubtitle: { color: 'rgba(255,255,255,0.72)', fontSize: 12, marginTop: 3, marginBottom: 12 },
  filterHeading: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 7,
  },
  filterLabel: {
    color: 'rgba(255,255,255,0.82)', fontSize: 11, fontWeight: '800',
    letterSpacing: 0.8, textTransform: 'uppercase',
  },
  clearButton: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  clearFilters: { color: colors.white, fontSize: 11, fontWeight: '700' },
  filterChips: { flexDirection: 'row', gap: 8, paddingHorizontal: 1, paddingBottom: 4 },
  filterChip: {
    minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    paddingHorizontal: 11, paddingVertical: 7,
    borderRadius: 999, borderWidth: 1.5,
  },
  filterChipActive: {
    shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  filterChipText: { fontSize: 12, fontWeight: '700' },

  mapContainer: { flex: 1 },
  map: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32 },
  loadingText: { fontSize: 14, color: colors.textLight, textAlign: 'center' },
  retryBtn: {
    marginTop: 4, backgroundColor: colors.primary,
    paddingHorizontal: 18, paddingVertical: 10, borderRadius: 16,
  },
  retryBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },

  myLocBtn: {
    position: 'absolute', bottom: 20, right: 16,
    backgroundColor: colors.white, borderRadius: 24,
    width: 56, height: 56,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.12, shadowRadius: 9, shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    borderWidth: 1, borderColor: colors.primaryLight,
  },
  badge: {
    position: 'absolute', top: 12, left: 12,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.white, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 7,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    borderWidth: 1, borderColor: colors.primaryLight,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },

  card: {
    position: 'absolute', left: 0, right: 0,
    backgroundColor: colors.white,
    borderTopLeftRadius: 26, borderTopRightRadius: 26,
    padding: 16, paddingTop: 12, paddingBottom: 20,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: -4 },
    elevation: 8,
    borderWidth: 1, borderColor: colors.primaryLight,
  },
  cardHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center', marginBottom: 14,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 10 },
  cardIconWrap: { borderRadius: 18, padding: 12 },
  cardNome: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  tipoBadge: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  tipoText: { fontSize: 11, fontWeight: '700' },
  closeBtn: {
    width: 34, height: 34, borderRadius: 12,
    backgroundColor: '#F0F0F0',
    alignItems: 'center', justifyContent: 'center',
  },
  cardAddress: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  cardAddressText: { fontSize: 13, color: colors.textLight, flex: 1 },
  routeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderRadius: 18, paddingVertical: 14,
    shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  routeBtnText: { color: colors.white, fontWeight: '800', fontSize: 15 },
  regeocodeBtn: { minHeight: 42, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 14, backgroundColor: '#E8F5E9', paddingHorizontal: 12 },
  regeocodeText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  locationMessage: { marginTop: 7, color: colors.textLight, fontSize: 11, textAlign: 'center' },
});

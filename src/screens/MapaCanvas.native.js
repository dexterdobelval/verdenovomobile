import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { markerColor, OSM_ATTRIBUTION_HTML, OSM_TILE_URL } from './mapConfig';

function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function zoomFromRegion(region) {
  if (!region?.latitudeDelta) return 13;
  return Math.max(3, Math.min(18, Math.round(Math.log2(360 / region.latitudeDelta))));
}

function createMapHtml(initialRegion) {
  const center = safeJson([initialRegion.latitude, initialRegion.longitude]);
  const zoom = zoomFromRegion(initialRegion);
  const tileUrl = safeJson(OSM_TILE_URL);
  const attribution = safeJson(OSM_ATTRIBUTION_HTML);

  return `<!doctype html>
<html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
html,body,#map{height:100%;width:100%;margin:0;padding:0;overflow:hidden;background:#eaf4ec}
.leaflet-container{font-family:Arial,sans-serif}
.verdenovo-map-marker-wrap{background:transparent;border:0}
.verdenovo-map-marker{display:flex;width:32px;height:32px;align-items:center;justify-content:center;border:3px solid #fff;border-radius:50% 50% 50% 0;background:var(--marker-color);box-shadow:0 2px 7px #0005;color:#fff;font-size:17px;transform:rotate(-45deg)}
.verdenovo-map-marker>span{transform:rotate(45deg)}
.leaflet-control-attribution{font-size:10px}
</style></head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(() => {
  const map = L.map('map', { zoomControl: false, attributionControl: true }).setView(${center}, ${zoom});
  L.tileLayer(${tileUrl}, { maxZoom: 19, attribution: ${attribution} }).addTo(map);
  const layer = L.layerGroup().addTo(map);
  const colors = {
    'Geral':'#209948', 'Papel e Plástico':'#F0A500', 'Eletrônicos':'#3498DB',
    'Pilhas e Baterias':'#E74C3C', 'Medicamentos':'#9B59B6'
  };
  window.updateVerdeNovoMap = (data) => {
    layer.clearLayers();
    (data.points || []).forEach((point) => {
      if (typeof point.lat !== 'number' || typeof point.lng !== 'number') return;
      const color = colors[point.tipo] || colors.Geral;
      const icon = L.divIcon({
        className: 'verdenovo-map-marker-wrap',
        html: '<span class="verdenovo-map-marker" style="--marker-color:' + color + '"><span>♻</span></span>',
        iconSize: [34, 42], iconAnchor: [17, 40]
      });
      L.marker([point.lat, point.lng], { icon }).addTo(layer)
        .on('click', () => window.ReactNativeWebView.postMessage(JSON.stringify({ pointId: String(point.id) })));
    });
    const location = data.userLocation;
    if (location && typeof location.latitude === 'number' && typeof location.longitude === 'number') {
      const coords = [location.latitude, location.longitude];
      L.circle(coords, { radius: 800, color: '#209948', weight: 1, fillColor: '#209948', fillOpacity: 0.08 }).addTo(layer);
      L.circleMarker(coords, { radius: 7, color: '#fff', weight: 2, fillColor: '#4285F4', fillOpacity: 1 }).addTo(layer);
    }
  };
  window.animateVerdeNovoMap = (region, duration) => {
    const zoom = Math.max(3, Math.min(18, Math.round(Math.log2(360 / region.latitudeDelta))));
    map.flyTo([region.latitude, region.longitude], zoom, { duration: Math.max(0, duration || 0) / 1000 });
  };
  window.ReactNativeWebView.postMessage(JSON.stringify({ ready: true }));
  requestAnimationFrame(() => map.invalidateSize());
})();
</script></body></html>`;
}

export default function MapaCanvas({ mapRef, style, initialRegion, points, userLocation, onSelectPoint }) {
  const webViewRef = useRef(null);
  const readyRef = useRef(false);
  const pointsRef = useRef(points);
  const onSelectPointRef = useRef(onSelectPoint);
  const html = useMemo(() => createMapHtml(initialRegion), [initialRegion]);

  useEffect(() => { pointsRef.current = points; }, [points]);
  useEffect(() => { onSelectPointRef.current = onSelectPoint; }, [onSelectPoint]);

  const sendMapData = useCallback(() => {
    if (!readyRef.current || !webViewRef.current) return;
    const data = {
      points: pointsRef.current.map((point) => ({ ...point, color: markerColor(point.tipo) })),
      userLocation,
    };
    webViewRef.current.injectJavaScript(`window.updateVerdeNovoMap(${safeJson(data)}); true;`);
  }, [userLocation]);

  useEffect(() => {
    sendMapData();
  }, [sendMapData, points]);

  useEffect(() => {
    if (!mapRef) return undefined;
    mapRef.current = {
      animateToRegion(region, duration = 400) {
        webViewRef.current?.injectJavaScript(
          `window.animateVerdeNovoMap(${safeJson(region)}, ${Number(duration) || 0}); true;`
        );
      },
    };
    return () => { mapRef.current = null; };
  }, [mapRef]);

  const handleMessage = useCallback((event) => {
    let message;
    try { message = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (message.ready) {
      readyRef.current = true;
      sendMapData();
      return;
    }
    if (message.pointId != null) {
      const selectedPoint = pointsRef.current.find((point) => String(point.id) === message.pointId);
      if (selectedPoint) onSelectPointRef.current?.(selectedPoint);
    }
  }, [sendMapData]);

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        cacheEnabled
        userAgent={`VerDeNovo/1.0 (${Platform.OS})`}
        onShouldStartLoadWithRequest={({ url }) => {
          if (url.startsWith('about:blank')) return true;
          if (url.startsWith('https://www.openstreetmap.org/copyright')) {
            Linking.openURL(url);
          }
          return false;
        }}
        onMessage={handleMessage}
        style={styles.webView}
        accessibilityLabel="Mapa de pontos de coleta"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  webView: { flex: 1, backgroundColor: '#eaf4ec' },
});

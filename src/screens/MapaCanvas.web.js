import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapaCanvas.web.css';
import { markerColor, OSM_ATTRIBUTION_HTML, OSM_TILE_URL } from './mapConfig';

const INITIAL_ZOOM = 13;

function zoomFromRegion(region) {
  if (!region?.latitudeDelta) return INITIAL_ZOOM;
  return Math.max(3, Math.min(18, Math.round(Math.log2(360 / region.latitudeDelta))));
}

export default function MapaCanvas({ mapRef, style, initialRegion, points, userLocation, onSelectPoint }) {
  const containerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const markerLayerRef = useRef(null);
  const selectPointRef = useRef(onSelectPoint);

  useEffect(() => {
    selectPointRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    if (!containerRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: [initialRegion.latitude, initialRegion.longitude],
      zoom: zoomFromRegion(initialRegion),
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(OSM_TILE_URL, {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION_HTML,
    }).addTo(map);

    const markerLayer = L.layerGroup().addTo(map);
    leafletMapRef.current = map;
    markerLayerRef.current = markerLayer;

    if (mapRef) {
      mapRef.current = {
        animateToRegion(region, duration = 400) {
          const zoom = zoomFromRegion(region);
          if (duration > 0) map.flyTo([region.latitude, region.longitude], zoom, { duration: duration / 1000 });
          else map.setView([region.latitude, region.longitude], zoom);
        },
      };
    }

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => map.invalidateSize())
      : null;
    if (resizeObserver) resizeObserver.observe(containerRef.current);
    requestAnimationFrame(() => map.invalidateSize());

    return () => {
      resizeObserver?.disconnect();
      if (mapRef) mapRef.current = null;
      markerLayerRef.current = null;
      leafletMapRef.current = null;
      map.remove();
    };
  }, [initialRegion, mapRef]);

  useEffect(() => {
    const layer = markerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    points.forEach((point) => {
      const color = markerColor(point.tipo);
      const icon = L.divIcon({
        className: 'verdenovo-map-marker-wrap',
        html: `<span class="verdenovo-map-marker" style="--marker-color:${color}"><span>♻</span></span>`,
        iconSize: [34, 42],
        iconAnchor: [17, 40],
      });
      L.marker([point.lat, point.lng], { icon })
        .addTo(layer)
        .on('click', () => selectPointRef.current?.(point));
    });

    if (userLocation?.latitude != null && userLocation?.longitude != null) {
      const location = [userLocation.latitude, userLocation.longitude];
      L.circle(location, {
        radius: 800,
        color: '#209948',
        weight: 1,
        fillColor: '#209948',
        fillOpacity: 0.08,
      }).addTo(layer);
      L.circleMarker(location, {
        radius: 7,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#4285F4',
        fillOpacity: 1,
      }).addTo(layer);
    }
  }, [points, userLocation]);

  return (
    <View
      ref={containerRef}
      style={[style, { width: '100%', minHeight: 200, overflow: 'hidden' }]}
      accessibilityLabel="Mapa de pontos de coleta"
    />
  );
}

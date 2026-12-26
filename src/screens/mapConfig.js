import { colors } from '../theme';

export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION_TEXT = '© OpenStreetMap contributors · Geocoding by Geoapify';
export const OSM_ATTRIBUTION_HTML = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://www.geoapify.com/">Geocoding by Geoapify</a>';

export const MAP_MARKER_COLORS = {
  Geral: colors.primary,
  'Papel e Plástico': '#F0A500',
  Eletrônicos: colors.accent,
  'Pilhas e Baterias': colors.danger,
  Medicamentos: '#9B59B6',
};

export function markerColor(tipo) {
  return MAP_MARKER_COLORS[tipo] || MAP_MARKER_COLORS.Geral;
}

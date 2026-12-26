export const MATERIAIS_ACEITOS = [
  { id: 'papel', label: 'Papel', color: '#3b7550', active: '#27834a', pastel: '#e8f5e9', border: '#b7d9be', text: '#245c37', icon: 'document-text-outline' },
  { id: 'plastico', label: 'Plástico', color: '#397553', active: '#26804a', pastel: '#e3f2e7', border: '#a8d4b1', text: '#28613c', icon: 'water-outline' },
  { id: 'vidro', label: 'Vidro', color: '#24734f', active: '#19805a', pastel: '#ddf3e8', border: '#a9d8bf', text: '#1f6447', icon: 'wine-outline' },
  { id: 'metal', label: 'Metal', color: '#647b32', active: '#6b842e', pastel: '#f0f5df', border: '#d2e0a6', text: '#596329', icon: 'cube-outline' },
  { id: 'eletronico', label: 'Eletrônico', color: '#386c55', active: '#397653', pastel: '#e5f0ea', border: '#bdd6c7', text: '#365c45', icon: 'phone-portrait-outline' },
  { id: 'organico', label: 'Orgânico', color: '#5d792e', active: '#64812d', pastel: '#eaf3dc', border: '#c9dea1', text: '#526b2b', icon: 'leaf-outline' },
];

const ALIASES = {
  papel: ['papel', 'papeis', 'papelao'],
  plastico: ['plastico', 'plasticos'],
  vidro: ['vidro', 'vidros'],
  metal: ['metal', 'metais'],
  eletronico: ['eletronico', 'eletronicos', 'eletronica', 'eletronicas'],
  organico: ['organico', 'organicos', 'organica', 'organicas'],
};

const ALIAS_PARA_ID = Object.fromEntries(
  Object.entries(ALIASES).flatMap(([id, aliases]) => aliases.map((alias) => [alias, id]))
);

function normalizarTexto(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function normalizarMaterialIds(valor) {
  const texto = normalizarTexto(valor);
  if (texto === 'papelplastico') return ['papel', 'plastico'];
  const id = ALIAS_PARA_ID[texto];
  return id ? [id] : [];
}

export function normalizarMateriais(valor) {
  if (!valor) return [];
  const valores = Array.isArray(valor)
    ? valor
    : typeof valor === 'object'
      ? Object.entries(valor).filter(([, ativo]) => Boolean(ativo)).map(([nome]) => nome)
      : String(valor).split(/[,;|/]+/);

  return [...new Set(valores.flatMap(normalizarMaterialIds))];
}

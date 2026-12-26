import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiService } from '../services/api';
import { normalizarMateriais } from '../utils/materiais';

const PontosContext = createContext(null);

// Mapeia o texto livre do campo "material" (vindo do backend) para os
// mesmos rótulos/categorias usados na interface do app.
const TIPOS = [
  { chave: 'Eletrônicos', termos: ['eletrônico', 'eletronico'] },
  { chave: 'Pilhas e Baterias', termos: ['pilha', 'bateria'] },
  { chave: 'Medicamentos', termos: ['medicamento', 'remédio', 'remedio'] },
  { chave: 'Papel e Plástico', termos: ['papel', 'plástico', 'plastico'] },
];

function inferirTipo(materialTexto) {
  const texto = (materialTexto || '').toLowerCase();
  for (const tipo of TIPOS) {
    if (tipo.termos.some((t) => texto.includes(t))) return tipo.chave;
  }
  return 'Geral';
}

function normalizarPonto(p) {
  const latitude = normalizarCoordenada(p.latitude, -90, 90);
  const longitude = normalizarCoordenada(p.longitude, -180, 180);
  const numero = p.numero ? `Nº ${p.numero}` : '';
  const endereco = [p.logradouro, numero].filter(Boolean).join(', ') || p.cep;
  const enderecoCompleto = [p.logradouro, numero, p.complemento, p.cep ? `CEP ${p.cep}` : '']
    .filter(Boolean)
    .join(', ');

  return {
    id: String(p.id),
    nome: p.nome,
    tipo: inferirTipo(p.material),
    material: p.material,
    materiaisIds: normalizarMateriais(p.material),
    endereco,
    enderecoCompleto,
    horaFuncionamento: p.horaFuncionamento,
    telefone: p.telefone,
    descricao: p.descricao,
    lat: latitude,
    lng: longitude,
    temCoordenadas: latitude != null && longitude != null,
  };
}

function normalizarCoordenada(valor, minimo, maximo) {
  if (valor == null || String(valor).trim() === '') return null;
  const numero = Number(String(valor).replace(',', '.'));
  return Number.isFinite(numero) && numero >= minimo && numero <= maximo ? numero : null;
}

export function PontosProvider({ children }) {
  const [pontos, setPontos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  // silencioso=true não mostra o spinner de carregamento — usado nas
  // atualizações automáticas em segundo plano, pra não "piscar" a tela.
  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    if (!silencioso) setErro(null);
    try {
      const dados = await apiService.listarPontos();
      setPontos(dados.map(normalizarPonto));
      if (!silencioso) setErro(null);
    } catch (e) {
      if (!silencioso) setErro(e.message || 'Não foi possível carregar os pontos de coleta.');
    } finally {
      if (!silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Atualização automática: busca a lista de novo a cada 5 segundos,
  // enquanto o app estiver aberto — sem precisar trocar de aba ou puxar
  // pra atualizar. Importante para demonstrações ao vivo.
  useEffect(() => {
    const intervalo = setInterval(() => {
      carregar(true);
    }, 5000);
    return () => clearInterval(intervalo);
  }, [carregar]);

  return (
    <PontosContext.Provider value={{ pontos, loading, erro, recarregar: carregar }}>
      {children}
    </PontosContext.Provider>
  );
}

export function usePontos() {
  const context = useContext(PontosContext);
  if (!context) throw new Error('usePontos deve ser usado dentro de PontosProvider');
  return context;
}

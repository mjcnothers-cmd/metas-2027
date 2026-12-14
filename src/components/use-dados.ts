'use client';

import { useCallback, useEffect, useState } from 'react';
import { repo } from '@/lib/data';
import type { Dados } from '@/lib/data/repo';

/** Carrega os dados do repositório e expõe uma função para recarregar após cada alteração. */
export function useDados() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    try {
      setDados(await repo.carregar());
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar dados');
    }
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  return { dados, erro, recarregar };
}

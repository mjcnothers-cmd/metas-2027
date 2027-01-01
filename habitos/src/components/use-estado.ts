'use client';

import { useEffect, useState } from 'react';
import { gravar, ler } from '@/lib/armazenamento';
import { hojeISO } from '@/lib/datas';
import { reporHabito } from '@/lib/regras';
import type { Estado, Habito } from '@/lib/tipos';

/** Estado da app, guardado no equipamento. Só usar no navegador. */
export function useEstado() {
  const [inicial] = useState(() => ler(localStorage));
  const [estado, setEstado] = useState(inicial.estado);
  const [erro, setErro] = useState(inicial.aviso);
  const [protegido, setProtegido] = useState(inicial.protegido);
  const [hoje, setHoje] = useState(() => hojeISO());

  useEffect(() => {
    void navigator.storage?.persist?.().catch(() => undefined);
    // A app pode ficar aberta de um dia para o outro.
    const atualizar = () => setHoje(hojeISO());
    const relogio = setInterval(atualizar, 30_000);
    document.addEventListener('visibilitychange', atualizar);
    window.addEventListener('focus', atualizar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', atualizar);
      window.removeEventListener('focus', atualizar);
    };
  }, []);

  /** Grava primeiro; o ecrã só muda se a gravação correr bem. */
  const mudar = (novo: Estado, repor = false): boolean => {
    if (protegido && !repor) {
      setErro(inicial.aviso);
      return false;
    }
    try {
      gravar(localStorage, novo);
      setEstado(novo);
      setErro(null);
      setProtegido(false);
      return true;
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível guardar.');
      return false;
    }
  };
  const mudarHabito = (id: string, campos: Partial<Habito>) =>
    mudar({ ...estado, habitos: estado.habitos.map((h) => (h.id === id ? { ...h, ...campos } : h)) });

  return {
    estado,
    hoje,
    erro,
    limparErro: () => setErro(null),
    registar(id: string, dia: string, valor: number) {
      if (dia > hojeISO()) return false;
      const doHabito = { ...estado.registos[id] };
      if (valor > 0) doHabito[dia] = valor;
      else delete doHabito[dia];
      return mudar({ ...estado, registos: { ...estado.registos, [id]: doHabito } });
    },
    guardarHabito(h: Habito) {
      const existe = estado.habitos.some((x) => x.id === h.id);
      const ordem = Math.max(-1, ...estado.habitos.map((x) => x.ordem)) + 1;
      return mudar({
        ...estado,
        habitos: existe ? estado.habitos.map((x) => (x.id === h.id ? h : x)) : [...estado.habitos, { ...h, ordem }],
      });
    },
    arquivar: (id: string) => mudarHabito(id, { arquivadoEm: hoje }),
    repor: (id: string) => mudar({ ...estado, habitos: estado.habitos.map((h) => (h.id === id ? reporHabito(h, hoje) : h)) }),
    eliminar(id: string) {
      const registos = { ...estado.registos };
      delete registos[id];
      return mudar({ ...estado, registos, habitos: estado.habitos.filter((h) => h.id !== id) });
    },
    mover(id: string, passo: -1 | 1) {
      const lista = ativos(estado.habitos);
      const i = lista.findIndex((h) => h.id === id);
      const outro = lista[i + passo];
      if (!outro) return false;
      const ordem = { [id]: outro.ordem, [outro.id]: lista[i].ordem };
      return mudar({ ...estado, habitos: estado.habitos.map((h) => ({ ...h, ordem: ordem[h.id] ?? h.ordem })) });
    },
    substituir: (e: Estado) => mudar(e, true),
  };
}

export type Acoes = ReturnType<typeof useEstado>;

export const porOrdem = (hs: Habito[]) => [...hs].sort((a, b) => a.ordem - b.ordem);
export const ativos = (hs: Habito[]) => porOrdem(hs.filter((h) => !h.arquivadoEm));

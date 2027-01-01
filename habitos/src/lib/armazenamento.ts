import type { Estado } from './tipos';
import { EstadoSchema } from './validacao';

const CHAVE = 'habitos-v1';
const vazio = (): Estado => ({ versao: 1, habitos: [], registos: {} });

export function ler(s: Storage): { estado: Estado; aviso: string | null } {
  const texto = s.getItem(CHAVE);
  if (texto === null) return { estado: vazio(), aviso: null };
  try {
    return { estado: EstadoSchema.parse(JSON.parse(texto)), aviso: null };
  } catch {
    try {
      s.setItem(`${CHAVE}-corrompido`, texto);
    } catch {
      /* sem espaço para a cópia: o aviso mantém-se */
    }
    return { estado: vazio(), aviso: 'Não foi possível ler os dados guardados. Reponha uma cópia de segurança em Definições.' };
  }
}

export function gravar(s: Storage, e: Estado): void {
  try {
    s.setItem(CHAVE, JSON.stringify(e));
  } catch {
    throw new Error('Sem espaço para guardar. O registo não foi feito.');
  }
}

export const exportar = (e: Estado): string => JSON.stringify(e, null, 2);

export function importar(texto: string): Estado {
  try {
    return EstadoSchema.parse(JSON.parse(texto));
  } catch {
    throw new Error('Este ficheiro não é uma cópia de segurança válida.');
  }
}

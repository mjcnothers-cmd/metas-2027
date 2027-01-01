import type { ReactNode } from 'react';
import type { Cor } from '@/lib/tipos';

const linha = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Ícones dos hábitos, desenhados para esta app. */
export const ICONES: Record<string, { rotulo: string; desenho: ReactNode }> = {
  agua: { rotulo: 'Água', desenho: <><path fill="currentColor" d="M12 2c3.6 4.5 7 8.5 7 12.7A7 7 0 0 1 5 14.7C5 10.5 8.4 6.5 12 2Z" /><path d="M15.8 14.5a4 4 0 0 1-3.3 3.6" fill="none" stroke="var(--cartao)" strokeWidth="1.7" strokeLinecap="round" /></> },
  exercicio: { rotulo: 'Exercício', desenho: <g fill="currentColor"><rect x="1.5" y="9.5" width="2.5" height="5" rx="1" /><rect x="4.8" y="6.5" width="3.6" height="11" rx="1.3" /><rect x="8" y="10.8" width="8" height="2.4" /><rect x="15.6" y="6.5" width="3.6" height="11" rx="1.3" /><rect x="20" y="9.5" width="2.5" height="5" rx="1" /></g> },
  dente: { rotulo: 'Dentes', desenho: <path fill="currentColor" d="M7.8 3C5 3 3.6 5.2 4 8.2c.3 2.3 1.2 3.3 1.5 5.6.3 2.6.5 7.2 2.5 7.2 2.2 0 1.4-6 4-6s1.8 6 4 6c2 0 2.2-4.6 2.5-7.2.3-2.3 1.2-3.3 1.5-5.6.4-3-1-5.2-3.8-5.2-1.7 0-2.7.9-4.2.9S9.5 3 7.8 3Z" /> },
  livro: { rotulo: 'Leitura', desenho: <path {...linha} d="M12 6.5C10 4.8 6.5 4.3 2.5 4.8v13.4c4-.5 7.5 0 9.5 1.7 2-1.7 5.5-2.2 9.5-1.7V4.8c-4-.5-7.5 0-9.5 1.7Zm0 0v13.4" /> },
  sono: { rotulo: 'Sono', desenho: <path fill="currentColor" d="M20.5 14.5A9 9 0 1 1 9.5 3.5a7.2 7.2 0 0 0 11 11Z" /> },
  medicamento: { rotulo: 'Medicação', desenho: <g transform="rotate(-45 12 12)"><rect {...linha} x="2.5" y="7.8" width="19" height="8.4" rx="4.2" /><path fill="currentColor" d="M12 7.8h5.3a4.2 4.2 0 0 1 0 8.4H12Z" /></g> },
  fruta: { rotulo: 'Alimentação', desenho: <g fill="currentColor"><path d="M12 7.7c-1.5-.9-3-1.2-4.4-.8C4.8 7.7 3.7 10.5 4.3 14c.6 3.6 2.7 7 5 7 1.1 0 1.7-.5 2.7-.5s1.6.5 2.7.5c2.3 0 4.4-3.4 5-7 .6-3.5-.5-6.3-3.3-7.1-1.4-.4-2.9-.1-4.4.8Z" /><path d="M12 6.5c0-2.4 1.5-4 4-4.3 0 2.5-1.5 4.2-4 4.3Z" /></g> },
  cafe: { rotulo: 'Café', desenho: <><path fill="currentColor" d="M4 9h13v6.5a4.5 4.5 0 0 1-4.5 4.5h-4A4.5 4.5 0 0 1 4 15.5Z" /><path {...linha} d="M17 10.5h1.5a2.7 2.7 0 0 1 0 5.4H17M8 3v2.7M13 3v2.7" /></> },
  caminhada: { rotulo: 'Caminhada', desenho: <><circle cx="13.5" cy="3.8" r="2.1" fill="currentColor" /><path {...linha} strokeWidth="2.2" d="m8 11 3.5-3 2.8 3.5 3.2 1M12 8.5l-1 5.3 3 2.7 1 5M11 14l-1.2 3.5L7 21" /></> },
  meditacao: { rotulo: 'Meditação', desenho: <><circle cx="12" cy="5" r="2.5" fill="currentColor" /><path fill="currentColor" d="M12 8.5c-2.7 0-4 1.5-4.5 4L6.3 15h3l.5-1.2v2.4C7 16.5 4 17.3 4 19c0 1.3 1.5 1.5 3 1.5h10c1.5 0 3-.2 3-1.5 0-1.7-3-2.5-5.8-2.8v-2.4l.5 1.2h3l-1.2-2.5c-.5-2.5-1.8-4-4.5-4Z" /></> },
  caderno: { rotulo: 'Escrita', desenho: <path {...linha} d="M7 3h11a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 18 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3ZM3.5 8h3.5M3.5 12h3.5M3.5 16h3.5M11 8.5h5M11 12.5h5" /> },
  estrela: { rotulo: 'Outro', desenho: <path fill="currentColor" d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9Z" /> },
};

export const CORES: Cor[] = ['azul', 'laranja', 'amarelo', 'rosa', 'verde'];
export const corCSS = (c: Cor) => `var(--${c})`;

export function Icone({ nome, cor, tamanho = 28 }: { nome: string; cor?: Cor; tamanho?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden style={cor && { color: corCSS(cor) }}>
      {(ICONES[nome] ?? ICONES.estrela).desenho}
    </svg>
  );
}

const SIMBOLOS = {
  lista: <path {...linha} d="M8.5 5H21M8.5 12H21M8.5 19H21M3.5 5h.01M3.5 12h.01M3.5 19h.01" />,
  definicoes: <><path {...linha} d="m12 2.5 2.8 2.1 3.5.3.3 3.5L21 12l-2.4 3.6-.3 3.5-3.5.3L12 21.5l-2.8-2.1-3.5-.3-.3-3.5L3 12l2.4-3.6.3-3.5 3.5-.3Z" /><circle {...linha} cx="12" cy="12" r="3.2" /></>,
  hoje: <><rect {...linha} x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="8.7" cy="8.7" r="1.7" fill="currentColor" /></>,
  habitos: <path {...linha} d="m3.5 6.5 1.7 1.7L8.5 5M3.5 16.5l1.7 1.7L8.5 15M12 7h8.5M12 17h8.5" />,
  estatisticas: <g {...linha}><rect x="3.5" y="13" width="4" height="7.5" rx="1.8" /><rect x="10" y="8.5" width="4" height="12" rx="1.8" /><rect x="16.5" y="3.5" width="4" height="17" rx="1.8" /></g>,
  mais: <path {...linha} strokeWidth="2.4" d="M12 4.5v15M4.5 12h15" />,
  menos: <path {...linha} strokeWidth="2.4" d="M4.5 12h15" />,
  visto: <path {...linha} strokeWidth="2.8" d="m4.5 12.8 5 5 10-11" />,
  fechar: <path {...linha} d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  cima: <path {...linha} d="m6 14.5 6-6 6 6" />,
  baixo: <path {...linha} d="m6 9.5 6 6 6-6" />,
};
export type NomeSimbolo = keyof typeof SIMBOLOS;

export function Simbolo({ nome, tamanho = 24 }: { nome: NomeSimbolo; tamanho?: number }) {
  return <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden>{SIMBOLOS[nome]}</svg>;
}

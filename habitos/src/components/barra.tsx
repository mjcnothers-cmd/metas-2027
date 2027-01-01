import { Simbolo, type NomeSimbolo } from './icones';

export type Separador = 'hoje' | 'habitos' | 'estatisticas' | 'definicoes';
const ESQUERDA: [Separador, string][] = [['hoje', 'Hoje'], ['habitos', 'Hábitos']];
const DIREITA: [Separador, string][] = [['estatisticas', 'Estatísticas'], ['definicoes', 'Definições']];

export function Barra({ ativo, mudar, criar }: { ativo: Separador; mudar: (s: Separador) => void; criar: () => void }) {
  const grupo = (itens: [Separador, string][]) => (
    <div className="flex flex-1 justify-around">
      {itens.map(([id, rotulo]) => (
        <button
          key={id}
          type="button"
          onClick={() => mudar(id)}
          aria-current={ativo === id ? 'page' : undefined}
          className={`flex h-[58px] w-[74px] flex-col items-center justify-center gap-1 text-[10.5px] font-medium ${ativo === id ? 'text-[var(--azul)]' : 'text-[#8b8b8b]'}`}
        >
          <Simbolo nome={id as NomeSimbolo} tamanho={23} />
          {rotulo}
        </button>
      ))}
    </div>
  );
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[430px]">
      <div className="absolute inset-0 flex text-[var(--fundo)]" aria-hidden>
        <div className="flex-1 rounded-tl-[18px] bg-[var(--fundo)]" />
        <div className="flex w-[108px] flex-col">
          <svg viewBox="0 0 108 38" className="-mx-px block h-[38px] w-[110px] shrink-0" preserveAspectRatio="none"><path fill="currentColor" d="M0 0c13 0 18 5 21 13 5 14 17 23 33 23s28-9 33-23C90 5 95 0 108 0v38H0Z" /></svg>
          <div className="-mt-px flex-1 bg-[var(--fundo)]" />
        </div>
        <div className="flex-1 rounded-tr-[18px] bg-[var(--fundo)]" />
      </div>
      <div className="relative flex items-start pb-[max(8px,env(safe-area-inset-bottom))]">
        {grupo(ESQUERDA)}
        <button type="button" onClick={criar} aria-label="Novo hábito" className="-mt-[25px] grid h-[52px] w-[52px] place-items-center rounded-full bg-[var(--azul)] text-white">
          <Simbolo nome="mais" />
        </button>
        {grupo(DIREITA)}
      </div>
    </nav>
  );
}

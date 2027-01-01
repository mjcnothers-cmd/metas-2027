import { sequencia } from '@/lib/estatisticas';
import { cumprido, feitosNaSemana, regraEm } from '@/lib/regras';
import type { Habito, RegistosHabito } from '@/lib/tipos';
import { corCSS, Icone, Simbolo } from './icones';
import { numero, textoSequencia } from './texto';

interface Props {
  habito: Habito;
  registos: RegistosHabito;
  dia: string;
  hoje: string;
  registar: (valor: number) => void;
  abrir: () => void;
}

export function Cartao({ habito: h, registos, dia, hoje, registar, abrir }: Props) {
  const regra = regraEm(h, dia);
  if (!regra) return null;
  const valor = registos[dia] ?? 0;
  const limite = regra.registo === 'limite';
  const ok = !limite && cumprido(h, registos, dia);
  const excedido = limite && valor > regra.meta;
  const seq = sequencia(h, registos, hoje);
  const futuro = dia > hoje;
  const cor = excedido ? 'var(--vermelho)' : corCSS(h.cor);

  const semanal = regra.frequencia.tipo === 'semanal';
  const sequenciaCurta = semanal ? `${seq.atual} ${seq.atual === 1 ? 'semana' : 'semanas'}` : textoSequencia(seq, seq.atual);
  const estado = seq.atual > 0 ? sequenciaCurta : Object.keys(registos).length ? 'Sem sequência' : 'Novo';
  const semana = regra.frequencia.tipo === 'semanal' ? ` · ${feitosNaSemana(h, registos, dia)}/${regra.frequencia.vezes} na semana` : '';
  const acao = regra.registo === 'feito' ? (valor ? 'Desmarcar' : 'Marcar como feito') : 'Somar 1';

  return (
    <li className="flex min-h-[70px] overflow-hidden rounded-[13px] bg-[var(--cartao)]">
      <button type="button" onClick={abrir} className="flex min-w-0 flex-1 items-center gap-4 py-2 pl-4 text-left">
        <span className="shrink-0"><Icone nome={h.icone} cor={h.cor} tamanho={28} /></span>
        <span className="min-w-0">
          <span className="line-clamp-2 break-words text-[18px] leading-[1.2]">{h.nome}</span>
          <span className="mt-[3px] flex items-center gap-1.5 text-[13px] text-[#cfcfcf]">
            <span className="shrink-0" style={{ color: corCSS(h.cor) }}><Icone nome="estrela" tamanho={9} /></span>
            {estado}{semana}
          </span>
        </span>
      </button>
      <button
        type="button"
        disabled={futuro}
        onClick={() => registar(regra.registo === 'feito' ? (valor ? 0 : 1) : valor + 1)}
        aria-label={`${acao}: ${h.nome}. Registado: ${numero(valor)} de ${numero(regra.meta)} ${regra.unidade}`}
        className="flex min-w-[88px] max-w-[130px] flex-col items-end justify-center py-2 pl-3 pr-4 active:bg-[var(--acao)] disabled:opacity-40"
      >
        <span className="flex h-[24px] items-center text-[18px] font-bold" style={{ color: cor }}>
          {ok ? <Simbolo nome="visto" tamanho={22} /> : <>{numero(valor)}<span className="font-medium opacity-50">/{numero(regra.meta)}</span></>}
        </span>
        <span className="max-w-full truncate text-[14px]">{ok && regra.registo === 'contador' ? `${numero(valor)} ` : ''}{ok && regra.registo === 'feito' ? 'feito' : regra.unidade}</span>
      </button>
    </li>
  );
}

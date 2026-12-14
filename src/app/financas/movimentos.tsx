'use client';

import { useMemo, useState } from 'react';
import { repo } from '@/lib/data';
import type { Movimento, MovimentoTipo } from '@/lib/types';
import { totais } from '@/lib/domain/finance';
import { registosEfetivos } from '@/lib/domain/goals';
import { endOfMonth } from '@/lib/domain/dates';
import { mesesEntre } from '@/lib/domain/poupanca';
import { Cartao, Folha, Metrica, Segmentado, Vazio } from '@/components/ui';
import { IconeEuro } from '@/components/icones';
import { BotaoTopo, Formulario, Rotulo, dataCurta, eur, nomeMes, num } from '@/components/formularios';
import type { Contexto } from './financas-client';

const CATEGORIAS = {
  despesa: ['Casa', 'Alimentação', 'Transportes', 'Carro', 'Saúde', 'Educação', 'Lazer', 'Viagens', 'Subscrições', 'Impostos', 'Outros'],
  receita: ['Vencimento', 'Subsídios', 'Juros', 'Reembolsos', 'Outros'],
  transferencia: ['Poupança', 'Investimento', 'Outros'],
} as const;

const SINAL: Record<MovimentoTipo, string> = { receita: '+', despesa: '−', transferencia: '' };
const COR: Record<MovimentoTipo, string> = { receita: 'var(--verde)', despesa: 'var(--ink)', transferencia: 'var(--azul)' };

export function SeparadorMovimentos({ ctx }: { ctx: Contexto }) {
  const { dados, hoje, executar, ocupado } = ctx;
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const [folha, setFolha] = useState<{ corrige?: Movimento } | null>(null);
  const contas = dados.accounts.filter((c) => !c.arquivada_em);
  const nomeConta = (id: string | null) => dados.accounts.find((c) => c.id === id)?.nome ?? '—';

  const efetivos = useMemo(() => registosEfetivos(dados.movimentos), [dados.movimentos]);
  const meses = useMemo(() => {
    const primeiro = efetivos.map((m) => m.data).sort()[0] ?? hoje;
    return mesesEntre(primeiro < hoje ? primeiro : hoje, hoje).reverse();
  }, [efetivos, hoje]);
  const doMes = efetivos.filter((m) => m.data.startsWith(mes)).sort((a, b) => b.data.localeCompare(a.data) || b.created_at.localeCompare(a.created_at));
  const t = totais(dados.movimentos, `${mes}-01`, endOfMonth(`${mes}-01`));
  const porCategoria = Object.entries(
    doMes.filter((m) => m.tipo === 'despesa').reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.categoria]: (acc[m.categoria] ?? 0) + m.valor }), {}),
  ).sort((a, b) => b[1] - a[1]);

  const fechar = () => setFolha(null);

  if (contas.length === 0) {
    return (
      <Cartao>
        <Vazio icone={<IconeEuro tamanho={36} />} texto="Para registar receitas, despesas e transferências, crie primeiro uma conta no separador Contas.">
          <button type="button" className="btn mt-3" onClick={() => ctx.irPara('contas')}>
            Ir para Contas
          </button>
        </Vazio>
      </Cartao>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Cartao
        titulo={nomeMes(mes, 'long').replace(/^./, (c) => c.toUpperCase()) + ` ${mes.slice(0, 4)}`}
        acao={<BotaoTopo onClick={() => setFolha({})}>Novo</BotaoTopo>}
      >
        <div className="mb-4">
          <select className="campo" aria-label="Mês" value={mes} onChange={(e) => setMes(e.target.value)}>
            {meses.map((m) => (
              <option key={m} value={m}>
                {nomeMes(m, 'long')} {m.slice(0, 4)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <Metrica valor={eur(t.receitas, true)} rotulo="Receitas" tom="verde" />
          <Metrica valor={eur(t.despesas, true)} rotulo="Despesas" tom="laranja" />
          <Metrica valor={eur(t.saldoPoupanca, true)} rotulo="Saldo" tom="azul" />
        </div>
      </Cartao>

      {porCategoria.length > 0 && (
        <Cartao titulo="Despesas por categoria">
          <ul className="flex flex-col gap-2.5">
            {porCategoria.map(([cat, v]) => (
              <li key={cat}>
                <div className="flex justify-between text-[14px]">
                  <span>{cat}</span>
                  <span className="numero">{eur(v)}</span>
                </div>
                <div className="barra mt-1.5">
                  <div style={{ width: `${(v / t.despesas) * 100}%`, background: 'var(--laranja)' }} />
                </div>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      <Cartao titulo="Movimentos" subtitulo={doMes.length ? `${doMes.length} neste mês` : undefined}>
        {doMes.length === 0 ? (
          <p className="subtitulo">Sem movimentos neste mês.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {doMes.map((m) => (
              <li key={m.id}>
                <button type="button" className="bloco flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--surface-2)]" onClick={() => setFolha({ corrige: m })} aria-label={`Corrigir ${m.descricao || m.categoria}`}>
                  <span className="numero w-12 shrink-0 text-[13px] text-[var(--muted)]">{dataCurta(m.data)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{m.descricao || m.categoria}</span>
                    <span className="block truncate text-[12px] text-[var(--muted)]">
                      {m.tipo === 'transferencia' ? `${nomeConta(m.conta_id)} → ${nomeConta(m.conta_destino_id)}` : `${m.categoria} · ${nomeConta(m.conta_id)}`}
                    </span>
                  </span>
                  <span className="numero shrink-0 text-[15px] font-semibold" style={{ color: COR[m.tipo] }}>
                    {SINAL[m.tipo]}
                    {eur(m.valor)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <Folha aberta={!!folha} titulo={folha?.corrige ? 'Corrigir movimento' : 'Novo movimento'} onFechar={fechar}>
        {folha && (
          <MovimentoForm
            contas={contas}
            corrige={folha.corrige}
            hoje={hoje}
            ocupado={ocupado === 'mov'}
            onGuardar={(m) => executar('mov', () => repo.registarMovimento(m)).then((ok) => ok && fechar())}
          />
        )}
      </Folha>
    </div>
  );
}

function MovimentoForm({
  contas,
  corrige,
  hoje,
  ocupado,
  onGuardar,
}: {
  contas: { id: string; nome: string }[];
  corrige?: Movimento;
  hoje: string;
  ocupado: boolean;
  onGuardar: (m: Parameters<typeof repo.registarMovimento>[0]) => void;
}) {
  const [tipo, setTipo] = useState<MovimentoTipo>(corrige?.tipo ?? 'despesa');
  const [data, setData] = useState(corrige?.data ?? hoje);
  const [valor, setValor] = useState(corrige ? String(corrige.valor).replace('.', ',') : '');
  const [conta, setConta] = useState(corrige?.conta_id ?? contas[0]?.id ?? '');
  const [destino, setDestino] = useState(corrige?.conta_destino_id ?? contas.find((c) => c.id !== conta)?.id ?? '');
  const [categoria, setCategoria] = useState(corrige?.categoria ?? '');
  const [descricao, setDescricao] = useState(corrige?.descricao ?? '');
  const [erro, setErro] = useState<string | null>(null);

  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao={corrige ? 'Guardar correção' : 'Registar'}
      onSubmeter={() => {
        const v = num(valor);
        if (!(v > 0)) return setErro('O valor tem de ser maior que zero');
        if (!conta) return setErro('Escolha a conta');
        if (tipo === 'transferencia' && (!destino || destino === conta)) return setErro('Escolha uma conta de destino diferente da de origem');
        if (data > hoje) return setErro('A data não pode ser futura');
        if (categoria.length > 80) return setErro('Categoria com no máximo 80 caracteres');
        if (descricao.length > 300) return setErro('Descrição com no máximo 300 caracteres');
        setErro(null);
        onGuardar({
          data,
          tipo,
          valor: v,
          conta_id: conta,
          conta_destino_id: tipo === 'transferencia' ? destino : null,
          categoria: categoria.trim() || 'Outros',
          descricao: descricao.trim(),
          substitui_id: corrige?.id ?? null,
        });
      }}
    >
      <Segmentado
        rotulo="Tipo de movimento"
        opcoes={[
          { valor: 'despesa', rotulo: 'Despesa' },
          { valor: 'receita', rotulo: 'Receita' },
          { valor: 'transferencia', rotulo: 'Transferência' },
        ]}
        valor={tipo}
        onChange={setTipo}
      />
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Valor (€)">
          <input className="campo numero" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" autoFocus />
        </Rotulo>
        <Rotulo texto="Data">
          <input className="campo" type="date" value={data} max={hoje} onChange={(e) => setData(e.target.value)} />
        </Rotulo>
      </div>
      <div className={tipo === 'transferencia' ? 'grid grid-cols-2 gap-3' : ''}>
        <Rotulo texto={tipo === 'transferencia' ? 'De' : 'Conta'}>
          <select className="campo" value={conta} onChange={(e) => setConta(e.target.value)}>
            {contas.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </Rotulo>
        {tipo === 'transferencia' && (
          <Rotulo texto="Para">
            <select className="campo" value={destino} onChange={(e) => setDestino(e.target.value)}>
              <option value="">Escolher…</option>
              {contas.filter((c) => c.id !== conta).map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </Rotulo>
        )}
      </div>
      <Rotulo texto="Categoria">
        <input className="campo" list="categorias-mov" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Outros" />
        <datalist id="categorias-mov">
          {CATEGORIAS[tipo].map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Rotulo>
      <Rotulo texto="Descrição (opcional)">
        <input className="campo" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      </Rotulo>
      {corrige && <p className="text-[12px] text-[var(--muted-2)]">A correção substitui o movimento; o original fica no histórico de auditoria.</p>}
    </Formulario>
  );
}

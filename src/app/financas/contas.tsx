'use client';

import { useMemo, useState } from 'react';
import { repo } from '@/lib/data';
import type { Account, AccountSnapshot, ContaTipo } from '@/lib/types';
import { patrimonio } from '@/lib/domain/finance';
import { registosEfetivos } from '@/lib/domain/goals';
import { Cartao, Folha, Metrica, Vazio } from '@/components/ui';
import { IconeEuro } from '@/components/icones';
import { BotaoTopo, Formulario, Rotulo, dataLonga, eur, num } from '@/components/formularios';
import type { Contexto } from './financas-client';

export const TIPOS_CONTA: { valor: ContaTipo; rotulo: string }[] = [
  { valor: 'conta', rotulo: 'Conta à ordem' },
  { valor: 'deposito_prazo', rotulo: 'Depósito a prazo / poupança' },
  { valor: 'outro_ativo', rotulo: 'Outro ativo' },
  { valor: 'divida', rotulo: 'Dívida / crédito' },
];
export const rotuloTipo = (t: ContaTipo) => (t === 'etf' ? 'ETF (saldo manual)' : TIPOS_CONTA.find((x) => x.valor === t)?.rotulo ?? t);

type FolhaContas = { tipo: 'nova' } | { tipo: 'conta'; id: string } | { tipo: 'saldo'; conta: Account; corrige?: AccountSnapshot };

export function SeparadorContas({ ctx }: { ctx: Contexto }) {
  const { dados, hoje, executar, ocupado } = ctx;
  const [folha, setFolha] = useState<FolhaContas | null>(null);
  const p = useMemo(() => patrimonio(dados.accounts, dados.snapshots, hoje), [dados, hoje]);
  const arquivadas = dados.accounts.filter((c) => c.arquivada_em);
  const fechar = () => setFolha(null);
  const guardar = (chave: string, acao: () => Promise<void>) => executar(chave, acao).then((ok) => ok && fechar());

  return (
    <div className="flex flex-col gap-4">
      {p.linhas.length === 0 ? (
        <Cartao>
          <Vazio icone={<IconeEuro tamanho={36} />} texto="Ainda não tem contas. Crie as contas (à ordem, depósito, dívidas) e registe o saldo de cada uma quando quiser atualizar o património.">
            <button type="button" className="btn mt-3" onClick={() => setFolha({ tipo: 'nova' })}>
              Criar conta
            </button>
          </Vazio>
        </Cartao>
      ) : (
        <>
          <Cartao titulo="Contas" subtitulo="Último saldo registado de cada conta" acao={<BotaoTopo onClick={() => setFolha({ tipo: 'nova' })}>Nova conta</BotaoTopo>}>
            <div className="mb-4 grid grid-cols-3 gap-2.5">
              <Metrica valor={eur(p.ativos, true)} rotulo="Ativos" tom="verde" />
              <Metrica valor={eur(p.passivos, true)} rotulo="Dívidas" tom="laranja" />
              <Metrica valor={eur(p.liquido, true)} rotulo="Líquido" tom="azul" />
            </div>
            <ul className="flex flex-col gap-2">
              {p.linhas.map((l) => (
                <li key={l.conta.id}>
                  <button
                    type="button"
                    className="bloco flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[var(--surface-2)]"
                    onClick={() => setFolha({ tipo: 'conta', id: l.conta.id })}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[16px] font-medium">{l.conta.nome}</div>
                      <div className="etiqueta mt-0.5 truncate text-[13px]">
                        {rotuloTipo(l.conta.tipo)} · {l.data ? `saldo de ${dataLonga(l.data)}` : 'sem saldo'}
                      </div>
                    </div>
                    <div className="numero shrink-0 text-[16px] font-semibold" style={{ color: l.conta.natureza === 'passivo' ? 'var(--laranja)' : undefined }}>
                      {l.conta.natureza === 'passivo' && l.valor > 0 ? '−' : ''}
                      {eur(l.valor)}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12px] text-[var(--muted-2)]">Os ETF registam-se no separador ETF (por unidades e cotação) e entram no património automaticamente.</p>
          </Cartao>
          {arquivadas.length > 0 && (
            <Cartao titulo="Arquivadas">
              <ul className="flex flex-col gap-2">
                {arquivadas.map((c) => (
                  <li key={c.id} className="bloco flex items-center justify-between px-3.5 py-2.5 text-[var(--muted)]">
                    <span className="truncate">{c.nome}</span>
                    <button type="button" className="text-[14px] text-[var(--azul)]" onClick={() => executar(c.id, () => repo.arquivarConta(c.id, false))}>
                      Reativar
                    </button>
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </>
      )}

      <Folha aberta={folha?.tipo === 'nova'} titulo="Nova conta" onFechar={fechar}>
        {folha?.tipo === 'nova' && <NovaContaForm ocupado={ocupado === 'conta'} onGuardar={(c) => guardar('conta', () => repo.criarConta(c))} />}
      </Folha>

      <Folha aberta={folha?.tipo === 'conta'} titulo={folha?.tipo === 'conta' ? (dados.accounts.find((c) => c.id === folha.id)?.nome ?? '') : ''} onFechar={fechar}>
        {folha?.tipo === 'conta' && (
          <DetalheConta
            conta={dados.accounts.find((c) => c.id === folha.id)!}
            snapshots={dados.snapshots}
            ocupado={ocupado}
            onSaldo={(conta, corrige) => setFolha({ tipo: 'saldo', conta, corrige })}
            onRenomear={(id, nome) => guardar(id, () => repo.atualizarConta(id, { nome }))}
            onArquivar={(id) => guardar(id, () => repo.arquivarConta(id, true))}
          />
        )}
      </Folha>

      <Folha aberta={folha?.tipo === 'saldo'} titulo={folha?.tipo === 'saldo' ? (folha.corrige ? 'Corrigir saldo' : `Saldo · ${folha.conta.nome}`) : ''} onFechar={fechar}>
        {folha?.tipo === 'saldo' && (
          <SaldoForm
            conta={folha.conta}
            corrige={folha.corrige}
            hoje={hoje}
            ocupado={ocupado === 'saldo'}
            onGuardar={(data, valor) =>
              guardar('saldo', () => repo.registarSaldo({ account_id: folha.conta.id, data_referencia: data, valor, substitui_id: folha.corrige?.id ?? null }))
            }
          />
        )}
      </Folha>
    </div>
  );
}

function DetalheConta({
  conta,
  snapshots,
  ocupado,
  onSaldo,
  onRenomear,
  onArquivar,
}: {
  conta: Account;
  snapshots: AccountSnapshot[];
  ocupado: string | null;
  onSaldo: (c: Account, corrige?: AccountSnapshot) => void;
  onRenomear: (id: string, nome: string) => void;
  onArquivar: (id: string) => void;
}) {
  const [nome, setNome] = useState(conta.nome);
  const hist = registosEfetivos(snapshots)
    .filter((s) => s.account_id === conta.id)
    .sort((a, b) => b.data_referencia.localeCompare(a.data_referencia) || b.created_at.localeCompare(a.created_at));
  return (
    <div className="flex flex-col gap-4">
      <button type="button" className="btn w-full" onClick={() => onSaldo(conta)}>
        Registar saldo
      </button>
      <div>
        <h3 className="etiqueta mb-2">Histórico de saldos</h3>
        {hist.length === 0 ? (
          <p className="subtitulo">Sem saldos registados.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {hist.map((s) => (
              <li key={s.id}>
                <button type="button" className="bloco flex w-full justify-between px-3 py-2.5 text-[14px] hover:bg-[var(--surface-2)]" onClick={() => onSaldo(conta, s)} aria-label={`Corrigir saldo de ${dataLonga(s.data_referencia)}`}>
                  <span className="text-[var(--muted)]">{dataLonga(s.data_referencia)}</span>
                  <span className="numero">{eur(s.valor)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-end gap-2">
        <Rotulo texto="Nome">
          <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} />
        </Rotulo>
        <button type="button" className="btn-ghost shrink-0" disabled={!nome.trim() || nome === conta.nome || !!ocupado} onClick={() => onRenomear(conta.id, nome.trim())}>
          Guardar
        </button>
      </div>
      <button type="button" className="btn-ghost w-full text-[var(--muted)]" disabled={!!ocupado} onClick={() => onArquivar(conta.id)}>
        Arquivar conta
      </button>
    </div>
  );
}

function NovaContaForm({ ocupado, onGuardar }: { ocupado: boolean; onGuardar: (c: { nome: string; tipo: ContaTipo }) => void }) {
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<ContaTipo>('conta');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao="Criar conta"
      onSubmeter={() => {
        if (!nome.trim()) return setErro('Indique o nome da conta');
        setErro(null);
        onGuardar({ nome: nome.trim(), tipo });
      }}
    >
      <Rotulo texto="Nome">
        <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Conta à ordem, Depósito a prazo" autoFocus />
      </Rotulo>
      <Rotulo texto="Tipo">
        <select className="campo" value={tipo} onChange={(e) => setTipo(e.target.value as ContaTipo)}>
          {TIPOS_CONTA.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.rotulo}
            </option>
          ))}
        </select>
      </Rotulo>
    </Formulario>
  );
}

function SaldoForm({ conta, corrige, hoje, ocupado, onGuardar }: { conta: Account; corrige?: AccountSnapshot; hoje: string; ocupado: boolean; onGuardar: (data: string, valor: number) => void }) {
  const [data, setData] = useState(corrige?.data_referencia ?? hoje);
  const [valor, setValor] = useState(corrige ? String(corrige.valor).replace('.', ',') : '');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao={corrige ? 'Guardar correção' : 'Guardar saldo'}
      onSubmeter={() => {
        const v = num(valor);
        if (!Number.isFinite(v)) return setErro('Indique o saldo');
        if (v < 0) return setErro(conta.natureza === 'passivo' ? 'Indique o valor em dívida como número positivo' : 'O saldo não pode ser negativo');
        if (data > hoje) return setErro('A data não pode ser futura');
        setErro(null);
        onGuardar(data, v);
      }}
    >
      <Rotulo texto="Data do saldo">
        <input className="campo" type="date" value={data} max={hoje} onChange={(e) => setData(e.target.value)} />
      </Rotulo>
      <Rotulo texto={conta.natureza === 'passivo' ? 'Valor em dívida (€)' : 'Saldo (€)'}>
        <input className="campo numero text-[20px]" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" autoFocus />
      </Rotulo>
    </Formulario>
  );
}

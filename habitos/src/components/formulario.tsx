'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { menor, somarDias } from '@/lib/datas';
import { alterarRegra, mudarInicio } from '@/lib/regras';
import type { Cor, Frequencia, Habito, Periodo, Regra } from '@/lib/tipos';
import { Folha } from './folha';
import { CORES, corCSS, Icone, ICONES } from './icones';
import { DIAS, lerNumero } from './texto';

const REGISTOS: [Regra['registo'], string][] = [['feito', 'Feito / não feito'], ['contador', 'Contador'], ['limite', 'Limite máximo']];
const FREQUENCIAS: [Frequencia['tipo'], string][] = [['diaria', 'Todos os dias'], ['dias', 'Dias fixos'], ['semanal', 'Vezes por semana']];
const PERIODOS: [Periodo, string][] = [['qualquer', 'Qualquer altura'], ['manha', 'Manhã'], ['tarde', 'Tarde'], ['noite', 'Noite']];

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="mb-5">
      <legend className="mb-2 text-[14px] text-[var(--suave)]">{titulo}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

export function Formulario({ habito, hoje, aoGuardar, aoFechar }: { habito?: Habito; hoje: string; aoGuardar: (h: Habito) => boolean; aoFechar: () => void }) {
  const atual = habito?.regras.at(-1);
  const f0 = atual?.frequencia;
  const [nome, setNome] = useState(habito?.nome ?? '');
  const [icone, setIcone] = useState(habito?.icone ?? 'agua');
  const [cor, setCor] = useState<Cor>(habito?.cor ?? 'azul');
  const [registo, setRegisto] = useState<Regra['registo']>(atual?.registo ?? 'feito');
  const [meta, setMeta] = useState(atual && atual.registo !== 'feito' ? String(atual.meta).replace('.', ',') : '');
  const [unidade, setUnidade] = useState(atual && atual.registo !== 'feito' ? atual.unidade : '');
  const [tipo, setTipo] = useState<Frequencia['tipo']>(f0?.tipo ?? 'diaria');
  const [dias, setDias] = useState<number[]>(f0?.tipo === 'dias' ? f0.dias : []);
  const [vezes, setVezes] = useState(f0?.tipo === 'semanal' ? f0.vezes : 3);
  const [periodo, setPeriodo] = useState<Periodo>(habito?.periodo ?? 'qualquer');
  const [inicio, setInicio] = useState(habito?.inicio ?? hoje);
  const [erro, setErro] = useState<string | null>(null);

  const minimo = menor(habito?.inicio ?? hoje, somarDias(hoje, -730));

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const n = registo === 'feito' ? 1 : lerNumero(meta);
    if (!nome.trim()) return setErro('Indique o nome do hábito.');
    if (n === null) return setErro(registo === 'limite' ? 'Indique o máximo por dia.' : 'A meta tem de ser maior do que zero.');
    if (registo === 'contador' && n === 0) return setErro('A meta tem de ser maior do que zero.');
    if (tipo === 'dias' && dias.length === 0) return setErro('Escolha pelo menos um dia.');
    if (!inicio || inicio > hoje) return setErro('A data de início não pode ser posterior a hoje.');
    if (inicio < minimo) return setErro('A data de início pode ter, no máximo, dois anos.');

    const frequencia: Frequencia = tipo === 'diaria' ? { tipo } : tipo === 'dias' ? { tipo, dias: [...dias].sort() } : { tipo, vezes };
    const regra = { registo, meta: n, unidade: registo === 'feito' ? 'vezes' : unidade.trim() || 'vezes', frequencia };
    const campos = { nome: nome.trim(), icone, cor, periodo };
    const novo: Habito = habito
      ? { ...alterarRegra(mudarInicio(habito, inicio), regra, hoje), ...campos }
      : { id: crypto.randomUUID(), ...campos, inicio, arquivadoEm: null, pausas: [], ordem: 0, regras: [{ ...regra, desde: inicio }] };
    if (aoGuardar(novo)) aoFechar();
    else setErro('Não foi possível guardar. Liberte espaço no telemóvel e tente de novo.');
  };

  return (
    <Folha titulo={habito ? 'Editar hábito' : 'Novo hábito'} fixa aoFechar={aoFechar}>
      <form onSubmit={guardar} noValidate>
        <label className="mb-5 block">
          <span className="mb-2 block text-[14px] text-[var(--suave)]">Nome</span>
          <input className="campo" value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Beber água" />
        </label>
        <Grupo titulo="Ícone">
          {Object.entries(ICONES).map(([id, { rotulo }]) => (
            <button key={id} type="button" aria-label={rotulo} aria-pressed={icone === id} onClick={() => setIcone(id)} className="grid h-12 w-12 place-items-center rounded-[12px] bg-[var(--fundo)] text-[var(--suave)] aria-pressed:bg-[var(--acao)]">
              <Icone nome={id} cor={icone === id ? cor : undefined} tamanho={24} />
            </button>
          ))}
        </Grupo>
        <Grupo titulo="Cor">
          {CORES.map((c) => (
            <button key={c} type="button" aria-label={c} aria-pressed={cor === c} onClick={() => setCor(c)} className="h-11 w-11 rounded-full border-4 border-[var(--lista)] aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-white" style={{ background: corCSS(c) }} />
          ))}
        </Grupo>
        <Grupo titulo="Registo">
          {REGISTOS.map(([id, rotulo]) => (
            <button key={id} type="button" className="opcao" aria-pressed={registo === id} onClick={() => { setRegisto(id); if (id === 'limite' && tipo === 'semanal') setTipo('diaria'); }}>{rotulo}</button>
          ))}
        </Grupo>
        {registo !== 'feito' && (
          <div className="mb-5 grid grid-cols-2 gap-3">
            <label>
              <span className="mb-2 block text-[14px] text-[var(--suave)]">{registo === 'limite' ? 'Máximo por dia' : 'Meta por dia'}</span>
              <input className="campo" inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} placeholder="Ex.: 5" />
            </label>
            <label>
              <span className="mb-2 block text-[14px] text-[var(--suave)]">Unidade</span>
              <input className="campo" value={unidade} maxLength={12} onChange={(e) => setUnidade(e.target.value)} placeholder="Ex.: copos" />
            </label>
          </div>
        )}
        <Grupo titulo="Frequência">
          {FREQUENCIAS.map(([id, rotulo]) => (
            <button key={id} type="button" className="opcao" aria-pressed={tipo === id} disabled={id === 'semanal' && registo === 'limite'} onClick={() => setTipo(id)}>{rotulo}</button>
          ))}
        </Grupo>
        {tipo === 'dias' && (
          <div className="mb-5 grid grid-cols-7 gap-1" role="group" aria-label="Dias da semana">
            {DIAS.map((d, i) => (
              <button key={d} type="button" className="opcao !px-0 text-center" aria-pressed={dias.includes(i + 1)} onClick={() => setDias(dias.includes(i + 1) ? dias.filter((x) => x !== i + 1) : [...dias, i + 1])}>{d}</button>
            ))}
          </div>
        )}
        {tipo === 'semanal' && (
          <div className="mb-5 grid grid-cols-6 gap-1" role="group" aria-label="Vezes por semana">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" className="opcao !px-0 text-center" aria-pressed={vezes === n} onClick={() => setVezes(n)}>{n}</button>
            ))}
          </div>
        )}
        <Grupo titulo="Período do dia">
          {PERIODOS.map(([id, rotulo]) => (
            <button key={id} type="button" className="opcao" aria-pressed={periodo === id} onClick={() => setPeriodo(id)}>{rotulo}</button>
          ))}
        </Grupo>
        <label className="mb-5 block">
          <span className="mb-2 block text-[14px] text-[var(--suave)]">Data de início</span>
          <input type="date" className="campo appearance-none" value={inicio} min={minimo} max={hoje} onChange={(e) => setInicio(e.target.value)} />
        </label>
        {erro && <p role="alert" className="mb-3 text-[15px] text-[var(--vermelho)]">{erro}</p>}
        <button type="submit" className="botao w-full">Guardar</button>
      </form>
    </Folha>
  );
}

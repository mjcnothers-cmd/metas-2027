'use client';

import { useRef, useState } from 'react';
import { MODO_LOCAL, repo } from '@/lib/data';
import { apagarLocal, exportarLocal, importarLocal } from '@/lib/data/local-repo';
import { descarregar } from '@/lib/domain/exportar';
import { hojeISO } from '@/lib/hoje';
import { Cartao } from '@/components/ui';

/** Cópia de segurança (JSON), reposição e eliminação dos dados locais. */
export function DadosClient() {
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [confirmar, setConfirmar] = useState<'apagar' | 'importar' | null>(null);
  const ficheiro = useRef<File | null>(null);
  const [nomeFicheiro, setNomeFicheiro] = useState('');
  const input = useRef<HTMLInputElement>(null);

  async function exportar() {
    setMsg(null);
    try {
      const texto = MODO_LOCAL ? exportarLocal() : JSON.stringify({ versao: 1, exportado_em: new Date().toISOString(), dados: await repo.carregar() }, null, 2);
      descarregar(`metas-copia-${hojeISO()}.json`, texto, 'application/json');
      setMsg({ ok: true, texto: 'Cópia de segurança descarregada.' });
    } catch (e) {
      setMsg({ ok: false, texto: e instanceof Error ? e.message : 'Não foi possível exportar.' });
    }
  }

  async function importar() {
    const f = ficheiro.current;
    setConfirmar(null);
    if (!f) return;
    try {
      importarLocal(await f.text());
      setMsg({ ok: true, texto: 'Dados repostos. A recarregar…' });
      setTimeout(() => location.reload(), 600);
    } catch (e) {
      setMsg({ ok: false, texto: e instanceof Error ? e.message : 'Não foi possível importar.' });
    } finally {
      if (input.current) input.current.value = '';
    }
  }

  return (
    <Cartao titulo="Dados" subtitulo={MODO_LOCAL ? 'Guardados só neste navegador. Faça cópias de segurança regularmente.' : 'Os dados estão na sua conta.'}>
      {MODO_LOCAL && (
        <p className="mb-4 rounded-[14px] bg-[var(--laranja-fundo)] px-4 py-2.5 text-[14px] text-[var(--laranja)]">
          <strong className="font-semibold">Modo local.</strong> Os dados deste dispositivo não aparecem nos outros (iPhone e iPad têm dados separados).
        </p>
      )}
      <div className="flex flex-col gap-2.5">
        <button type="button" className="btn w-full" onClick={exportar}>
          Descarregar cópia de segurança
        </button>
        {MODO_LOCAL && (
          <>
            <input
              ref={input}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label="Ficheiro de cópia de segurança"
              onChange={(e) => {
                ficheiro.current = e.target.files?.[0] ?? null;
                if (ficheiro.current) {
                  setNomeFicheiro(ficheiro.current.name);
                  setConfirmar('importar');
                }
              }}
            />
            <button type="button" className="btn-ghost w-full" onClick={() => input.current?.click()}>
              Repor a partir de cópia…
            </button>
            <button type="button" className="btn-ghost w-full text-[var(--vermelho)]" onClick={() => setConfirmar('apagar')}>
              Apagar todos os dados deste navegador
            </button>
          </>
        )}
        {confirmar && (
          <div className="bloco mt-1 flex flex-col gap-3 p-4" role="alertdialog" aria-label="Confirmar">
            <p className="text-[15px]">
              {confirmar === 'apagar'
                ? 'Todos os objetivos, hábitos, finanças, ETF e tarefas guardados neste navegador serão apagados. Esta ação não pode ser desfeita.'
                : `Os dados atuais deste navegador serão substituídos pelo conteúdo de “${nomeFicheiro}”.`}
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost flex-1" onClick={() => setConfirmar(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn flex-1"
                style={{ background: 'var(--vermelho)' }}
                onClick={() => {
                  if (confirmar === 'importar') return importar();
                  apagarLocal();
                  setConfirmar(null);
                  setMsg({ ok: true, texto: 'Dados apagados. A recarregar…' });
                  setTimeout(() => location.reload(), 600);
                }}
              >
                {confirmar === 'apagar' ? 'Apagar' : 'Repor'}
              </button>
            </div>
          </div>
        )}
        {msg && (
          <p role="status" className="text-[14px]" style={{ color: msg.ok ? 'var(--verde)' : 'var(--vermelho)' }}>
            {msg.texto}
          </p>
        )}
      </div>
    </Cartao>
  );
}

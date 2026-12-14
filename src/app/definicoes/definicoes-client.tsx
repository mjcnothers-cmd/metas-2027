'use client';

import { useEffect, useState } from 'react';
import { repo } from '@/lib/data';
import { Campo, Erro } from '@/components/campos';

export function DefinicoesClient() {
  const [nome, setNome] = useState('');
  const [guardado, setGuardado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    repo.getNome().then(setNome).catch((e) => setErro(e instanceof Error ? e.message : 'Erro'));
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setGuardado(null);
    try {
      await repo.setNome(nome.trim());
      setGuardado('Perfil guardado.');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível guardar.');
    }
  }

  return (
    <form onSubmit={guardar} className="glass flex flex-col gap-3 p-5">
      <h2 className="font-semibold">Perfil</h2>
      <Campo rotulo="Nome" id="nome"><input id="nome" maxLength={80} className="campo" value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
      <div className="flex items-center gap-3">
        <button className="btn" type="submit">Guardar</button>
        {guardado && <span role="status" className="text-sm text-[var(--ok)]">{guardado}</span>}
      </div>
      <Erro texto={erro} />
    </form>
  );
}

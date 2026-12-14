'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

/** Ligação por e-mail (magic link). Sem palavra-passe. */
export function EntrarForm() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const { error } = await supabase().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) setErro(error.message);
    else setEnviado(true);
  }

  return (
    <div className="glass mx-auto mt-16 max-w-md p-6">
      <h1 className="mb-2 text-xl font-semibold">Entrar</h1>
      <p className="mb-4 text-sm text-[var(--muted)]">Enviamos uma ligação de acesso para o seu e-mail. Não é preciso palavra-passe.</p>
      {enviado ? (
        <p>Verifique o seu e-mail e abra a ligação neste dispositivo.</p>
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-3">
          <label className="etiqueta" htmlFor="email">E-mail</label>
          <input id="email" type="email" required className="campo" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <button className="btn" type="submit">Enviar ligação</button>
          {erro && <p className="erro">{erro}</p>}
        </form>
      )}
    </div>
  );
}

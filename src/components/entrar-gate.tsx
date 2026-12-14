'use client';

import { useEffect, useState } from 'react';
import { modoSupabase } from '@/lib/supabase/client';
import { EntrarForm } from './entrar-form';
import { supabase } from '@/lib/supabase/client';

/** Em modo Supabase, só mostra a aplicação com sessão iniciada. Em modo local, mostra sempre. */
export function EntrarGate({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<'a-verificar' | 'entrar' | 'ok'>(modoSupabase ? 'a-verificar' : 'ok');

  useEffect(() => {
    if (!modoSupabase) return;
    supabase().auth.getSession().then(({ data }) => setEstado(data.session ? 'ok' : 'entrar'));
    const { data } = supabase().auth.onAuthStateChange((_e, s) => setEstado(s ? 'ok' : 'entrar'));
    return () => data.subscription.unsubscribe();
  }, []);

  if (estado === 'a-verificar') return <div className="p-6 text-[var(--muted)]">A verificar sessão…</div>;
  if (estado === 'entrar') return <EntrarForm />;
  return <>{children}</>;
}

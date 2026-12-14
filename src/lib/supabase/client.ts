import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const modoSupabase = SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';

let cliente: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!modoSupabase) throw new Error('Supabase não configurado (NEXT_PUBLIC_SUPABASE_URL / ANON_KEY).');
  if (!cliente) cliente = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return cliente;
}

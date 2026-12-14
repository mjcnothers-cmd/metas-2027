import { modoSupabase } from '../supabase/client';
import { localRepo } from './local-repo';
import { supabaseRepo } from './supabase-repo';
import type { Repo } from './repo';

/** Produção: Supabase quando configurado. Caso contrário, modo local de demonstração (sinalizado na interface). */
export const repo: Repo = modoSupabase ? supabaseRepo : localRepo;
export const MODO_LOCAL = !modoSupabase;

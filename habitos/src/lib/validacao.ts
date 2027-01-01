import { z } from 'zod';

const Data = z.iso.date().refine((d) => d >= '2000-01-01');
const Frequencia = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('diaria') }),
  z.object({ tipo: z.literal('dias'), dias: z.array(z.int().min(1).max(7)).min(1) }),
  z.object({ tipo: z.literal('semanal'), vezes: z.int().min(1).max(7) }),
]);
const Regra = z
  .object({
    desde: Data,
    registo: z.enum(['feito', 'contador', 'limite']),
    meta: z.number().min(0),
    unidade: z.string(),
    frequencia: Frequencia,
  })
  .refine((r) => r.registo === 'limite' || r.meta > 0)
  .refine((r) => r.registo !== 'limite' || r.frequencia.tipo !== 'semanal');
const Habito = z.object({
  id: z.string().min(1),
  nome: z.string().min(1),
  icone: z.string(),
  cor: z.enum(['azul', 'laranja', 'amarelo', 'rosa', 'verde']),
  periodo: z.enum(['qualquer', 'manha', 'tarde', 'noite']),
  inicio: Data,
  arquivadoEm: Data.nullable(),
  pausas: z.array(z.object({ de: Data, ate: Data })),
  ordem: z.number(),
  regras: z.array(Regra).min(1),
});

export const EstadoSchema = z.object({
  versao: z.literal(1),
  habitos: z.array(Habito),
  registos: z.record(z.string(), z.record(Data, z.number().min(0))),
});

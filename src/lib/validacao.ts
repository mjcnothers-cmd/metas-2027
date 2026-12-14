// Validação partilhada pelos formulários (e espelhada pelas restrições da base de dados).
import { z } from 'zod';
import { isoDate } from './validacao-base';

export const NovoObjetivoSchema = z
  .object({
    modulo: z.string().min(1, 'Escolha um módulo'),
    titulo: z.string().trim().min(1, 'Indique um título').max(200, 'Máximo de 200 caracteres'),
    tipo: z.enum(['numerico', 'sim_nao']),
    unidade: z.string().trim().max(20, 'Máximo de 20 caracteres'),
    data_inicio: isoDate('Data de início inválida'),
    data_fim: isoDate('Data de fim inválida').nullable(),
    frequencia: z.enum(['diaria', 'semanal', 'mensal', 'anual', 'unica']),
    alvo: z.number({ error: 'Indique um alvo numérico' }).min(0, 'O alvo não pode ser negativo'),
  })
  .refine((o) => !o.data_fim || o.data_fim >= o.data_inicio, {
    message: 'A data de fim tem de ser igual ou posterior ao início',
    path: ['data_fim'],
  });

export const NovoPeriodoSchema = z.object({
  inicio: isoDate('Data de início inválida'),
  frequencia: z.enum(['diaria', 'semanal', 'mensal', 'anual', 'unica']),
  alvo: z.number({ error: 'Indique um alvo numérico' }).min(0, 'O alvo não pode ser negativo'),
});

export const RegistoSchema = z.object({
  data: isoDate('Data inválida'),
  valor: z.number({ error: 'Indique um valor' }).min(0, 'O valor não pode ser negativo'),
  nota: z.string().max(500, 'Máximo de 500 caracteres'),
});

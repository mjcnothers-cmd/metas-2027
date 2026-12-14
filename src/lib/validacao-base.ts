import { z } from 'zod';

/** Data no formato YYYY-MM-DD, real no calendário. */
export const isoDate = (msg: string) =>
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, msg).refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, msg);

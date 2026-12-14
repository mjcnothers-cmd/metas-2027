import { ObjetivosClient } from './objetivos-client';

export const metadata = { title: 'Objetivos · Definições' };

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Objetivos</h1>
        <p className="text-sm text-[var(--muted)]">Crie, edite e arquive objetivos. Altere metas por período sem alterar código. O histórico é mantido.</p>
      </div>
      <ObjetivosClient />
    </div>
  );
}

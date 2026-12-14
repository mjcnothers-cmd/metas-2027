/** Módulo ainda não implementado: mostra apenas o estado, sem dados fictícios. */
export function EmBreve({ titulo, fase, descricao }: { titulo: string; fase: string; descricao: string }) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <div className="glass p-6">
        <span className="tag">{fase}</span>
        <p className="mt-3 text-[var(--muted)]">{descricao}</p>
        <p className="mt-3 text-sm text-[var(--muted)]">Este módulo ainda não tem dados. Não são apresentados valores de exemplo.</p>
      </div>
    </div>
  );
}

/** Módulo ainda não implementado: mostra apenas o estado, sem dados fictícios. */
export function EmBreve({ titulo, fase, descricao }: { titulo: string; fase: string; descricao: string }) {
  return (
    <div>
      <header className="mb-5">
        <h1 className="titulo-ecra">{titulo}</h1>
      </header>
      <section className="cartao p-5 md:p-6">
        <span className="tag" style={{ background: 'var(--azul-fundo)', color: 'var(--azul)' }}>
          {fase}
        </span>
        <p className="mt-4 text-[16px] leading-relaxed">{descricao}</p>
        <p className="subtitulo mt-3">Este módulo ainda não tem dados. Não são apresentados valores de exemplo.</p>
      </section>
    </div>
  );
}

'use client';

const instalada = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** No Safari os dados são à parte dos da app instalada e podem ser apagados pelo sistema. */
export function AvisoInstalar() {
  if (process.env.NEXT_PUBLIC_HTML || instalada()) return null;
  return (
    <p className="mb-4 rounded-[13px] bg-[var(--cartao)] p-4 text-left text-[14px] leading-snug text-[var(--texto)]">
      <b>Instale a app antes de começar:</b> no Safari, toque em Partilhar e em Adicionar ao ecrã principal. Os dados criados no Safari não passam para a app instalada e podem ser apagados pelo iPhone.
    </p>
  );
}

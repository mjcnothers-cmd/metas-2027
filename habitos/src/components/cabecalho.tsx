export function Cabecalho({ titulo }: { titulo: string }) {
  return <header className="mb-4 flex h-[52px] items-center justify-center"><h1 className="text-[18px] font-bold">{titulo}</h1></header>;
}

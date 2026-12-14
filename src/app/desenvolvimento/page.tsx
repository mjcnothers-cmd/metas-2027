import { ModuloClient } from '@/components/modulo-client';

export const metadata = { title: 'Desenvolvimento profissional' };

export default function Page() {
  return (
    <ModuloClient
      config={{
        modulo: 'desenvolvimento',
        titulo: 'Desenvolvimento profissional',
        sobre: 'Carreira e competências',
        item: 'projeto',
        itens: 'projetos',
        exemploItem: 'Estudo da SNC-AP — módulo de consolidação',
        rotuloValor: 'Custo',
        exemploObjetivo: '20 horas de estudo da SNC-AP por mês',
      }}
    />
  );
}

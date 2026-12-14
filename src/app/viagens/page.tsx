import { ModuloClient } from '@/components/modulo-client';

export const metadata = { title: 'Viagens e experiências' };

export default function Page() {
  return (
    <ModuloClient
      config={{
        modulo: 'viagens',
        titulo: 'Viagens e experiências',
        sobre: 'Planeamento e orçamento',
        item: 'viagem',
        itens: 'viagens',
        exemploItem: 'Fim de semana no Porto',
        rotuloValor: 'Orçamento',
        exemploObjetivo: '2 viagens no ano',
      }}
    />
  );
}

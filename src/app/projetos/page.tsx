import { ModuloClient } from '@/components/modulo-client';

export const metadata = { title: 'Hobbies e projetos pessoais' };

export default function Page() {
  return (
    <ModuloClient
      config={{
        modulo: 'projetos',
        titulo: 'Hobbies e projetos pessoais',
        sobre: 'Projetos com etapas e custos',
        item: 'projeto',
        itens: 'projetos',
        exemploItem: 'Restaurar a bicicleta',
        rotuloValor: 'Custo',
        exemploObjetivo: '10 horas por mês em projetos pessoais',
      }}
    />
  );
}

import { ModuloClient } from '@/components/modulo-client';

export const metadata = { title: 'Formação e desenvolvimento' };

export default function Page() {
  return (
    <ModuloClient
      config={{
        modulo: 'formacao',
        titulo: 'Formação e desenvolvimento',
        sobre: 'Cursos, estudo, leitura e carreira',
        item: 'curso ou livro',
        itens: 'cursos e livros',
        exemploItem: 'Curso de Excel avançado ou estudo da SNC-AP',
        rotuloValor: 'Custo',
        exemploObjetivo: 'Ler 2 livros por mês',
      }}
    />
  );
}

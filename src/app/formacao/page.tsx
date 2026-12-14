import { ModuloClient } from '@/components/modulo-client';

export const metadata = { title: 'Formação e aprendizagem' };

export default function Page() {
  return (
    <ModuloClient
      config={{
        modulo: 'formacao',
        titulo: 'Formação e aprendizagem',
        sobre: 'Cursos, línguas e leitura',
        item: 'curso ou livro',
        itens: 'cursos e livros',
        exemploItem: 'Curso de Excel avançado',
        rotuloValor: 'Custo',
        exemploObjetivo: 'Ler 2 livros por mês',
      }}
    />
  );
}

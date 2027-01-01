# Hábitos

App pessoal para iPhone: registo de hábitos diários, sequências e taxas de cumprimento. Independente da Metas 2027, na raiz do repositório.

## Dados
Ficam só no equipamento (`localStorage`, chave `habitos-v1`). Apagar a app apaga os dados: usar Definições › Descarregar cópia.

## Correr
```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build   # site estático em out/, com sw.js para uso sem internet
```

## Ficheiro único
`npm run html` gera `habitos.html`, a app inteira num só ficheiro, para abrir no navegador de um computador. Os dados ficam nesse navegador. No iPhone, a pré-visualização de ficheiros não garante que os dados fiquem guardados.

## Instalar no iPhone
Depois de publicada: abrir no Safari › Partilhar › Adicionar ao ecrã principal.

## Estrutura
- `src/lib/`: datas, regras, estatísticas e armazenamento, sem dependências da interface e com testes.
- `src/components/`: ecrãs e componentes.
- `scripts/gerar-sw.mjs`: gera o service worker depois do build.

O desenho está em `../docs/superpowers/specs/2026-12-30-habitos-design.md`.

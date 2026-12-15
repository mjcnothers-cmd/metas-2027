# Metas 2027

Aplicação pessoal de gestão: objetivos anuais, finanças e ETF, saúde e hábitos, planeador com calendário anual e férias, formação, viagens e projetos. Pensada para iPad e iPhone (PWA instalável) e computador.

## Privacidade

- Os dados ficam **apenas no dispositivo** (armazenamento local do navegador). Não há servidor de dados, contas nem sincronização.
- O alojamento (Vercel) serve apenas os ficheiros da aplicação; não recebe nem guarda dados.
- iPhone e iPad têm dados separados. Para passar dados ou guardar cópias: Definições › Dados › Descarregar cópia de segurança (JSON) e Repor a partir de cópia.

## Arquitetura

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS.
- **Dados:** `src/lib/data/` expõe uma interface única (`Repo`), implementada em `local-repo.ts` (localStorage).
- **Regras de domínio:** `src/lib/domain/` (períodos, progresso, finanças, ETF, poupança, tarefas, calendário, férias, execução anual). Sem dependências de interface, testadas com Vitest.

### Regras importantes

- Registos de objetivos, saldos e movimentos são só de acrescentar. Uma correção cria um novo registo com `substitui_id`.
- Alterações a objetivos e períodos ficam no histórico de auditoria.
- Objetivos com registos não se eliminam: arquivam-se.
- Transferências entre contas próprias não contam como receitas nem despesas.

## Como correr

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # testes unitários do domínio
npm run build        # build de produção
```

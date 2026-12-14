# Metas 2027

Aplicação de gestão pessoal: objetivos anuais, finanças, hábitos, planeador, desenvolvimento profissional, viagens e projetos. Pensada para computador, iPad (Safari, PWA) e telemóvel.

## Estado atual (fase 1 — estrutura)

- Navegação com os 10 módulos.
- Definições → Objetivos: criar, editar, arquivar, eliminar (só sem registos), metas por período (ex.: 3 → 4 treinos por semana a partir de uma data), registos, correções e histórico de alterações.
- Dashboard com progresso das janelas atuais e objetivos próximos do prazo, sem valores de exemplo.
- Esquema Supabase com RLS, histórico imutável e auditoria, testado num Postgres real.
- Módulos de finanças, hábitos, planeador e restantes: placeholders até às fases 2–4.

## Arquitetura

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS.
- **Dados:** Supabase (Postgres, Auth, Storage). `src/lib/data/` expõe uma interface única (`Repo`).
  - `supabase-repo.ts`: produção.
  - `local-repo.ts`: modo local de demonstração, sinalizado na interface. Não é o modo de produção.
- **Regras de domínio:** `src/lib/domain/` (períodos, progresso, sequências, património, simulador). Sem dependências de interface, testadas com Vitest.
- **Base de dados:** `supabase/migrations/` (esquema e operações atómicas). `supabase/tests/` (testes de RLS, imutabilidade e auditoria).

### Regras importantes

- Registos de objetivos, saldos e movimentos são só de acrescentar. Uma correção cria um novo registo com `substitui_id`.
- Alterações a objetivos e períodos ficam em `audit_log`.
- Objetivos com registos não se eliminam: arquivam-se.
- Transferências entre contas próprias não contam como receitas nem despesas.
- O património líquido é ativos menos passivos, com o último saldo válido até à data de referência.

## Como correr

```bash
npm install
npm run dev          # modo local de demonstração, em http://localhost:3000
npm test             # testes unitários do domínio
npm run build        # build de produção
```

### Ligar ao Supabase (produção)

1. Crie um projeto em supabase.com.
2. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. No SQL Editor do Supabase, execute por ordem `supabase/migrations/0001_init.sql` e `supabase/migrations/0002_operacoes.sql`.
4. Em Authentication → URL Configuration, defina o URL do site (e o URL de redirecionamento) para o endereço onde a aplicação for publicada.
5. Reinicie a aplicação. Ao abrir, pede-se o e-mail para receber a ligação de acesso.

### Testar a base de dados

Precisa de um Postgres local, por exemplo:

```bash
docker run -d -e POSTGRES_PASSWORD=pw -p 55432:5432 postgres:16-alpine
PGPASSWORD=pw PGPORT=55432 npm run test:db
```

O script simula `auth.uid()` e os papéis do Supabase, para testar o RLS fora da plataforma.

## Pendente

- Publicação em HTTPS, necessária para instalar a app no iPad (ecrã principal).
- Testes em Safari real no iPad mini 6 (até agora apenas em emulação).
- Migração dos dados do ficheiro HTML anterior (exportação JSON).
- Fases 2 a 5 (ver plano de implementação).

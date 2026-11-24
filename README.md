# Barbearia Rodrigues

Sistema completo de gestão para barbearia: site público, agendamento online (a partir da Fase 2),
painel administrativo, controle financeiro, caixa, estoque, vendas, clientes, barbeiros,
comissões, relatórios e experiência PWA.

> Nome, identidade visual e dados comerciais são 100% editáveis em **Configurações** — "Barbearia
> Rodrigues" é apenas o ponto de partida.

Este repositório é desenvolvido por fases (ver `docs/PROJECT_PROGRESS.md`). Cada fase entrega
funcionalidade real, conectada ao banco de dados — nada de dados fictícios ou telas decorativas.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Query |
| Backend | NestJS 12 (ESM), TypeScript, Zod, `@nestjs/authentication` + `@nestjs/authorization` |
| Banco de dados | PostgreSQL 16, Prisma ORM 7 (driver adapter `pg`) |
| Infraestrutura | Docker Compose (Postgres + Redis), Redis reservado para filas/cache (Fase 7+) |

## Estrutura

```
/Barber-Pro
  /apps
    /web   → Next.js (site público + painel administrativo)
    /api   → NestJS (API REST)
  /docs    → Documentação do projeto
  docker-compose.yml
```

## Pré-requisitos

- Node.js 20+ (desenvolvido com Node 24)
- Docker Desktop (Postgres + Redis)

## Como rodar localmente

1. **Instalar dependências** (na raiz — é um monorepo com npm workspaces):
   ```bash
   npm install
   ```

2. **Subir banco de dados e cache**:
   ```bash
   docker compose up -d postgres redis
   ```
   > Se as portas padrão (5432/6379) já estiverem em uso na sua máquina, o `docker-compose.yml`
   > já mapeia para `5434`/`6380` no host para evitar conflito. Ajuste em `.env` (raiz) se
   > necessário — copie de `.env.example`.

3. **Configurar variáveis de ambiente**:
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```
   Gere um segredo JWT de produção com `openssl rand -base64 32` e ajuste `JWT_ACCESS_SECRET`.

4. **Rodar as migrations e o seed inicial** (cria papéis, permissões e um usuário administrador):
   ```bash
   npm run prisma:migrate -w api
   npm run prisma:seed -w api
   ```
   O seed imprime a senha inicial do administrador no terminal — troque-a no primeiro acesso.

5. **Subir a API e o site**:
   ```bash
   npm run dev:api   # http://localhost:3333  (Swagger em /docs)
   npm run dev:web   # http://localhost:3000
   ```

6. Acesse `http://localhost:3000` (site público) e `http://localhost:3000/admin/login`
   (painel administrativo).

## Documentação

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — decisões de arquitetura
- [docs/DATABASE.md](docs/DATABASE.md) — modelagem do banco de dados
- [docs/BUSINESS_RULES.md](docs/BUSINESS_RULES.md) — regras de negócio
- [docs/API.md](docs/API.md) — endpoints disponíveis
- [docs/SECURITY.md](docs/SECURITY.md) — segurança e LGPD
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — implantação
- [docs/TESTING.md](docs/TESTING.md) — estratégia de testes
- [docs/PROJECT_PROGRESS.md](docs/PROJECT_PROGRESS.md) — progresso por fase

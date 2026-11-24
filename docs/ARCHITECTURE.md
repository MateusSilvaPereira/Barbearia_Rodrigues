# Arquitetura

## Visão geral

Monorepo com dois aplicativos independentes que compartilham o mesmo banco de dados através da
API:

```
apps/web  — Next.js (App Router). Site público + painel administrativo + área do barbeiro.
apps/api  — NestJS (ESM). API REST, regras de negócio, autenticação/autorização, Prisma.
```

Os dois se comunicam só por HTTP (`NEXT_PUBLIC_API_URL`), sem acesso direto do frontend ao banco.

## Por que essa stack

- **Next.js App Router**: um único código para o site público (SEO) e o painel administrativo
  (SPA autenticado), com Server Components onde ajuda (ex.: home pública) e Client Components
  onde há estado/autenticação (painel).
- **Cache Components (PPR) desligado de propósito** (`next.config.ts`): este é um sistema
  transacional (agenda, caixa, estoque), não um site de conteúdo estático. O modelo clássico do
  Next (fetch sem cache por padrão) evita ter que anotar `"use cache"`/`<Suspense>` em cada leitura
  dinâmica e reduz o risco de servir dado desatualizado em telas administrativas.
- **NestJS 12 (ESM)**: módulos isolados por domínio, DI, guards para autenticação/autorização,
  Swagger automático.
- **`@nestjs/authentication` + `@nestjs/authorization`** em vez de Passport+JWT manual: hashing de
  senha por *scrypt* com tempo constante (evita enumeração de e-mails), emissão/rotação de refresh
  tokens com detecção de reuso, e um guard de autorização que **nega por padrão** qualquer rota sem
  política declarada — alinhado à exigência de "permissões verificadas no backend em cada
  operação" (seção 23 do briefing).
- **Prisma ORM 7 + driver adapter (`@prisma/adapter-pg`)**: schema único em
  `apps/api/prisma/schema.prisma`, cliente gerado em `apps/api/src/generated/prisma` (gerado,
  nunca comitar — ver `.gitignore`).
- **Zod** para validação de entrada (`@Body({ schema })`), em vez de DTOs com `class-validator`:
  menos boilerplate, tipagem inferida automaticamente.

## Autenticação (como funciona)

1. `POST /auth/login` valida e-mail/senha (`PasswordHasher.verify`, resistente a *timing attack*)
   e devolve `accessToken` (JWT, 15 min) + `refreshToken` (rotativo).
2. O frontend guarda a sessão no `zustand` (`localStorage`, chave `barbearia-auth`) e injeta
   `Authorization: Bearer <token>` em toda chamada (`src/lib/api-client.ts`).
3. Em um 401, o client tenta `POST /auth/refresh` uma vez antes de desistir e limpar a sessão.
4. No backend, cada rota protegida passa por dois guards globais: autenticação (quem é você) e
   autorização (`@Can(Policy, 'ability')` — o que você pode fazer). Papéis e permissões vêm do
   banco (`roles`, `permissions`, `user_roles`, `role_permissions`), carregados a cada requisição
   — trocar o papel de alguém tem efeito imediato, sem esperar o token expirar.

## Autorização (RBAC)

Papéis fixos no sistema (editáveis via seed/admin, não hardcoded no código de negócio):
`ADMIN`, `MANAGER`, `RECEPTIONIST`, `BARBER`, `FINANCE`, `STOCKIST`, `CUSTOMER`
(`apps/api/src/common/roles.ts`).

Cada módulo define sua própria *policy* (`@nestjs/authorization`), ex.:
`apps/api/src/users/users.policy.ts`. `ADMIN` tem bypass total via `before()`; os demais papéis
são checados por habilidade (`manage`, `viewSelf`, etc.).

## Limitações conhecidas desta fase

- Sessões/refresh tokens do `@nestjs/authentication` ficam **em memória** no processo da API
  (perdidos a cada reinício). Antes de produção, plugar um *store* persistido
  (`AuthenticationStorage.registerSource`) — ver `docs/SECURITY.md`.
- Não há pacote `packages/types` compartilhado ainda: os tipos de resposta da API são duplicados
  manualmente no frontend (`src/lib/api/*.ts`). Extrair para um pacote compartilhado quando o
  número de endpoints crescer.

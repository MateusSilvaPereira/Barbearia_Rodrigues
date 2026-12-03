# Implantação

> Esta fase (Fase 1) cobre apenas o ambiente local de desenvolvimento. Este documento registra o
> que muda para produção; CI/CD (GitHub Actions) e deploy automatizado entram na Fase 8.

## Build de produção

```bash
# API
cd apps/api
npm run build          # gera dist/
npm run prisma:deploy  # aplica migrations pendentes (NUNCA usar `migrate dev` em produção)
node dist/main.js

# Web
cd apps/web
npm run build
npm run start
```

## Variáveis de ambiente obrigatórias em produção

API (`apps/api/.env` ou variáveis do ambiente de hospedagem):

- `DATABASE_URL` — string de conexão do Postgres de produção.
- `JWT_ACCESS_SECRET` — segredo de 32+ bytes **diferente** do usado em desenvolvimento
  (`openssl rand -base64 32`).
- `CORS_ORIGIN` — domínio real do site público (ex.: `https://barbeariarodrigues.com.br`).
- `NODE_ENV=production` — ativa as validações de produção do `@nestjs/authentication` (recusa
  iniciar com stores de sessão em memória; ver `docs/SECURITY.md`).
- `REDIS_URL` — necessário a partir da Fase 7 (filas de notificação).

Web (`apps/web/.env.local` ou variáveis do ambiente de hospedagem):

- `NEXT_PUBLIC_API_URL` — URL pública da API.

## Banco de dados

- Rodar `prisma migrate deploy` (não `migrate dev`) como parte do pipeline de deploy, antes de
  subir a nova versão da API.
- Configurar backup automático do Postgres no provedor de hospedagem/infraestrutura.

## Checklist antes de ir ao ar

- [ ] HTTPS configurado (certificado válido no domínio público) — a maioria dos provedores
      gerenciados (Vercel, Render) já fazem isso automaticamente.
- [ ] `JWT_ACCESS_SECRET` de produção gerado e armazenado em um gerenciador de segredos (nunca no
      repositório).
- [x] Store persistido de refresh token plugado (`PrismaRefreshTokenStore`, ver `docs/SECURITY.md`)
      — `NODE_ENV=production` já inicia normalmente.
- [ ] Backup do banco de dados configurado e testado (restauração).
- [ ] `docker compose` substituído por infraestrutura gerenciada (ou Postgres/Redis gerenciados).
- [ ] Testes críticos (Fase 8) rodando no pipeline de CI.

## Deploy gratuito (Vercel + Render + Neon)

Stack recomendada para um primeiro deploy sem custo (ver `apps/api/Dockerfile` e `render.yaml`):

| Camada | Serviço | Plano gratuito |
| --- | --- | --- |
| Banco (Postgres) | [Neon](https://neon.tech) | Sim, permanente, sem cartão |
| API (NestJS) | [Render](https://render.com) | Sim, "dorme" após 15 min sem uso (cold start ~30-60s na próxima visita) |
| Site (Next.js) | [Vercel](https://vercel.com) | Sim, permanente, sem cartão |

Passo a passo:

1. **Neon**: criar conta → novo projeto → copiar a *connection string* (`postgresql://...`). Usar
   exatamente essa URL em `DATABASE_URL` no Render (não precisa do parâmetro `?schema=public` do
   Docker local).
2. **Render**: criar conta (pode conectar com GitHub) → "New Web Service" → conectar o repositório
   → Render detecta `render.yaml` na raiz (Blueprint) e já sugere as variáveis de ambiente; preencher:
   - `DATABASE_URL` (da Neon)
   - `JWT_ACCESS_SECRET` (gerar com `openssl rand -base64 32`, nunca reaproveitar o de dev)
   - `CORS_ORIGIN` (a URL que a Vercel vai dar ao site, ex.: `https://barbearia-rodrigues.vercel.app`)
   - `NODE_ENV=production`
   O build roda `prisma migrate deploy` automaticamente antes de subir (ver `render.yaml`).
3. **Seed inicial** (cria o usuário admin): no painel do Render, aba "Shell" do serviço, rodar
   `npm run prisma:seed -w api` uma única vez (ou rodar localmente apontando `DATABASE_URL` para a
   Neon).
4. **Vercel**: criar conta → "Add New Project" → importar o repositório → em "Root Directory"
   escolher `apps/web` → variável de ambiente `NEXT_PUBLIC_API_URL` apontando para a URL pública
   que o Render deu à API (ex.: `https://barbearia-rodrigues-api.onrender.com`).
5. Depois que a API tiver uma URL definitiva, voltar no Render e ajustar `CORS_ORIGIN` para o
   domínio real que a Vercel deu ao site (evita erro de CORS no navegador).

**Limitação conhecida do plano gratuito do Render**: o serviço "dorme" após 15 minutos sem
requisições e demora para acordar na primeira visita seguinte — isso também desloga quem estava
com a aba aberta nesse intervalo (o access token de 15 min expira e o refresh token, agora
persistido no Postgres, continua válido — então um simples F5 resolve, sem precisar logar de
novo).

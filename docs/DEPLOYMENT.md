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

- [ ] HTTPS configurado (certificado válido no domínio público).
- [ ] `JWT_ACCESS_SECRET` de produção gerado e armazenado em um gerenciador de segredos (nunca no
      repositório).
- [ ] Store persistido de sessão/refresh token plugado (ver `docs/SECURITY.md`).
- [ ] Backup do banco de dados configurado e testado (restauração).
- [ ] `docker compose` substituído por infraestrutura gerenciada (ou Postgres/Redis gerenciados).
- [ ] Testes críticos (Fase 8) rodando no pipeline de CI.

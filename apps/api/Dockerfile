# Dockerfile da API (NestJS). Construído a partir da RAIZ do monorepo — o contexto de build
# precisa ser a raiz do repositório (`docker build -f apps/api/Dockerfile .`), não `apps/api/`,
# porque é um monorepo com npm workspaces: o `package-lock.json` e boa parte do `node_modules`
# ficam na raiz. O Render já faz isso automaticamente a partir de `render.yaml`.

FROM node:22-alpine AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci

FROM deps AS build
COPY apps/api apps/api
RUN npm run prisma:generate -w api
RUN npm run build -w api
RUN npm prune --omit=dev
# O npm workspaces as vezes resolve tudo so no node_modules raiz (sem pasta por workspace) e as
# vezes mantem uma pasta separada por workspace (quando ha conflito de versao) - depende de como o
# lockfile ficou resolvido. Garante que a pasta exista (mesmo vazia) para o COPY abaixo nunca falhar.
RUN mkdir -p apps/api/node_modules

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /repo/apps/api/dist ./apps/api/dist
COPY --from=build /repo/apps/api/prisma ./apps/api/prisma
COPY --from=build /repo/apps/api/prisma.config.ts ./apps/api/prisma.config.ts
COPY --from=build /repo/apps/api/package.json ./apps/api/package.json
COPY package.json ./package.json

EXPOSE 3333
WORKDIR /repo/apps/api
# `prisma migrate deploy` (nunca `migrate dev`) aplica as migrations pendentes antes de cada boot —
# seguro mesmo que já estejam todas aplicadas (é idempotente).
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]

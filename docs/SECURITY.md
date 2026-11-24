# Segurança e LGPD

## Implementado (Fase 1)

- **Senhas**: hash *scrypt* (`PasswordHasher` do `@nestjs/authentication`), nunca texto plano,
  nunca retornado em nenhuma resposta da API.
- **Resistência a enumeração de e-mail**: login compara contra um hash "dummy" quando o e-mail não
  existe, para que o tempo de resposta não revele se a conta existe.
- **Tokens**: JWT de acesso de curta duração (15 min) + refresh token rotativo; reutilizar um
  refresh token já trocado é tratado como possível roubo (revoga toda a família de tokens daquela
  sessão).
- **RBAC server-side**: permissões checadas no backend em cada rota (guard de autorização nega por
  padrão) — nunca apenas escondendo botão no frontend.
- **Rate limiting**: `@nestjs/throttler` (120 req/min por IP, global) — mitiga força bruta básica.
  Para produção, considerar um limite mais agressivo e dedicado nas rotas de login/refresh.
- **CORS**: restrito à origem configurada em `CORS_ORIGIN` (não usa `origin: true`/wildcard).
- **Validação de entrada**: todo corpo de requisição validado por schema Zod antes de chegar ao
  serviço (`StandardSchemaValidationPipe` global).
- **Segredos via variável de ambiente**: `.env` nunca commitado (`.gitignore`); `.env.example` sem
  valores reais.

## Pendente antes de produção

- **Persistir sessões/refresh tokens**: hoje vivem em memória no processo da API
  (`AuthenticationStorage` padrão) — um restart derruba todas as sessões, e múltiplas instâncias da
  API não compartilhariam o estado. Implementar um *store* no Postgres/Redis
  (`AuthenticationStorage.registerSource`) antes de rodar mais de uma instância ou em produção.
  Com `NODE_ENV=production`, o pacote **recusa iniciar** em modo memória — isso é esperado e serve
  de lembrete.
- **HTTPS obrigatório**: configurar no proxy/load balancer do ambiente de produção (Nginx, Caddy,
  ou o balanceador do provedor de hospedagem).
- **MFA para administradores** (`@nestjs/authentication` já suporta TOTP) — não implementado nesta
  fase.
- **Auditoria de acessos sensíveis**: a tabela `AuditLog` existe no schema; popular
  sistematicamente a partir da Fase 4 (financeiro, estoque, permissões).
- **Login de cliente por telefone sem verificação (Fase 3)**: o cadastro/login do cliente usa
  telefone + senha, sem confirmação por SMS/WhatsApp (ainda não há integração de envio — essa é a
  Fase 7). Isso significa que, hoje, qualquer pessoa pode criar uma conta alegando ser dona de um
  número de telefone. O e-mail é opcional e, quando ausente, a API gera um e-mail sintético
  (`cliente-<telefone>@clientes.barbeariarodrigues.local`) só para satisfazer a unicidade da
  tabela `User` — nunca usado para contato. Antes de produção, considerar verificação do telefone
  (SMS/WhatsApp OTP) assim que a integração de notificações existir.
- **Backups do banco**: configurar rotina de backup do Postgres no ambiente de produção (fora do
  escopo deste repositório de aplicação).
- **Upload de arquivos**: quando implementado (Fase 5+: comprovantes, fotos de produto/barbeiro),
  limitar tipo e tamanho de arquivo e validar no servidor (ver `Attachment` no schema).

## LGPD

- **Dados pessoais tratados**: nome, e-mail, telefone, data de nascimento (clientes); dados de
  conta (equipe). Nenhum dado de pagamento (cartão) é armazenado pela aplicação — a integração com
  gateway de pagamento (Fase 4) deve usar tokenização do próprio provedor.
- **Observações internas de clientes** (`Customer.notes`) nunca são expostas ao próprio cliente —
  reforçar isso explicitamente nos endpoints da Fase 3 (retornar DTO sem o campo para o papel
  `CUSTOMER`).
- **Pendente**: fluxo de solicitação de acesso/exclusão de dados do titular, política de retenção
  por tipo de dado, e página de política de privacidade no site público — a implementar junto da
  Fase 3 (CRM) e Fase 8 (produção).

## Vulnerabilidades de dependências conhecidas (dev-only)

`npm audit` na raiz aponta duas advisories transitivas, ambas em ferramentas de desenvolvimento,
sem caminho de exploração via a aplicação em execução:

- `effect` (via `@prisma/config`, usado apenas pela CLI do Prisma em tempo de build/migração).
- `minimatch` (via dependências de CLI do `shadcn`, usado apenas ao adicionar componentes).

Reavaliar a cada atualização de dependências (`npm audit` na raiz).

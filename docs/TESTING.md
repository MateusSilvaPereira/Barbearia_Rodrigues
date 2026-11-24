# Testes

## O que foi validado na Fase 1 (manual, ponta a ponta)

Rodando a API (Postgres real, Docker) e o site (`npm run dev:api` + `npm run dev:web`) e dirigindo
um navegador real (Playwright) contra o ambiente local:

1. Login real (`POST /auth/login`) com o usuário administrador criado pelo seed — token emitido,
   sessão persistida no navegador.
2. `GET /users/me` com token → retorna o usuário; sem token → **401**.
3. `GET /business-settings` sem autenticação → **200** (rota pública).
4. `GET /users` com usuário `ADMIN` → lista usuários (política de autorização permitindo).
5. Criar usuário com e-mail duplicado → **409**, não 500.
6. Painel administrativo: acessar `/admin` sem sessão → redireciona para `/admin/login`.
7. Editar e salvar Configurações da barbearia pela UI → persiste no banco (confirmado com reload
   de página, sem cache).
8. Layout responsivo testado em viewport mobile (390×844) e desktop (1280×800) — navegação inferior
   no mobile, barra lateral no desktop, sem estouro de rolagem horizontal.

Esses fluxos não são apenas "a tela abriu": cada um foi validado contra o banco de dados real via
chamadas de API reais.

## Dívida de testes automatizados (a fechar nas próximas fases)

A API usa Vitest (`npm test -w api`, `npm run test:e2e -w api`); o scaffold inicial do NestJS já
inclui a configuração. Ainda faltam, e devem ser adicionados **junto com cada funcionalidade**, não
depois:

- Testes unitários das regras de negócio críticas (disponibilidade de agenda, cálculo de
  comissão, fechamento de caixa) assim que cada módulo for implementado.
- Testes de integração para transações multi-tabela (ex.: finalizar venda → baixa de estoque +
  comissão + receita, tudo ou nada).
- Testes E2E dos 17 cenários obrigatórios listados no briefing original (seção 29), à medida que
  cada fluxo for implementado — não faz sentido escrevê-los antes do módulo existir.
- Testes de concorrência para os pontos sensíveis (dois clientes reservando o mesmo horário, duas
  requisições fechando a mesma comanda).

## Convenção

- Rodar `npm run build` (API e Web) antes de considerar uma fase concluída — erro de TypeScript
  bloqueia o build por design (Fase 1 usa isso como primeira rede de segurança).
- Testar o fluxo no navegador (Playwright ou manual) sempre que houver mudança de UI, antes de
  declarar a tarefa concluída — ver critério em `docs/PROJECT_PROGRESS.md`.

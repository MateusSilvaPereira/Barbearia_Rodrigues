# Progresso do projeto

Atualizado em: 2026-11-23 (Fase 5 concluída).

## Fase 1 — Fundação ✅ concluída

- [x] Estrutura do monorepo (`apps/web`, `apps/api`, npm workspaces).
- [x] Next.js 16 + TypeScript + Tailwind v4 + shadcn/ui configurados.
- [x] NestJS 12 (ESM) configurado, com Swagger em `/docs`.
- [x] Docker Compose (PostgreSQL 16 + Redis 7).
- [x] Modelagem completa do banco de dados (todas as entidades do briefing, ver `DATABASE.md`) e
      migration inicial aplicada.
- [x] Autenticação real (login, refresh, logout) com `@nestjs/authentication`.
- [x] Autorização real (RBAC server-side, nega por padrão) com `@nestjs/authorization`.
- [x] Módulo de usuários da equipe (listar/criar, papéis).
- [x] Módulo de configurações da barbearia (editável, alimenta o site público).
- [x] Design system: paleta de cores da identidade visual, tema escuro/claro, componentes
      shadcn/ui padronizados, Lucide Icons.
- [x] Navegação responsiva: barra lateral (desktop) + navegação inferior (mobile) com os 20 módulos
      do painel — implementados aparecem navegáveis, os demais aparecem com "Em breve" (sem links
      falsos).
- [x] Site público (home) consumindo dados reais do backend.
- [x] Documentação inicial (este conjunto de arquivos em `docs/`).
- [x] Validado ponta a ponta em navegador real (Playwright): login, proteção de rota, CRUD de
      configurações persistindo no banco, responsividade mobile/desktop. Sem erros de console.

**Build**: `npm run build -w api` e `npm run build -w web` passam sem erros.

### Limitações conhecidas desta fase (ver `SECURITY.md`/`ARCHITECTURE.md`)

- Sessões/refresh tokens em memória (não sobrevivem a restart da API).
- PWA (manifest, service worker, instalação) ainda não implementado — chega na Fase 8, incluindo o
  convite de instalação pensado para aparecer de forma discreta após o cliente já estar navegando
  no site, nunca como uma tela obrigatória antes do conteúdo.
- Sem testes automatizados ainda (validação desta fase foi manual/E2E dirigido por navegador).

## Fase 2 — Agendamento ✅ concluída

- [x] Serviços: categorias + catálogo (preço, duração, intervalo, status, visibilidade online),
      CRUD completo no painel (`/admin/servicos`).
- [x] Barbeiros: cadastro (cria também o usuário de acesso com papel `BARBER`), jornada semanal
      por dia, folgas/férias/bloqueios, serviços habilitados por barbeiro (`/admin/barbeiros`).
- [x] Disponibilidade: cálculo real de horários livres considerando jornada, folgas, agendamentos
      existentes, antecedência mínima e horizonte máximo — com conversão de fuso horário correta
      (`America/Sao_Paulo`, testada explicitamente).
- [x] **Proteção real contra concorrência**: constraint de exclusão no PostgreSQL impede dois
      agendamentos sobrepostos para o mesmo barbeiro, mesmo sob requisições simultâneas — testado
      forçando o conflito via API (segunda reserva recebe 409 e desaparece da disponibilidade).
- [x] Agendamento público (`/agendar`): fluxo completo serviço → profissional (ou "qualquer") →
      data/horário → dados do cliente → confirmação, identificando o cliente pelo telefone.
- [x] Agenda administrativa (`/admin/agenda`): visão por dia, filtro por barbeiro ou "todos",
      criação manual de agendamento (com opção de encaixe), remarcação, cancelamento e transições
      de status (confirmado → aguardando → em atendimento → concluído / não compareceu).
- [x] Fila de espera (`/admin/fila-espera`): adicionar cliente sem agendamento, posição e espera
      estimada, iniciar/concluir/remover.
- [x] Navegação atualizada: Agenda, Fila de Espera, Barbeiros e Serviços saem de "Em breve" para
      módulos navegáveis reais.
- [x] Validado ponta a ponta em navegador real (Playwright): agendamento público completo,
      aparecimento imediato na agenda administrativa, edição de jornada/serviços do barbeiro,
      fila de espera. Sem erros de console.

**Build**: `npm run build -w api` e `npm run build -w web` seguem passando sem erros.

### Limitações conhecidas desta fase

- Cliente cancelar/remarcar sozinho dependia de login do cliente — **resolvido na Fase 3**.
- Fuso horário tratado como fixo (`America/Sao_Paulo`, UTC‑3, sem DST — correto para o Brasil desde
  2019); a conversão usa `date-fns-tz` corretamente para qualquer fuso IANA, mas a UI assume este
  fuso como o da barbearia.
- Disponibilidade é calculada por dia (não por intervalo de datas de uma vez) — suficiente para o
  fluxo atual, mas uma futura visão "próximos 7 dias" exigiria N chamadas ou um novo endpoint.

## Fase 3 — Clientes e atendimentos ✅ concluída

- [x] CRM de clientes (`/admin/clientes`): busca por nome/telefone, segmentação (frequentes,
      inativos há 90+ dias, aniversariantes do mês), perfil com estatísticas reais (visitas
      concluídas, total gasto, ticket médio calculados a partir das comandas), observações
      internas e preferências editáveis — nunca expostas ao próprio cliente.
- [x] Login e cadastro do cliente (`/conta/login`, `/conta/cadastro`) por telefone + senha,
      reaproveitando o cadastro criado durante um agendamento por telefone.
- [x] Autoatendimento do cliente (`/conta`): perfil, histórico de agendamentos, e cancelamento do
      próprio agendamento (enquanto ainda não iniciado) — validado com teste de que um cliente
      recebe 403 ao tentar cancelar o agendamento de outro.
- [x] Atendimentos/Comandas (`/admin/atendimentos`): iniciar a partir de um agendamento confirmado
      ou de um registro da fila de espera, adicionar serviços à comanda, cancelar item com
      justificativa, concluir (sincroniza o agendamento para `COMPLETED`) ou cancelar a comanda
      inteira (cancela o agendamento junto).
- [x] Navegação atualizada: Clientes e Atendimentos saem de "Em breve" para módulos navegáveis.
- [x] Validado ponta a ponta em navegador real (Playwright): cadastro de cliente → agendamento →
      autocancelamento; equipe iniciando atendimento pela agenda do dia, adicionando serviço e
      concluindo a comanda com total calculado corretamente. Sem erros de console.

**Build**: `npm run build -w api` e `npm run build -w web` seguem passando sem erros.

### Limitações conhecidas desta fase

- Login de cliente é por telefone+senha, sem verificação por SMS/WhatsApp (a integração de envio
  é da Fase 7) — ver `docs/SECURITY.md`.
- Comanda concluída ainda não gera venda/pagamento (`Sale`/`Payment`) — isso é a Fase 4 (PDV). O
  valor total já é calculado corretamente a partir dos itens, pronto para ser faturado.
- ~~Comanda só aceita itens de serviço~~ — resolvido na Fase 5: comanda aceita produtos do catálogo,
  com validação de estoque no momento da inclusão.
- Não há ainda uma interface dedicada e simplificada "do barbeiro" (seção C do briefing original);
  barbeiros usam as mesmas telas administrativas (Agenda, Atendimentos), já restritas por permissão
  ao que lhes compete.

## Fase 4 — Vendas e financeiro ✅ concluída

- [x] Formas de pagamento (`/payment-methods`, semeadas: Dinheiro, Pix, Débito, Crédito).
- [x] Caixa (`/admin/caixa`): abrir (com saldo inicial), sangria/suprimento, fechar informando o
      valor contado (calcula a diferença contra o esperado), histórico de movimentações. Só um
      caixa aberto por vez.
- [x] Vendas/PDV (`/admin/vendas`): faturar uma comanda concluída da Fase 3 (com desconto, gorjeta
      e pagamento dividido entre formas), ou lançar uma venda direta sem comanda. Cancelamento de
      venda com estorno automático no caixa (quando ainda aberto).
- [x] Despesas (`/admin/despesas`): cadastro com categoria e vencimento, pagamento com opção de
      debitar do caixa aberto, status calculado (`isOverdue`).
- [x] Financeiro (`/admin/financeiro`): resumo gerencial do período (faturamento bruto/líquido,
      descontos, gorjetas, despesas pagas/pendentes, resultado operacional, por forma de pagamento
      e por dia) — tudo calculado de consultas reais, sem número fictício.
- [x] Navegação atualizada: Vendas, Financeiro, Despesas e Caixa saem de "Em breve".
- [x] Validado ponta a ponta em navegador real (Playwright) e via API: abrir caixa → faturar
      comanda → conferir caixa atualizado → sangria → despesa paga pelo caixa → fechar caixa com
      diferença zero → resumo financeiro batendo com os valores esperados. Encontrei e corrigi um
      bug real durante os testes (o endpoint "caixa atual" não calculava os totais). Sem erros de
      console.

**Build**: `npm run build -w api` e `npm run build -w web` seguem passando sem erros.

### Limitações conhecidas desta fase

- ~~Venda só aceita itens de serviço~~ — resolvido na Fase 5: PDV e faturamento de comanda aceitam
  produtos, com baixa de estoque transacional na venda.
- Comissão ainda não é calculada nem deduzida no resumo financeiro — isso é a Fase 6; o próprio
  endpoint informa essa limitação na resposta.
- Parcelamento de cartão de crédito é registrado (`installments`) mas o recebimento futuro de cada
  parcela não é simulado — a venda é considerada paga integralmente no momento da venda, como num
  recebimento via adquirente. Ajustar quando houver integração real de gateway.
- Sem job automático para marcar despesas vencidas como `OVERDUE` no banco — o status "vencida" é
  calculado na leitura (`isOverdue`), não persistido; um job agendado fica para quando o BullMQ
  entrar (Fase 7).

## Fase 5 — Estoque e compras ✅ concluída

- [x] Produtos (`/admin/produtos`): catálogo com categoria, fornecedor, custo, preço de venda,
      unidade, estoque mínimo e estoque inicial; badge de "estoque baixo" calculado
      (`currentStock <= minStock`), criação de categorias inline.
- [x] Movimentações de estoque: toda entrada/saída/ajuste/perda/dano/devolução/uso interno gera um
      `StockMovement` auditável; ajuste manual (`/admin/produtos` → histórico do produto) exige
      direção explícita (`IN`/`OUT`).
- [x] Fornecedores (`/admin/fornecedores`): CRUD simples (nome, contato, telefone, e-mail,
      observações).
- [x] Compras (`/admin/compras`): pedido de compra em rascunho → confirmado → recebido
      (parcial ou total), com baixa automática no estoque a cada recebimento e atualização do
      status do pedido conforme a quantidade recebida acumulada.
- [x] Estoque (`/admin/estoque`): visão geral com alerta de produtos abaixo do mínimo e lista dos
      demais produtos ativos.
- [x] **Produtos no PDV e na comanda**: venda direta (`/admin/vendas`) e comanda
      (`/admin/atendimentos`) agora aceitam itens de produto junto com itens de serviço no mesmo
      carrinho/comanda; a baixa de estoque acontece de forma transacional no momento da venda
      (nunca na comanda, para não duplicar baixa caso a venda seja cancelada antes de faturar); o
      cancelamento de uma venda com produtos devolve o estoque automaticamente (`RETURN`).
- [x] Navegação atualizada: Produtos, Estoque, Fornecedores e Compras saem de "Em breve".
- [x] Validado via API (`curl`) com verificação numérica exata: pedido de compra confirmado e
      recebido parcialmente (estoque 10 → 22) e depois totalmente (22 → 30); venda direta mista de
      serviço + produto totalizando exatamente R$ 85,00 (R$ 50 + R$ 35); venda cancelada devolvendo
      o produto ao estoque.
- [x] Validado ponta a ponta em navegador real (Playwright): criação de produto, pedido de compra,
      produto adicionado ao carrinho do PDV, página de estoque com alerta de baixo estoque. Sem
      erros de console.
- [x] **Bug real encontrado e corrigido durante a validação**: `usePurchaseOrder(undefined)` e
      `usePurchaseOrders()` (sem filtro de status) geravam a mesma `queryKey` do React Query
      (`["purchase-orders", undefined]`), fazendo o hook de detalhe do pedido ler o array da lista
      do cache em vez de `undefined` — a tela de Compras quebrava com
      `Cannot read properties of undefined (reading 'name')` assim que carregava. Corrigido
      isolando a chave do detalhe (`["purchase-orders", "detail", id]`).

**Build**: `npm run build -w api` e `npm run build -w web` seguem passando sem erros.

### Limitações conhecidas desta fase

- Inventário físico (contagem e ajuste em lote por divergência) ainda não tem tela dedicada — hoje
  o ajuste é item a item em `/admin/produtos`.
- Compras não têm previsão de reposição automática (ponto de pedido sugerido); fica para os
  relatórios/indicadores da Fase 7.

## Fase 6 — Comissões e fidelização 🔜 não iniciada

Comissões, pacotes, fidelidade, promoções, cupons.

## Fase 7 — Relatórios e notificações 🔜 não iniciada

Indicadores, gráficos, exportações, WhatsApp, e-mail, push.

## Fase 8 — PWA e produção 🔜 não iniciada

Manifest, Service Worker, instalação, cache, experiência offline, otimização, segurança adicional,
testes E2E, deploy, documentação de operação.

---

**Regra de ouro deste projeto**: nenhuma fase começa com erro crítico conhecido na anterior, e
nenhum módulo é apresentado como "pronto" sem estar de fato conectado ao banco de dados e validado
em execução real.

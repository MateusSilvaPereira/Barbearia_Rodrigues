# Progresso do projeto

Atualizado em: 2026-12-03 (Fase 6 concluída).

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

## Fase 6 — Comissões e fidelização ✅ concluída

- [x] Comissões (`/admin/comissoes`): regras por barbeiro e/ou serviço/produto (percentual ou valor
      fixo, com vigência), geradas automaticamente a cada item vendido com barbeiro associado — a
      regra aplicável é resolvida da mais para a menos específica, com fallback para
      `Service.commissionPercent` e `Barber.commissionDefaultPercent` (editável na ficha do
      barbeiro) quando não há regra explícita. Lançamentos (aba "Lançamentos") e pagamento em lote
      por barbeiro/período (aba "Pagamentos"), com histórico.
- [x] Fidelidade: pontos ganhos automaticamente em toda venda concluída com cliente associado e
      resgatáveis como desconto na própria venda (taxas configuráveis em Configurações →
      `/admin/marketing` → aba Fidelidade: pontos por R$1 ganho e pontos por R$1 de resgate).
      Consulta e ajuste manual de saldo pela ficha do cliente ou pela busca em Marketing.
- [x] Pacotes (`/admin/marketing` → aba Pacotes): catálogo de pacotes (serviços inclusos + preço +
      validade), venda ao cliente (gera venda real + saldo de usos) e consumo de uma sessão a
      partir da ficha do cliente.
- [x] Cupons (`/admin/marketing` → aba Cupons): código, tipo de desconto (percentual/fixo),
      validade, limite de usos e compra mínima; aplicados no PDV (venda direta) e no faturamento de
      comanda, com redenção atômica (não estoura o limite sob concorrência) e estorno automático se
      a venda for cancelada.
- [x] Promoções (`/admin/marketing` → aba Promoções): campanhas informativas (nome, desconto,
      período) para divulgação — não aplicadas automaticamente ao total da venda (diferente do
      cupom).
- [x] Financeiro: o resumo (`/admin/financeiro`) agora deduz as comissões acumuladas (pagas e
      pendentes) do resultado operacional do período.
- [x] Navegação atualizada: Comissões e Marketing saem de "Em breve" para módulos navegáveis.
- [x] Validado via API (`curl`, ponta a ponta): regra de comissão por barbeiro+serviço aplicada
      corretamente sobre o valor líquido de um cupom (20% de R$45 = R$9,00); cupom incrementando
      `redemptionsCount`; pontos de fidelidade ganhos (1pt/R$1) e resgatados (100pts = R$1 de
      desconto) com saldo exato; cancelamento da venda estornando comissão (`CANCELLED`), pontos
      (saldo de volta a zero) e cupom (`redemptionsCount` de volta a zero) na mesma transação;
      venda de pacote creditando `usesRemaining` e consumo decrementando corretamente; pagamento de
      comissões em lote fechando o `CommissionPayment` com o total exato.
- [x] Build (`npm run build -w api` e `npm run build -w web`) passam sem erros, incluindo as duas
      páginas novas do painel.

**Build**: `npm run build -w api` e `npm run build -w web` passam sem erros.

### Revisão de produção e correções de concorrência

Uma revisão de código dedicada (focada em condições de corrida e consistência financeira) encontrou
10 problemas reais, todos corrigidos antes de considerar a fase pronta para produção:

- **Pagamento de comissões em lote** (`POST /commissions/pay`) podia pagar a mesma comissão duas
  vezes sob clique duplo/requisições simultâneas — a leitura das pendentes e a marcação como pagas
  agora acontecem na mesma transação, com o `updateMany` revalidando `status: 'PENDING'` e seu
  `count` conferido contra o esperado (aborta com 409 se algo mudou no meio do caminho).
- **Resgate de pontos de fidelidade** (`redeemForSale`) e **consumo de pacote**
  (`/package-balances/:id/consume`) faziam "ler saldo, checar, decrementar" em passos separados —
  duas requisições concorrentes podiam, juntas, levar o saldo a negativo. Agora usam `updateMany`
  com a condição (`pointsBalance >= pontos` / `usesRemaining > 0`) no próprio `WHERE`, igual ao
  padrão já usado em cupons.
- **Estorno de pontos de fidelidade** no cancelamento de venda somava o estorno a uma leitura
  anterior do saldo (podia perder um estorno concorrente); agora usa `increment` atômico.
- `/loyalty/me` retornava 500 para uma conta `ADMIN` sem `customerId` (a policy libera ADMIN para
  qualquer ação, inclusive esta); agora valida explicitamente e responde 403.
- Um usuário com papel `BARBER` sem `barberId` vinculado podia ver as comissões/pagamentos de
  **todos** os barbeiros em `/commissions` e `/commission-payments` — faltava a mesma trava que
  `/appointments` já tinha para este caso; adicionada.
- Editar um cupom (`PATCH /coupons/:id`) não validava `validTo`/`validFrom`, permitindo "vencer"
  um cupom silenciosamente com uma data inconsistente; validação adicionada.
- `/commissions/summary` e `/financial/summary` somavam comissões pagas pelo `createdAt` da
  comissão em vez do `paidAt` do pagamento — misclassificava em qual período o pagamento caiu.
  Corrigido para usar `paidAt`.
- O resultado operacional do resumo financeiro deduzia comissões em regime de competência
  (`commissionsAccrued`, incluindo pendentes) misturado com despesas em regime de caixa
  (`expensesPaid`, só pagas) — inconsistência metodológica que distorcia o número. Agora deduz
  `commissionsPaid` (mesmo regime de caixa das despesas); `commissionsAccrued` continua exposto à
  parte, como passivo a pagar.
- Período de referência da comissão (`periodReference`) usava UTC em vez do fuso da barbearia —
  uma venda feita à noite podia ser contabilizada no mês seguinte. Corrigido para usar
  `BusinessSettings.timezone`.
- Resolução de `CommissionRule` em empate de especificidade não era determinística (ordem
  arbitrária do banco); adicionado `orderBy: validFrom desc` como critério de desempate.
- **"Registrar uso" de um pacote nunca estava, de fato, ligado a um botão na interface** — o
  endpoint e o hook existiam, mas nenhuma tela os chamava; adicionado à ficha do cliente.

Limpeza de código duplicado (padrão React): a lógica de "aplicar cupom" dos diálogos de venda foi
extraída para `hooks/use-coupon-preview.ts` (com a invalidação do cupom ao mudar o subtotal
derivada durante a renderização, não via `useEffect`) e a busca de cliente da página de Marketing
para `components/admin/customer-search-picker.tsx`.

Todas as correções foram revalidadas via API (`curl`) após a mudança, e os builds do backend e do
frontend seguem passando sem erros.

### Limitações conhecidas desta fase

- Validação do PDV/painel nesta fase foi feita via API (`curl`) e build/TypeScript — não foi
  possível rodar a validação em navegador real (Playwright) como nas fases anteriores porque este
  ambiente não tinha uma ferramenta de browser disponível nesta sessão. As telas novas (`/admin/comissoes`,
  `/admin/marketing`) compilam e a rota responde 200, mas a interação com os formulários ainda não
  foi exercida visualmente — recomenda-se uma passada manual ou com Playwright antes de considerar
  o PDV (campos de cupom/pontos nos diálogos de venda) pronto para produção.
- Promoção não se aplica automaticamente ao total de uma venda (ver regra 22i) — um motor de regras
  automático (por categoria, por combo, etc.) ficaria para uma iteração futura, se necessário.
- Consumo de uma sessão de pacote (`/package-balances/:id/consume`) é uma ação manual da equipe a
  partir da ficha do cliente; não há ainda integração automática com a comanda (ex.: "pagar este
  serviço com o pacote X" dentro do atendimento) — o valor do serviço seria lançado normalmente e a
  equipe reduziria o saldo do pacote à parte.
- Comissão de venda de pacote não é gerada (não há um "barbeiro responsável" nem uma `CommissionRule`
  por pacote no modelo atual) — só serviços e produtos geram comissão.

## PWA (núcleo) — adiantado da Fase 8, a pedido ✅ concluído

O roadmap original colocava PWA inteiro na Fase 8, mas o núcleo foi implementado agora (fora de
ordem, a pedido explícito) porque o requisito "o app deve ser sempre 100% mobile first" trouxe à
tona que o ícone da tela inicial do Android dependia disso. Escopo do que entrou:

- [x] `app/manifest.ts`: nome e descrição vêm de `BusinessSettings` em tempo real (busca a API a
      cada acesso, igual à home) — nunca hardcoded, respeitando o princípio de identidade 100%
      editável do projeto. Ícones em `public/icons/` (192, 512 e 512 maskable) gerados a partir da
      logo existente (`public/logo.jpg`, 150×150) com `sharp`.
- [x] Service worker (`public/sw.js`), registrado só em produção (`RegisterServiceWorker`):
      *network-first* com fallback para cache e depois para `/offline` nas navegações do site
      público; *stale-while-revalidate* para arquivos estáticos. Propositalmente **nunca**
      intercepta `/admin/*` nem chamadas à API (origem diferente) — o painel é transacional
      (agenda, caixa, estoque) e servir uma resposta em cache por engano ali seria pior do que
      simplesmente falhar (mesmo motivo que já desliga Cache Components em `next.config.ts`).
- [x] `InstallPrompt`: convite discreto (aparece 15s depois de navegando, nunca no painel
      administrativo, nunca se já instalado ou já dispensado antes — guardado em
      `localStorage`), com botão nativo (`beforeinstallprompt`) no Android/Chrome e instrução de
      "toque em Compartilhar → Adicionar à Tela de Início" no iOS (Safari não suporta o evento).
- [x] Validado: `npm run build -w web` e lint sem erros novos; testado com `next start` (build de
      produção real, não o dev server) — `<link rel="manifest">` presente no HTML, `/manifest.webmanifest`,
      `/sw.js` (com os headers corretos de `Cache-Control`) e `/offline` respondendo 200.

### Limitações desta parte adiantada

- Os ícones vêm de um upscale de uma logo de 150×150 — ficam legíveis mas não tão nítidos quanto
  um ícone de app nativo em 512×512 de verdade; uma logo em alta resolução (idealmente SVG ou PNG
  512×512+) melhoraria o resultado sem precisar redo de mais nada.
- Não há push notifications (fica para a Fase 7/8, junto de WhatsApp/e-mail) nem um app shell
  totalmente pré-cacheado — a estratégia de cache é propositalmente simples (ver acima) em vez de
  usar uma biblioteca como Serwist, para não arriscar interferir no Turbopack sem como testar
  visualmente num navegador real nesta sessão.
- Não validado visualmente num celular de verdade (instalar, ver o ícone na tela inicial, testar
  offline de fato) — só por build/HTTP, pela mesma razão das fases anteriores.

## Fase 7 — Relatórios e notificações 🔜 não iniciada

Indicadores, gráficos, exportações, WhatsApp, e-mail, push.

## Fase 8 — PWA e produção 🔜 não iniciada

Manifest, Service Worker, instalação, cache, experiência offline, otimização, segurança adicional,
testes E2E, deploy, documentação de operação.

---

**Regra de ouro deste projeto**: nenhuma fase começa com erro crítico conhecido na anterior, e
nenhum módulo é apresentado como "pronto" sem estar de fato conectado ao banco de dados e validado
em execução real.

# Banco de dados

Fonte da verdade: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma). Este
documento é um mapa de leitura, não um substituto do schema.

## Convenções

- **IDs**: UUID (`@default(uuid())`) em todas as tabelas.
- **Dinheiro**: sempre `Decimal` (`@db.Decimal(10,2)`), nunca `Float` — evita erro de
  arredondamento em cálculos financeiros.
- **Quantidades de estoque**: `Decimal(10,3)` (permite unidades fracionadas: ml, g, etc.).
- **Exclusão lógica**: `deletedAt DateTime?` em entidades com histórico relevante (usuários,
  clientes, barbeiros, serviços, produtos, fornecedores) — nunca excluir fisicamente um registro
  referenciado por um atendimento, venda ou movimentação já ocorrida.
- **Fuso horário**: datas em UTC no banco (padrão do Postgres/Prisma); exibição/operação local via
  `BusinessSettings.timezone` (`America/Sao_Paulo` por padrão).

## Domínios

| Domínio | Tabelas | Status |
| --- | --- | --- |
| Autenticação e RBAC | `User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `Session`, `AuditLog` | ✅ Implementado (Fase 1) |
| Configurações | `BusinessSettings`, `BusinessHours`, `Holiday` | ✅ Implementado (Fase 1, exceto horários de funcionamento no site) |
| Clientes (CRM) | `Customer` | ✅ Implementado (Fase 3) |
| Barbeiros | `Barber`, `BarberSchedule`, `BarberTimeOff`, `BarberService` | ✅ Implementado (Fase 2) |
| Serviços | `ServiceCategory`, `Service` | ✅ Implementado (Fase 2) |
| Agendamento | `Appointment`, `AppointmentItem`, `AppointmentStatusHistory`, `WaitlistEntry` | ✅ Implementado (Fase 2) |
| Atendimento/Comanda | `AttendanceRecord`, `AttendanceItem` | ✅ Implementado (Fase 3; `AttendanceItem.type=PRODUCT` aguarda o catálogo de produtos da Fase 5) |
| Vendas/PDV | `Sale`, `SaleItem`, `PaymentMethod`, `Payment` | ✅ Implementado (Fase 4; `SaleItem.type=PRODUCT` aguarda a Fase 5) |
| Estoque | `Product`, `ProductCategory`, `StockMovement` | 🔜 Fase 5 |
| Compras | `Supplier`, `PurchaseOrder`, `PurchaseOrderItem` | 🔜 Fase 5 |
| Financeiro | `Expense`, `ExpenseCategory`, `CashRegister`, `CashMovement` | ✅ Implementado (Fase 4) |
| Comissões | `CommissionRule`, `Commission`, `CommissionPayment` | ✅ Implementado (Fase 6) |
| Fidelidade/Pacotes | `LoyaltyAccount`, `LoyaltyTransaction`, `Package`, `PackageItem`, `CustomerPackageBalance`, `Coupon`, `Promotion` | ✅ Implementado (Fase 6) |
| Avaliações | `Review` | 🔜 Fase 7 |
| Notificações | `Notification`, `NotificationLog` | 🔜 Fase 7 |
| Anexos | `Attachment` | 🔜 conforme necessidade (comprovantes de despesa, etc.) |

O schema completo (todas as tabelas acima) já foi criado e migrado desde a Fase 1, propositalmente
— é a modelagem relacional completa pedida no briefing. O que entra fase a fase são os **módulos de
backend/frontend** que leem e escrevem nessas tabelas com regras de negócio reais.

## Decisões de modelagem que valem explicação

- **`AppointmentItem.priceAtBooking` / `durationAtBooking`**: preço e duração são copiados do
  serviço no momento do agendamento. Alterar o preço de um serviço depois não altera agendamentos
  já feitos (exigência explícita do briefing).
- **`AttendanceRecord` é a "comanda"**: nasce de um `Appointment` ou de um `WaitlistEntry`,
  acumula `AttendanceItem` (serviços e produtos) e, ao fechar, gera uma `Sale` — nunca o
  contrário. Isso impede lançar a mesma comanda duas vezes (`Sale.attendanceRecordId` é único).
- **Comissão (`Commission`) referencia `SaleItem` OU `AttendanceItem`, nunca os dois** (ambos
  `@unique` e opcionais) — uma comissão é calculada uma única vez por item vendido/realizado.
- **`CashMovement` sempre dentro de um `CashRegister`**: não existe lançamento de caixa fora de uma
  sessão de caixa aberta, o que permite fechar/conferir o caixa com segurança. `CashMovement.amount`
  é sempre positivo; o efeito no dinheiro físico (entrada/saída) é derivado do `type` e da forma de
  pagamento na hora de calcular o esperado em caixa (`CashService.cashEffect`), não armazenado como
  sinal no banco.
- **Cancelar uma venda só estorna o caixa se o caixa original ainda estiver aberto.** Se o caixa já
  foi fechado (é de um dia anterior, por exemplo), o cancelamento marca a venda/pagamentos como
  cancelados mas não tenta reabrir ou alterar um caixa já conferido — isso seria inseguro. A
  diferença apareceria manualmente na conferência do dia em que o cancelamento foi feito.
- **Campos adicionados na Fase 6** (migration `commissions_loyalty_packages_coupons`):
  `BusinessSettings.loyaltyEnabled/loyaltyEarnRate/loyaltyRedeemRate` (taxas do programa de
  fidelidade, editáveis em Configurações) e `Sale.couponId/pointsEarned/pointsRedeemed` (cupom
  aplicado e pontos de fidelidade movimentados naquela venda, para auditoria e para o estorno no
  cancelamento).
- **Resolução de `CommissionRule`**: da mais para a menos específica — regra barbeiro+item → regra
  só do barbeiro → regra só do item → regra global (todos os campos nulos) — com fallback para
  `Service.commissionPercent` e depois `Barber.commissionDefaultPercent` quando nenhuma `CommissionRule`
  explícita existir. A comissão é sempre gerada ligada a um `SaleItem` (nunca a um `AttendanceItem`,
  que existe no schema para o caso — não usado — de uma comissão nascer antes de haver venda).
- **Cupom**: a redenção (`Coupon.redemptionsCount`) só é incrementada dentro da transação da venda,
  com `updateMany` condicionado a `redemptionsCount < maxRedemptions` — impossível estourar o limite
  mesmo sob vendas concorrentes, sem precisar de uma constraint de banco dedicada.
- **Promoção não se aplica automaticamente a uma venda** — é uma campanha informativa; o desconto
  automático dentro da venda é exclusividade do cupom.
- **Não sobreposição de agendamentos garantida pelo banco, não pela aplicação**: a migration
  `appointment_no_overlap_constraint` adiciona uma `EXCLUDE USING gist` (extensão `btree_gist`) que
  impede fisicamente dois agendamentos "ativos" (não `CANCELLED`/`NO_SHOW`) do mesmo barbeiro com
  horários sobrepostos. Mesmo que duas requisições cheguem exatamente ao mesmo tempo, o Postgres
  rejeita a segunda com `23P01` (mapeado para 409 pela API) — proteção real contra concorrência,
  testada manualmente com duas reservas disputando o mesmo horário.

## Migrations

Versionadas em `apps/api/prisma/migrations/`. Fluxo local:

```bash
npm run prisma:migrate -w api   # cria e aplica uma migration a partir do schema.prisma
npm run prisma:generate -w api  # regenera o client (automático após migrate)
npm run prisma:studio -w api    # inspeciona o banco visualmente
```

Em produção, usar `prisma migrate deploy` (não `migrate dev`) — ver `docs/DEPLOYMENT.md`.

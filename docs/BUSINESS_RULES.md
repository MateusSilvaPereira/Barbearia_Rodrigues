# Regras de negócio

Este documento acompanha a implementação fase a fase (ver `PROJECT_PROGRESS.md`). Regras marcadas
✅ já estão implementadas e testadas manualmente; as demais são o contrato que as próximas fases
devem respeitar, herdado diretamente do briefing original.

## Autenticação e permissões (Fase 1) ✅

1. Toda rota da API exige autenticação por padrão; `@Public()` abre uma rota explicitamente.
2. Toda rota autenticada exige uma política de autorização explícita (`@Can` ou `@Can.Anyone()`);
   uma rota sem nenhuma das duas nega acesso a qualquer usuário autenticado (nega por padrão).
3. `ADMIN` tem acesso irrestrito a todos os módulos (bypass explícito em cada *policy*).
4. Senha de usuário nunca trafega para fora do backend; comparação resistente a *timing attack*
   (mesma resposta/tempo para e-mail inexistente ou senha errada).
5. Criar um usuário com e-mail já existente retorna 409 (conflito), não 500.

## Configurações da barbearia (Fase 1) ✅

6. Existe sempre exatamente um registro de `BusinessSettings` (criado sob demanda se não existir).
7. O nome, descrição, contato e identidade visual são editáveis por `ADMIN`/`MANAGER` e refletem
   imediatamente no site público (sem cache).

## Agendamento (Fase 2) ✅

8. Não permitir agendamento duplicado para o mesmo profissional no mesmo intervalo — garantido por
   uma **constraint de exclusão do PostgreSQL** (`EXCLUDE USING gist`, migration
   `appointment_no_overlap_constraint`), não apenas por checagem na aplicação: duas requisições
   simultâneas não conseguem burlar isso, mesmo sob concorrência real (testado com duas reservas
   disputando o mesmo horário — a segunda recebe 409).
9. Não permitir agendamento fora do expediente (`BarberSchedule`) ou durante folga/bloqueio
   (`BarberTimeOff`) — calculado pelo serviço de disponibilidade (`AvailabilityService`), que é a
   mesma fonte usada tanto para mostrar horários livres quanto para validar a criação.
10. Duração e preço do serviço no momento do agendamento ficam congelados em `AppointmentItem`
    (`priceAtBooking`, `durationAtBooking`) — alterar o serviço depois não afeta agendamentos já
    feitos.
11. Disponibilidade é revalidada no servidor no momento da confirmação (o horário escolhido no
    cliente é conferido contra a disponibilidade real antes de gravar); `POST /appointments` com
    `override=true` (apenas equipe) permite um encaixe fora da grade normal, mas a constraint de
    não sobreposição do banco nunca pode ser contornada.
12. Cancelamento/remarcação registra motivo, autor e horário em `AppointmentStatusHistory`.
13. Transições de status seguem um fluxo fixo (`REQUESTED → CONFIRMED → AWAITING_CUSTOMER/
    IN_PROGRESS → COMPLETED`, com `CANCELLED`/`NO_SHOW` possíveis a partir dos estados não
    finais); uma transição fora do fluxo é rejeitada (400).
14. Fila de espera (`WaitlistEntry`) é independente do agendamento, mas usa o mesmo cadastro de
    cliente (identificação por telefone).

**Atualizado na Fase 3**: cliente agora pode criar conta (`POST /auth/customer/register`, por
telefone) e cancelar/remarcar seus próprios agendamentos enquanto o status ainda for `REQUESTED`
ou `CONFIRMED` (`AppointmentsPolicy.modify` — equipe sempre pode, o cliente só o seu próprio e só
nesses estados). Testado: cliente cancela o próprio agendamento (200) e recebe 403 ao tentar
cancelar o de outro cliente.

## Clientes — CRM (Fase 3) ✅

14a. Busca por nome ou telefone; segmentação por clientes inativos (sem visita concluída há mais
     de 90 dias), aniversariantes do mês e clientes frequentes (5+ visitas concluídas).
14b. Observações internas (`Customer.notes`) e preferências nunca são retornadas pelo endpoint que
     o próprio cliente usa (`GET /customers/me`) — apenas pelos endpoints de equipe.
14c. "Total gasto" e "ticket médio" são calculados a partir das comandas (`AttendanceItem`)
     realmente concluídas — nunca um número fictício; antes da Fase 4 (vendas), esse valor reflete
     os serviços já atendidos, não vendas avulsas de produtos (que ainda não existem).

## Atendimento e comanda (Fase 3) ✅

15. Uma comanda (`AttendanceRecord`) só gera **uma** venda (`Sale.attendanceRecordId` é único) —
    finalizar a mesma comanda duas vezes é rejeitado (testado: segunda tentativa de concluir
    responde 400, não duplica nada).
16. Itens cancelados de uma comanda guardam justificativa (`cancelReason`), nunca são apagados.
16a. Iniciar a comanda sincroniza o status do agendamento para `IN_PROGRESS`; concluir sincroniza
     para `COMPLETED`; cancelar a comanda cancela também o agendamento vinculado — status do
     agendamento e da comanda nunca ficam dessincronizados.
16b. Não é possível concluir uma comanda sem nenhum item ativo, nem iniciar duas comandas para o
     mesmo agendamento ou registro de fila (constraint `@unique` em `appointmentId`/
     `waitlistEntryId`).
16c. Comanda concluída ainda não gera `Sale`/`Payment` — isso é a Fase 4 (PDV). O valor calculado
     (`totalAmount`) é a soma dos itens não cancelados, pronta para ser faturada.
16d. Por ora, uma comanda só aceita itens de **serviço**; adicionar produtos (`type=PRODUCT`)
     depende do catálogo de produtos, que é a Fase 5.

## Financeiro e caixa (Fase 4) ✅

17. Toda venda, antes de "completa", precisa ter itens e pagamento registrados na mesma transação
    de banco — nunca uma venda "fantasma" sem contrapartida (testado: uma venda só é criada com
    seus itens e pagamentos juntos; não existe estado intermediário sem pagamento).
17a. **A soma dos pagamentos tem que bater exatamente com total + gorjeta** (comparação com
     `Decimal`, não `float`) — testado: venda com soma errada responde 400 com a diferença exata.
17b. Uma comanda só gera **uma** venda: faturar a mesma comanda duas vezes responde 409 (testado).
     Vender sem caixa aberto responde 400 (testado) — nunca lança uma venda "no ar".
18. Um caixa fechado (`CashRegister.status = CLOSED`) não aceita novas movimentações; qualquer
    ajuste posterior precisa de um registro de auditoria explícito, nunca uma edição silenciosa.
18a. Só existe **um caixa aberto por vez** (abrir um segundo responde 409); fechar registra o valor
     esperado (calculado), o valor contado e a diferença entre os dois — nunca sobrescreve o
     esperado com o contado silenciosamente.
18b. Cancelar uma venda estorna o caixa (lançamento de ajuste negativo) somente se o caixa original
     ainda estiver aberto; se já foi fechado, a venda/pagamentos são cancelados mas o caixa já
     fechado não é reaberto nem alterado (ver `docs/DATABASE.md`).
19. Receita de venda parcelada só conta como "recebida" conforme os pagamentos
    (`Payment`) efetivamente baixados — nunca antecipar o valor total no fluxo de caixa.
19a. Pagar uma despesa só debita do caixa quando explicitamente marcado
     (`affectsCashRegister=true`, com forma de pagamento) — despesas pagas por fora (transferência,
     boleto) são marcadas como pagas sem mexer no caixa físico.
19b. O resumo financeiro (`GET /financial/summary`) usa consultas reais ao banco (somas de `Sale`,
     `Expense` e `Commission` no período) — nenhum número fictício; o resultado operacional já
     deduz as comissões acumuladas (ver regra 22d).

## Estoque e compras (Fase 5 — a implementar)

20. Toda alteração de `Product.currentStock` nasce de um `StockMovement` rastreável (venda,
    compra recebida, ajuste de inventário, perda, etc.) — nunca um `UPDATE` direto no saldo.
21. Um pedido de compra (`PurchaseOrder`) só atualiza o estoque após confirmação de recebimento
    (`status = RECEIVED`), nunca na criação do pedido.

## Comissões (Fase 6) ✅

22. Comissão é calculada sobre o valor efetivo da transação (já com desconto aplicado, rateado
    proporcionalmente entre os itens), usando a regra vigente na data da venda — nunca recalculada
    retroativamente sem um processo de ajuste auditável. A regra aplicável é resolvida da mais para
    a menos específica (barbeiro+item → barbeiro → item → global), com fallback para
    `Service.commissionPercent` e depois `Barber.commissionDefaultPercent`.
22a. Comissão é gerada automaticamente, dentro da mesma transação da venda, só para itens com
     barbeiro associado — nunca lançada manualmente solta.
22b. Cancelar a venda cancela (nunca apaga) as comissões ainda `PENDING` geradas por ela; uma
     comissão já `PAID` não é mexida pelo cancelamento (correção posterior exigiria um ajuste manual
     auditável).
22c. Pagar comissões é feito em lote por barbeiro e período (`POST /commissions/pay`): todas as
     comissões `PENDING` daquele barbeiro no período viram `PAID` e ficam ligadas a um único
     `CommissionPayment` — nunca uma edição silenciosa de valor. A leitura das pendentes e a
     marcação como pagas acontecem na mesma transação (revalidando `status = 'PENDING'`), então
     duas chamadas simultâneas para o mesmo barbeiro/período nunca pagam a mesma comissão duas
     vezes — a segunda é rejeitada.
22d. O resumo financeiro (`GET /financial/summary`) deduz as comissões **pagas** (`commissionsPaid`,
     regime de caixa, igual às despesas) do resultado operacional do período — não é mais um número
     ausente. `commissionsAccrued` (regime de competência, inclui pendentes) é exposto à parte, como
     passivo a pagar, sem entrar no resultado operacional (misturar os dois regimes distorceria o
     número).

## Fidelidade, pacotes, cupons e promoções (Fase 6) ✅

22e. Pontos de fidelidade são ganhos automaticamente ao concluir uma venda com cliente associado
     (`BusinessSettings.loyaltyEarnRate` pontos por R$1 efetivamente pago) e podem ser resgatados na
     própria venda (`redeemPoints`) como desconto adicional. O débito é condicional no próprio
     `UPDATE` (`pointsBalance >= pontos`), não um "ler, checar, escrever" em passos separados — duas
     vendas resgatando pontos do mesmo cliente ao mesmo tempo nunca conseguem, juntas, deixar o
     saldo negativo.
22f. Cancelar uma venda estorna os pontos ganhos e devolve os pontos resgatados com um lançamento
     `ADJUST` auditável (nunca apaga o histórico `EARN`/`REDEEM` original).
22g. Vender um pacote gera uma venda normal (com pagamento, igual a qualquer outra) e credita
     `CustomerPackageBalance.usesRemaining` com a soma das quantidades inclusas; "usar" um pacote
     (`PATCH /package-balances/:id/consume`) exige saldo positivo e dentro da validade — o
     decremento também é condicional no `UPDATE` (`usesRemaining > 0`), pelo mesmo motivo da regra
     22e.
22h. A redenção de um cupom (`Coupon.redemptionsCount`) só é incrementada dentro da transação da
     venda, de forma atômica (impossível estourar `maxRedemptions` mesmo sob vendas concorrentes);
     cancelar a venda libera a redenção de volta.
22i. Promoção é uma campanha informativa (nome, desconto, período) — diferente do cupom, não é
     aplicada automaticamente ao total de uma venda.

## Regras transversais (todas as fases)

23. Operações que alteram múltiplas entidades (ex.: finalizar venda = criar `Sale` + `SaleItem` +
    `Payment` + baixar estoque + gerar comissão) usam transação de banco (`prisma.$transaction`).
24. Um barbeiro só vê sua própria agenda/comissão, salvo permissão explícita; um cliente só vê seus
    próprios dados.
25. Toda alteração sensível (financeira, de permissão, de usuário) fica registrada em `AuditLog`.

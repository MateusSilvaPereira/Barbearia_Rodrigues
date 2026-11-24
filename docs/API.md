# API

Documentação interativa (Swagger/OpenAPI) servida pela própria API em desenvolvimento:
**http://localhost:3333/docs**.

Este arquivo lista os endpoints implementados até a Fase 5. Novas fases adicionam suas seções
aqui conforme os módulos entram em produção (ver `docs/PROJECT_PROGRESS.md`).

Base URL local: `http://localhost:3333`. Todas as rotas autenticadas esperam
`Authorization: Bearer <accessToken>`.

## Saúde

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/health` | público | status da API |

## Autenticação

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| POST | `/auth/login` | público | `{ email, password }` → `{ accessToken, refreshToken, expiresIn, user }` |
| POST | `/auth/refresh` | público | `{ refreshToken }` → novo par de tokens (o refresh usado é invalidado) |
| POST | `/auth/logout` | público | `{ refreshToken }` → revoga o refresh token (204) |
| POST | `/auth/customer/register` | público | cria conta de cliente por telefone (reaproveita o cadastro se já existir pelo telefone) |
| POST | `/auth/customer/login` | público | `{ phone, password }` → mesmo formato de `/auth/login` |

## Usuários

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/users/me` | qualquer usuário autenticado | retorna o próprio usuário (id, papéis, permissões) |
| GET | `/users` | `ADMIN`/`MANAGER` | lista usuários da equipe |
| POST | `/users` | `ADMIN`/`MANAGER` | cria usuário da equipe (`name`, `email`, `password`, `roleCodes[]`) |

## Configurações da barbearia

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/business-settings` | público | dados exibidos no site (nome, contato, políticas) |
| PUT | `/business-settings` | `ADMIN`/`MANAGER` | atualiza as configurações |

## Serviços

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/service-categories` | público | lista categorias |
| POST | `/service-categories` | `ADMIN`/`MANAGER` | cria categoria |
| PUT/DELETE | `/service-categories/:id` | `ADMIN`/`MANAGER` | atualiza/remove categoria |
| GET | `/services` | público (opcional `includeInactive=true` para a equipe) | catálogo de serviços |
| GET | `/services/:id` | público | detalhe de um serviço |
| POST | `/services` | `ADMIN`/`MANAGER` | cria serviço |
| PATCH | `/services/:id` | `ADMIN`/`MANAGER` | atualiza serviço (não afeta agendamentos já feitos) |
| DELETE | `/services/:id` | `ADMIN`/`MANAGER` | exclusão lógica (`active=false`) |

## Barbeiros

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/barbers` | público (opcional `includeInactive=true` para a equipe) | lista barbeiros |
| GET | `/barbers/:id` | público | detalhe de um barbeiro |
| POST | `/barbers` | `ADMIN`/`MANAGER` | cria barbeiro (cria também o usuário de acesso, papel `BARBER`) |
| PATCH | `/barbers/:id` | `ADMIN`/`MANAGER` | atualiza dados do barbeiro |
| GET/PUT | `/barbers/:id/schedule` | GET público, PUT `ADMIN`/`MANAGER` | jornada semanal (substitui todos os dias) |
| GET/POST | `/barbers/:id/time-off` | `ADMIN`/`MANAGER` | folgas, férias e bloqueios |
| DELETE | `/barbers/:id/time-off/:timeOffId` | `ADMIN`/`MANAGER` | remove um bloqueio |
| PUT | `/barbers/:id/services` | `ADMIN`/`MANAGER` | define quais serviços o barbeiro realiza |

## Disponibilidade

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/availability?serviceId=&date=&barberId=` | público | horários livres num dia (considera jornada, folgas, agendamentos existentes, antecedência mínima e horizonte máximo); `barberId` omitido = "qualquer profissional" |

## Agendamentos

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| POST | `/appointments/book` | público | agendamento do cliente (identifica/cria o cliente pelo telefone) |
| POST | `/appointments?override=true` | `ADMIN`/`MANAGER`/`RECEPTIONIST` | agendamento feito pela equipe; `override=true` permite encaixe fora da grade normal (a trava de conflito de horário no banco continua valendo sempre) |
| GET | `/appointments?from=&to=&barberId=` | equipe (ou `BARBER` vendo apenas a própria agenda) | agenda num intervalo de datas |
| GET | `/appointments/:id` | equipe / barbeiro dono do agendamento | detalhe de um agendamento |
| PATCH | `/appointments/:id/reschedule` | equipe, ou o próprio cliente enquanto `REQUESTED`/`CONFIRMED` | remarca (revalida disponibilidade) |
| PATCH | `/appointments/:id/cancel` | equipe, ou o próprio cliente enquanto `REQUESTED`/`CONFIRMED` | cancela com motivo |
| PATCH | `/appointments/:id/status` | `ADMIN`/`MANAGER`/`RECEPTIONIST` | transição de status (respeita o fluxo de estados) |

## Fila de espera

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/waitlist` | `ADMIN`/`MANAGER`/`RECEPTIONIST`/`BARBER` | fila atual com posição e espera estimada |
| POST | `/waitlist` | idem | adiciona cliente à fila |
| POST | `/waitlist/:id/start` | idem | inicia atendimento |
| POST | `/waitlist/:id/complete` | idem | conclui atendimento |
| DELETE | `/waitlist/:id` | idem | remove da fila |

## Clientes

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/customers/me` | cliente autenticado | próprio perfil (nunca inclui `notes`) |
| GET | `/customers/me/appointments` | cliente autenticado | próprio histórico de agendamentos |
| GET | `/customers?search=&segment=` | `ADMIN`/`MANAGER`/`RECEPTIONIST`/`BARBER` | lista/busca clientes; `segment` = `inactive`\|`birthday`\|`frequent` |
| GET | `/customers/:id` | idem | perfil completo (com `notes`) + histórico |
| PATCH | `/customers/:id` | `ADMIN`/`MANAGER`/`RECEPTIONIST` | atualiza dados, preferências e observações internas |

## Atendimentos (comandas)

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/attendance?status=` | `ADMIN`/`MANAGER`/`RECEPTIONIST`/`BARBER` | lista comandas (padrão: em andamento) |
| GET | `/attendance/:id` | idem | detalhe de uma comanda, com total calculado |
| POST | `/attendance` | idem | inicia comanda a partir de `appointmentId` ou `waitlistEntryId` |
| POST | `/attendance/:id/items` | idem | adiciona um serviço à comanda |
| PATCH | `/attendance/:id/items/:itemId/cancel` | idem | cancela um item (com justificativa) |
| POST | `/attendance/:id/finish` | idem | conclui a comanda (sincroniza o agendamento para `COMPLETED`) |
| PATCH | `/attendance/:id/cancel` | idem | cancela a comanda inteira (cancela o agendamento vinculado também) |

> A comanda concluída ainda não gera uma venda/pagamento — isso é a Fase 4 (PDV). O valor total é
> calculado em tempo real a partir dos itens não cancelados.

## Formas de pagamento

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/payment-methods` | qualquer funcionário | lista formas ativas (usado no PDV) |
| POST | `/payment-methods` | `ADMIN`/`MANAGER`/`FINANCE` | cria forma de pagamento |
| PATCH | `/payment-methods/:id` | `ADMIN`/`MANAGER`/`FINANCE` | ativa/desativa, renomeia |

## Caixa

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/cash-registers/current` | `ADMIN`/`MANAGER`/`RECEPTIONIST`/`FINANCE` | caixa aberto agora (com totais calculados), ou `null` |
| GET | `/cash-registers` | idem | histórico de caixas |
| GET | `/cash-registers/:id` | idem | detalhe com movimentações e totais |
| POST | `/cash-registers` | idem | abre um caixa (`openingBalance`); 409 se já houver um aberto |
| POST | `/cash-registers/:id/movements` | idem | sangria (`WITHDRAWAL`) ou suprimento (`SUPPLY`) |
| POST | `/cash-registers/:id/close` | idem | fecha informando `countedCash`; calcula a diferença |

## Vendas (PDV)

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/sales?from=&to=` | `ADMIN`/`MANAGER`/`RECEPTIONIST`/`FINANCE` | histórico de vendas |
| GET | `/sales/:id` | idem | detalhe com itens e pagamentos |
| POST | `/sales/from-attendance/:attendanceId` | `ADMIN`/`MANAGER`/`RECEPTIONIST` | fatura uma comanda concluída (desconto, gorjeta, pagamentos — a soma deve bater com o total) |
| POST | `/sales` | idem | venda direta no PDV (sem comanda), só serviços por enquanto |
| PATCH | `/sales/:id/cancel` | idem | cancela a venda; estorna o caixa só se o caixa original ainda estiver aberto |

## Despesas

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET/POST | `/expense-categories` | `ADMIN`/`MANAGER`/`FINANCE` | categorias de despesa |
| GET | `/expenses?status=&from=&to=` | idem | lista (campo `isOverdue` calculado na leitura) |
| POST | `/expenses` | idem | cria despesa (`PENDING`) |
| PATCH | `/expenses/:id` | idem | edita (só enquanto não paga) |
| POST | `/expenses/:id/pay` | idem | marca como paga; `affectsCashRegister=true` debita do caixa aberto |
| PATCH | `/expenses/:id/cancel` | idem | cancela (só enquanto não paga) |

## Financeiro

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/financial/summary?from=&to=` | `ADMIN`/`MANAGER`/`FINANCE` | faturamento bruto/líquido, descontos, gorjetas, despesas pagas/pendentes, resultado operacional, por forma de pagamento e por dia |

## Convenções de erro

Corpo padrão do Nest: `{ "statusCode": number, "message": string | string[], "error": string }`.

| Status | Significado |
| --- | --- |
| 400 | corpo da requisição inválido (Zod) |
| 401 | sem credenciais ou token inválido/expirado |
| 403 | autenticado, mas sem permissão para a ação |
| 404 | recurso não encontrado |
| 409 | conflito (ex.: e-mail já cadastrado) |
| 429 | limite de requisições excedido (rate limit) |

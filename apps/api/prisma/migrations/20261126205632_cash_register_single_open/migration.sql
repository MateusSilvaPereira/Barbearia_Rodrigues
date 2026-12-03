-- Garante, no próprio banco de dados, que exista no máximo um caixa (`CashRegister`)
-- aberto por vez — impede abrir um segundo caixa mesmo sob requisições concorrentes
-- (regra de negócio 18a).
CREATE UNIQUE INDEX "cash_register_single_open" ON "CashRegister"("status") WHERE "status" = 'OPEN';

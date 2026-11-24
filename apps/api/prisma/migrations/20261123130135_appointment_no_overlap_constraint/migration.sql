-- Impede, no próprio banco de dados, que o mesmo barbeiro tenha dois agendamentos
-- "ativos" com horários sobrepostos — proteção contra concorrência que não depende
-- de nenhuma checagem feita na aplicação (duas requisições simultâneas não conseguem
-- burlar isto).
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Appointment"
ADD CONSTRAINT appointment_no_overlap
EXCLUDE USING gist (
  "barberId" WITH =,
  tsrange("startAt", "endAt") WITH &&
)
WHERE (status NOT IN ('CANCELLED', 'NO_SHOW'));

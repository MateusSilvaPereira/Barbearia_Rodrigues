import { fromZonedTime, toZonedTime, formatInTimeZone } from 'date-fns-tz';

/** Converte uma data+hora de parede ("2026-11-25", "09:00") no fuso informado para um instante UTC. */
export function zonedWallTimeToUtc(dateStr: string, timeStr: string, timeZone: string): Date {
  return fromZonedTime(`${dateStr}T${timeStr}:00`, timeZone);
}

/**
 * Dia da semana (0 = domingo) de um instante UTC, conforme o calendário local do fuso informado.
 * Sempre leia o resultado de `toZonedTime` com getters locais (getDay/getHours), nunca getUTCDay.
 */
export function weekdayInTimeZone(instant: Date, timeZone: string): number {
  return toZonedTime(instant, timeZone).getDay();
}

/** Dia da semana (0 = domingo) de uma data de calendário "YYYY-MM-DD" (independe de fuso). */
export function weekdayOfDateString(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

/** Representação "YYYY-MM-DD" de um instante no fuso informado. */
export function dateStringInTimeZone(instant: Date, timeZone: string): string {
  return formatInTimeZone(instant, timeZone, 'yyyy-MM-dd');
}

export function isValidDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}
